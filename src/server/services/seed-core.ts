import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import { departments, membershipCategories } from "@/lib/catalog";
import { pageDefaults } from "@/lib/page-defaults";
import { parseContent } from "@/features/content/schema";
export async function seedCatalog(db: PrismaClient) {
  for (const [sortOrder, label] of membershipCategories.entries()) {
    const key = label.toLowerCase().replaceAll(" ", "-");
    await db.membershipCategory.upsert({
      where: { key },
      update: {},
      create: { key, label, sortOrder },
    });
  }
  for (const [sortOrder, d] of departments.entries())
    await db.$transaction(async (tx) => {
      if (
        await tx.contentRecord.findUnique({
          where: { kind_slug: { kind: "DEPARTMENT", slug: d.slug } },
        })
      )
        return;
      const legacy = await tx.department.findUnique({
        where: { slug: d.slug },
      });
      const data = parseContent("DEPARTMENT", {
        title: legacy?.name || d.name,
        summary: legacy?.description || d.description,
        icon: d.icon,
        sortOrder: legacy?.sortOrder ?? sortOrder,
      });
      const row = await tx.contentRecord.create({
        data: { kind: "DEPARTMENT", slug: d.slug },
      });
      const revision = await tx.contentRevision.create({
        data: {
          recordId: row.id,
          version: 1,
          title: data.title,
          summary: data.summary,
          body: data.body,
          seoTitle: "",
          seoDescription: "",
          sortOrder,
          payload: { ...data, slug: d.slug } as Prisma.InputJsonValue,
          createdBy: "system-seed",
        },
      });
      await tx.contentRecord.update({
        where: { id: row.id },
        data: { publishedRevisionId: revision.id },
      });
    });
  for (const [slug, page] of Object.entries(pageDefaults))
    await db.$transaction(async (tx) => {
      if (
        await tx.contentRecord.findUnique({
          where: { kind_slug: { kind: "PAGE", slug } },
        })
      )
        return;
      const data = parseContent("PAGE", {
        title: page.title,
        summary: page.description,
      });
      await tx.contentRecord.create({
        data: {
          kind: "PAGE",
          slug,
          revisions: {
            create: {
              version: 1,
              title: data.title,
              summary: data.summary,
              body: "",
              seoTitle: "",
              seoDescription: "",
              payload: { ...data, slug } as Prisma.InputJsonValue,
              createdBy: "system-seed",
            },
          },
        },
      });
    });

  await db.$transaction(async (tx) => {
    const slug = "general-member";
    if (
      await tx.contentRecord.findUnique({
        where: { kind_slug: { kind: "POSITION", slug } },
      })
    )
      return;
    const data = parseContent("POSITION", {
      title: "General Member",
      summary:
        "CIKI welcomes applications from people interested in contributing to its research community. This general membership opportunity is open to applicants who are curious, collaborative, and ready to take part in relevant lab activities.",
      body: "About the opportunity\n\nGeneral Members contribute to the CIKI community through research, learning, and collaboration. The exact project, expected participation, schedule, and any available support should be agreed with the lab before a membership begins. This is a membership opportunity, not an employment offer.",
      positionType: "General membership",
      responsibilities:
        "• Participate in research or community activities agreed with the lab.\n• Communicate progress and collaborate respectfully with other members.\n• Follow research ethics, data protection, and responsible computing practices.\n• Keep appropriate records of any work contributed to a project.",
      eligibility:
        "Applicants should describe their interests, relevant experience, and the areas in which they hope to contribute. The lab will review each application against current research and community needs.",
      howToApply:
        "Complete the application form on this page with your background, interests, and CV. Add any role-specific location, work arrangement, weekly hours, stipend, or deadline before publishing if those details apply.",
    });
    const row = await tx.contentRecord.create({
      data: {
        kind: "POSITION",
        slug,
        revisions: {
          create: {
            version: 1,
            title: data.title,
            summary: data.summary,
            body: data.body,
            payload: { ...data, slug } as Prisma.InputJsonValue,
            seoTitle: "",
            seoDescription: "",
            sortOrder: 0,
            deadline: null,
            closed: false,
            createdBy: "system-seed",
          },
        },
      },
    });
    await tx.auditEvent.create({
      data: {
        actorId: "system-seed",
        entityId: row.id,
        operation: "POSITION_DRAFT_SEEDED",
      },
    });
  });
}
