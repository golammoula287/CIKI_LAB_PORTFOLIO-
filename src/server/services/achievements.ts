import "server-only";
import { permanentRedirect } from "next/navigation";
import { unstable_cache } from "next/cache";
import { getDb } from "@/server/db";
import { getEnv } from "@/lib/env";
import { statuses } from "@/features/achievements/schema";
import { publicAchievementWhere } from "./achievement-core";
import type { Prisma } from "@/generated/prisma/client";
import { PAGE_SIZE, type SearchParams, valueOf } from "@/lib/pagination";
export function achievementFilter(
  query: SearchParams,
): Prisma.AchievementRevisionWhereInput {
  const type = valueOf(query.type);
  const status = valueOf(query.status);
  const year = Number(valueOf(query.year));
  const q = valueOf(query.q).slice(0, 200);
  const department = valueOf(query.department);
  const person = valueOf(query.person);
  return {
    ...(Object.hasOwn(statuses, type) ? { type } : {}),
    ...(Object.values(statuses).flat().includes(status) ? { status } : {}),
    ...(Number.isInteger(year) &&
    year >= 1900 &&
    year <= new Date().getFullYear() + 5
      ? { year }
      : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { authors: { contains: q, mode: "insensitive" } },
            { venue: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(department
      ? {
          departments: {
            some: {
              departmentId: department,
              department: {
                archivedAt: null,
                publishedRevisionId: { not: null },
              },
            },
          },
        }
      : {}),
    ...(person
      ? {
          authorEntries: {
            some: {
              personId: person,
              person: { archivedAt: null, publishedRevisionId: { not: null } },
            },
          },
        }
      : {}),
  };
}
export async function getPublishedAchievements(
  query: SearchParams = {},
  page = 1,
) {
  if (!getEnv().DATABASE_URL) return { entries: [], total: 0 };
  const read = unstable_cache(
    async () => {
      const where: Prisma.AchievementWhereInput = {
        AND: [
          publicAchievementWhere,
          { publishedRevision: { is: achievementFilter(query) } },
        ],
      };
      const [entries, total] = await Promise.all([
        getDb().achievement.findMany({
          where,
          select: {
            id: true,
            slug: true,
            publishedRevision: {
              select: {
                title: true,
                type: true,
                year: true,
                status: true,
                authors: true,
                venue: true,
                abstract: true,
                url: true,
                authorEntries: {
                  orderBy: { sortOrder: "asc" },
                  select: {
                    id: true,
                    name: true,
                    affiliation: true,
                    person: {
                      select: {
                        slug: true,
                        archivedAt: true,
                        publishedRevisionId: true,
                      },
                    },
                  },
                },
              },
            },
          },
          orderBy: [
            { publishedRevision: { year: "desc" } },
            { createdAt: "desc" },
          ],
          skip: (page - 1) * PAGE_SIZE,
          take: PAGE_SIZE,
        }),
        getDb().achievement.count({ where }),
      ]);
      return { entries, total };
    },
    [JSON.stringify(query), String(page)],
    { tags: ["public-achievements", "public-content"], revalidate: 300 },
  );
  return read();
}
export async function getRecentDepartmentResearch(departmentId?: string) {
  if (!getEnv().DATABASE_URL) return [];
  const read = unstable_cache(
    async () =>
      getDb().achievement.findMany({
        where: {
          AND: [
            publicAchievementWhere,
            {
              publishedRevision: {
                is: {
                  departments: {
                    some: {
                      ...(departmentId ? { departmentId } : {}),
                      department: {
                        archivedAt: null,
                        publishedRevisionId: { not: null },
                      },
                    },
                  },
                },
              },
            },
          ],
        },
        select: {
          id: true,
          slug: true,
          publishedRevision: {
            select: {
              title: true,
              type: true,
              year: true,
              abstract: true,
              authors: true,
              authorEntries: {
                orderBy: { sortOrder: "asc" },
                select: {
                  id: true,
                  name: true,
                  affiliation: true,
                  person: {
                    select: {
                      slug: true,
                      archivedAt: true,
                      publishedRevisionId: true,
                    },
                  },
                },
              },
              departments: {
                where: {
                  department: {
                    archivedAt: null,
                    publishedRevisionId: { not: null },
                  },
                },
                select: {
                  department: {
                    select: {
                      slug: true,
                      publishedRevision: { select: { title: true } },
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: [
          { publishedRevision: { year: "desc" } },
          { publishedRevision: { createdAt: "desc" } },
        ],
        take: 6,
      }),
    ["recent-department-research", departmentId ?? "all"],
    { tags: ["public-achievements", "public-content"], revalidate: 300 },
  );
  return read();
}
export async function getPublicAchievement(slug: string) {
  if (!getEnv().DATABASE_URL) return null;
  const read = unstable_cache(
    async () =>
      getDb().achievement.findFirst({
        where: { AND: [publicAchievementWhere, { slug }] },
        include: {
          publishedRevision: {
            include: {
              authorEntries: {
                orderBy: { sortOrder: "asc" },
                include: {
                  person: {
                    select: {
                      slug: true,
                      archivedAt: true,
                      publishedRevisionId: true,
                    },
                  },
                },
              },
              departments: {
                include: {
                  department: { include: { publishedRevision: true } },
                },
              },
            },
          },
        },
      }),
    [slug],
    { tags: ["public-achievements", "public-content"], revalidate: 300 },
  );
  const record = await read();
  if (record) return record;
  const existing = await getDb().achievement.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!existing) {
    const alias = await getDb().achievementRedirect.findUnique({
      where: { oldSlug: slug },
    });
    if (alias) {
      const target = await getDb().achievement.findFirst({
        where: { AND: [publicAchievementWhere, { id: alias.achievementId }] },
      });
      if (target) permanentRedirect(`/achievements/${target.slug}`);
    }
  }
  return null;
}
