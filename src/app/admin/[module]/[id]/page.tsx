import { notFound } from "next/navigation";
import Link from "next/link";
import { requireStaff } from "@/server/auth";
import { getDb } from "@/server/db";
import { contentChoices } from "@/server/services/content";
import {
  modules,
  isModule,
  contentSchema,
  parseContent,
} from "@/features/content/schema";
import { ContentEditor, ContentPublication } from "@/features/content/editor";
import { ContentView } from "@/components/content-view";
import { AdminToastTrigger } from "@/components/admin-toaster";
export default async function ContentEdit({
  params,
  searchParams,
}: {
  params: Promise<{ module: string; id: string }>;
  searchParams: Promise<{
    saved?: string;
    updated?: string;
    template?: string;
    createdFromApplication?: string;
  }>;
}) {
  const user = await requireStaff();
  const { module, id } = await params;
  if (!isModule(module)) notFound();
  const config = modules[module];
  const query = await searchParams;
  const choices = await contentChoices();
  const record =
    id === "new"
      ? null
      : await getDb().contentRecord.findUnique({
          where: { id },
          include: { revisions: { orderBy: { version: "desc" }, take: 10 } },
        });
  if (id !== "new" && (!record || record.kind !== config.kind)) notFound();
  const sourceApplication =
    module === "people" && record
      ? await getDb().recruitmentApplication.findFirst({
          where: { personDraftId: record.id },
          select: { id: true },
        })
      : null;
  const revision = record?.revisions[0];
  const data = revision
    ? parseContent(config.kind, revision.payload)
    : module === "recruitment" && query.template === "trainee"
      ? contentSchema.parse({
          title: "Research Trainee Member",
          summary:
            "CIKI is inviting applications from curious, responsible learners who want to contribute to research at the intersection of intelligent computing, data, and innovation. The trainee will work with a research team, develop practical skills, and help move a clearly scoped project forward.",
          body: "About the opportunity\n\nThe Research Trainee Member will support an active CIKI research project under the guidance of a faculty or project supervisor. This is a learning-focused opportunity for someone who is ready to ask good questions, work carefully, communicate progress, and learn new research methods.\n\nThe selected candidate will agree on a project plan, mentoring schedule, expected weekly commitment, and any stipend or funding details with CIKI before accepting the offer. Applicants should apply only when those role-specific details have been confirmed in this advert.",
          positionType: "Research trainee",
          responsibilities:
            "• Support literature searches and organize research notes.\n• Assist with data collection, cleaning, analysis, or prototype development as appropriate to the project.\n• Keep clear records of methods, decisions, and results.\n• Attend agreed team meetings and share concise progress updates.\n• Follow research ethics, data protection, and responsible computing practices.\n• Contribute to presentations, reports, or other project outputs with appropriate attribution.",
          eligibility:
            "• Current undergraduate or recent graduate in computer science, data science, engineering, mathematics, or a related discipline.\n• Demonstrated curiosity about research and the project area.\n• Able to commit the weekly hours and duration stated in the final advert.\n• Comfortable learning collaboratively, receiving feedback, and documenting work.\n• Applicants from varied academic and professional backgrounds are welcome when their experience fits the project.",
          benefits:
            "• Supervised, hands-on experience with a defined research project.\n• Mentoring and opportunities to learn relevant research methods and tools.\n• Collaboration with CIKI researchers and students.\n• Recognition and authorship considered according to each contributor’s substantial contribution and applicable research policies.\n• Any stipend, equipment, or travel support must be stated in the published advert; do not assume funding unless it is listed.",
          howToApply:
            "Submit the application form on this page with your CV, education details, relevant experience, and a short cover letter explaining your interest. The recruitment team will review complete applications and contact shortlisted candidates using the email address provided. Add the confirmed application deadline, project duration, weekly hours, location, and compensation details to this advert before publishing.",
        })
      : contentSchema.parse({ title: "New " + config.singular });
  const slug = revision
    ? (revision.payload as { slug: string }).slug || record!.slug
    : "";
  return (
    <>
      <Link className="back-link" href={`/admin/${module}`}>
        ← {config.label}
      </Link>
      <div className="admin-heading">
        <div>
          <h1>
            {record ? "Edit" : "New"} {config.singular}
          </h1>
          <p>
            {record?.archivedAt
              ? "Archived"
              : "Changes stay private until published."}
          </p>
        </div>
      </div>
      <AdminToastTrigger
        message={
          query.createdFromApplication
            ? "People draft created from the application. Review it before publishing."
            : query.saved
              ? "Draft saved. The public version is unchanged."
              : query.updated
                ? "Publication state updated."
                : ""
        }
      />
      {sourceApplication && (
        <p className="notice">
          Created from an application.{" "}
          <Link href={`/admin/applications/${sourceApplication.id}`}>
            View application →
          </Link>
        </p>
      )}
      {revision && (
        <details className="panel preview-panel">
          <summary>Preview saved revision {revision.version}</summary>
          <ContentView kind={config.kind} data={data} preview />
        </details>
      )}
      {!record?.archivedAt && (
        <ContentEditor
          key={record?.version || "new"}
          module={module}
          initial={data}
          id={record?.id}
          version={record?.version || 0}
          slug={slug}
          {...choices}
        />
      )}{" "}
      {record && user.role !== "EDITOR" && (
        <ContentPublication
          module={module}
          id={record.id}
          version={record.version}
          archived={Boolean(record.archivedAt)}
        />
      )}{" "}
      {record && (
        <details className="panel">
          <summary>Recent revision history</summary>
          <ul>
            {record.revisions.map((r) => (
              <li key={r.id}>
                Revision {r.version}: {r.title} · {r.createdAt.toISOString()}{" "}
                {r.id === record.publishedRevisionId ? "(public)" : ""}
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
