import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import { ResearchAreaList } from "@/components/research-area-list";
import { PageHeading } from "@/components/page-heading";
import { Pagination } from "@/components/pagination";
import { publicContent } from "@/server/services/content";
import { contentMetadata } from "@/server/services/seo";
import {
  PAGE_SIZE,
  pageNumber,
  valueOf,
  type SearchParams,
} from "@/lib/pagination";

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
  const q = valueOf(query.q).trim().slice(0, 200);
  const departments = await publicContent("DEPARTMENT", { page, q });

  return (
    <div className="container page-section research-page research-departments-page">
      <Link className="research-breadcrumb" href="/research">
        <ArrowLeft size={15} aria-hidden="true" /> Research
      </Link>
      <PageHeading
        title="Research departments"
        description="Explore the areas of research at the lab and meet the people behind them."
      />
      <section
        className="research-panel research-department-directory"
        aria-label="Department directory"
      >
        <div className="research-directory-toolbar">
          <span>
            {departments.total}{" "}
            {departments.total === 1 ? "department" : "departments"}
          </span>
          <form
            className="research-directory-search"
            role="search"
            aria-label="Find a department"
          >
            <input
              aria-label="Search departments"
              placeholder="Search departments"
              type="search"
              name="q"
              maxLength={200}
              defaultValue={q}
            />
            <button type="submit" aria-label="Search">
              <Search size={18} aria-hidden="true" />
            </button>
          </form>
          {q && (
            <Link
              className="research-section-link"
              href="/research/departments"
            >
              Clear search
            </Link>
          )}
        </div>
        {departments.entries.length ? (
          <ResearchAreaList areas={departments.entries} heading="h2" />
        ) : (
          <p className="research-panel-message">
            {q ? "No departments match this search." : "No departments found."}
          </p>
        )}
        {(page > 1 || departments.total > PAGE_SIZE) && (
          <Pagination
            path="/research/departments"
            params={query}
            page={page}
            total={departments.total}
          />
        )}
      </section>
    </div>
  );
}
