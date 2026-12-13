import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicContent } from "@/server/services/content";
import { PageHeading } from "@/components/page-heading";
import { ContentView } from "@/components/content-view";
import { ResearchNavigation } from "@/components/research-navigation";

export default async function DepartmentLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entry = await getPublicContent("DEPARTMENT", slug);
  if (!entry) notFound();

  return (
    <div className="container page-section department-page">
      <ResearchNavigation active="departments" />
      <Link className="back-link" href="/research/departments">
        ← All research departments
      </Link>
      <PageHeading
        eyebrow="RESEARCH DEPARTMENT"
        title={entry.data.title}
        description={entry.data.summary}
      />
      {(entry.data.body ||
        entry.data.sections.length > 0 ||
        entry.data.coverId) && (
        <section
          className="department-about"
          aria-label="About this department"
        >
          <ContentView
            kind="DEPARTMENT"
            data={{ ...entry.data, summary: "" }}
          />
        </section>
      )}
      {children}
    </div>
  );
}
