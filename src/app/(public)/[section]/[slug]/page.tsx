import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getPublicContent,
  getSettings,
  publicContent,
} from "@/server/services/content";
import { contentMetadata } from "@/server/services/seo";
import { ContentView } from "@/components/content-view";
import { PageHeading } from "@/components/page-heading";
import { PersonProfile } from "@/features/content/person-profile";
import { type Kind } from "@/features/content/schema";
import { getDb } from "@/server/db";
const kinds: Record<string, Kind> = {
  members: "PERSON",
  recruitment: "POSITION",
  gallery: "ALBUM",
};
export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string; slug: string }>;
}) {
  const { section, slug } = await params;
  if (!Object.hasOwn(kinds, section)) return {};
  const entry = await getPublicContent(kinds[section], slug);
  return entry
    ? contentMetadata(`/${section}/${slug}`, entry.data.title, entry.data)
    : {};
}
export default async function Detail({
  params,
}: {
  params: Promise<{ section: string; slug: string }>;
}) {
  const { section, slug } = await params;
  const kind = kinds[section];
  if (!Object.hasOwn(kinds, section)) notFound();
  const entry = await getPublicContent(kind, slug);
  if (!entry) notFound();
  if (kind === "PERSON") {
    const [{ entries: departments }, category] = await Promise.all([
      entry.data.departmentIds.length
        ? publicContent("DEPARTMENT", { limit: 1000 })
        : Promise.resolve({ entries: [] }),
      entry.data.categoryId
        ? getDb().membershipCategory.findUnique({
            where: { id: entry.data.categoryId },
            select: { label: true },
          })
        : null,
    ]);
    const advisorOnly = entry.data.advisory && !entry.data.categoryId;
    return (
      <div className="container page-section person-page">
        <Link
          className="back-link"
          href={advisorOnly ? "/advisory-panel" : "/members"}
        >
          <span aria-hidden="true">←</span>{" "}
          {advisorOnly ? "Advisory panel" : "All people"}
        </Link>
        <PersonProfile
          data={entry.data}
          category={category?.label}
          departments={departments
            .filter((department) =>
              entry.data.departmentIds.includes(department.id),
            )
            .map((department) => ({
              id: department.id,
              slug: department.slug,
              title: department.data.title,
            }))}
          researchHref={`/achievements?person=${entry.id}`}
        />
      </div>
    );
  }
  const [{ data: settings }, departments] = await Promise.all([
    getSettings(),
    kind === "POSITION"
      ? publicContent("DEPARTMENT", { limit: 1000 })
      : Promise.resolve({ entries: [] }),
  ]);
  return (
    <div
      className={`container page-section narrow${kind === "POSITION" ? " recruitment-detail" : ""}`}
    >
      <Link className="back-link" href={`/${section}`}>
        ← {kind === "POSITION" ? "Recruitment" : "Photo gallery"}
      </Link>
      <PageHeading title={entry.data.title} />
      <ContentView
        kind={kind}
        data={entry.data}
        optimizedImages
        timezone={settings.timezone}
        recordId={kind === "POSITION" ? entry.id : undefined}
        applicationDepartments={departments.entries.map((department) => ({
          id: department.id,
          label: department.data.title,
        }))}
      />
      {entry.data.departmentIds.length > 0 && (
        <section>
          <h2>Research departments</h2>
          <div className="filter-tabs">
            {departments.entries
              .filter((d) => entry.data.departmentIds.includes(d.id))
              .map((d) => (
                <Link key={d.id} href={`/research/${d.slug}`}>
                  {d.data.title}
                </Link>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
