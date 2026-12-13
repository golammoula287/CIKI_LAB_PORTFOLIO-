import Link from "next/link";
import { ResearchIcon } from "@/components/research-icon";
import { PageHeading, EmptyState } from "@/components/page-heading";
import { Pagination } from "@/components/pagination";
import { ResearchNavigation } from "@/components/research-navigation";
import { publicContent } from "@/server/services/content";
import { contentMetadata } from "@/server/services/seo";
import { pageNumber, valueOf, type SearchParams } from "@/lib/pagination";

export function generateMetadata() {
  return contentMetadata("/research/departments", "Research departments");
}

export default async function ResearchDepartments({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const query = await searchParams;
  const page = pageNumber(query.page);
  const q = valueOf(query.q);
  const departments = await publicContent("DEPARTMENT", { page, q });

  return (
    <div className="container page-section research-page research-departments-page">
      <PageHeading
        eyebrow="OUR RESEARCH"
        title="Research departments"
        description="Explore the areas of research at the lab and meet the people behind them."
      />
      <ResearchNavigation active="departments" />
      <section
        className="research-directory"
        aria-label="Research departments directory"
      >
        <form className="filter-form research-filter-form">
          <label className="field">
            Search departments
            <input name="q" defaultValue={q} />
          </label>
          <button className="button secondary">Search</button>
        </form>
        <div className="department-grid">
          {departments.entries.map((department) => (
            <Link
              className="department-card research-department-card"
              href={`/research/${department.slug}`}
              key={department.id}
            >
              <ResearchIcon slug={department.slug} />
              <span className="research-card-label">Research area</span>
              <h2>{department.data.title}</h2>
              <p>{department.data.summary}</p>
              <span className="research-card-link">
                Explore department <span aria-hidden="true">↗</span>
              </span>
            </Link>
          ))}
        </div>
        {!departments.entries.length && (
          <EmptyState
            title="No departments found"
            description="Try another search."
          />
        )}
        <Pagination
          path="/research/departments"
          params={query}
          page={page}
          total={departments.total}
        />
      </section>
    </div>
  );
}
