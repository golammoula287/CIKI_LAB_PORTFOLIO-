import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { ContentView } from "@/components/content-view";
import { getPublicContent } from "@/server/services/content";
import { contentMetadata } from "@/server/services/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entry = await getPublicContent("DEPARTMENT", slug);
  return entry
    ? contentMetadata(`/research/${slug}`, entry.data.title, entry.data)
    : {};
}

export default async function DepartmentOverview({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entry = await getPublicContent("DEPARTMENT", slug);
  if (!entry) notFound();

  return (
    <>
      <Link className="research-breadcrumb" href="/research/departments">
        <ArrowLeft size={15} aria-hidden="true" /> Research Departments
      </Link>
      <PageHeading title={entry.data.title} description={entry.data.summary} />
      <nav
        className="department-section-actions"
        aria-label={`${entry.data.title} sections`}
      >
        <Link
          href={`/research/${slug}/researchers`}
          className="department-section-action"
        >
          <span>
            <strong>Researchers in this department</strong>
            <small>Meet the people working in this area.</small>
          </span>
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
        <Link
          href={`/research/${slug}/research`}
          className="department-section-action"
        >
          <span>
            <strong>Research in this department</strong>
            <small>Browse research linked to this area.</small>
          </span>
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </nav>
      {(entry.data.body ||
        entry.data.sections.length > 0 ||
        entry.data.coverId) && (
        <section className="department-overview-content">
          <ContentView
            kind="DEPARTMENT"
            data={{ ...entry.data, summary: "" }}
          />
        </section>
      )}
    </>
  );
}
