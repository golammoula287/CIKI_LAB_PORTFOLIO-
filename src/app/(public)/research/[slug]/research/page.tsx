import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { notFound } from "next/navigation";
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
    <section
      className="research-panel department-publications"
      aria-labelledby="department-research-heading"
    >
      <div className="research-panel-heading">
        <h2 id="department-research-heading">Department publications</h2>
        <Link className="research-section-link" href={`/research/${slug}`}>
          Department overview <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
      {research.entries.length ? (
        <ResearchPublicationList entries={research.entries} />
      ) : (
        <div className="research-panel-message">
          <p>
            {research.total
              ? "No publications on this page."
              : "No publications are linked to this department yet."}
          </p>
          <Link className="research-section-link" href="/achievements">
            All publications <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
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
  );
}
