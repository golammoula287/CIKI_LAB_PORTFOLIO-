import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { getPublicContent } from "@/server/services/content";
import { getPublishedAchievements } from "@/server/services/achievements";
import { contentMetadata } from "@/server/services/seo";
import { ResearchPublicationList } from "@/components/research-publications";
import { Pagination } from "@/components/pagination";
import { PAGE_SIZE, pageNumber, type SearchParams } from "@/lib/pagination";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const department = await getPublicContent("DEPARTMENT", slug);
  return department
    ? contentMetadata(
        `/research/${slug}/research`,
        `Publications · ${department.data.title}`,
      )
    : {};
}

export default async function DepartmentResearch({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const page = pageNumber(query.page);
  const department = await getPublicContent("DEPARTMENT", slug);
  if (!department) notFound();
  const research = await getPublishedAchievements(
    { department: department.id },
    page,
  );

  return (
    <>
      <Link className="research-breadcrumb" href={`/research/${slug}`}>
        <ArrowLeft size={15} aria-hidden="true" /> {department.data.title}
      </Link>
      <PageHeading
        title={`Research in ${department.data.title}`}
        description="Research and publications linked to this department."
      />
      <section
        className="department-publications"
        aria-label="Department research"
      >
        {research.entries.length ? (
          <ResearchPublicationList entries={research.entries} catalog />
        ) : (
          <p className="research-results-empty">
            {research.total
              ? "No research items on this page."
              : "No research is linked to this department yet."}
          </p>
        )}
        {(page > 1 || research.total > PAGE_SIZE) && (
          <Pagination
            path={`/research/${slug}/research`}
            params={query}
            page={page}
            total={research.total}
          />
        )}
      </section>
    </>
  );
}
