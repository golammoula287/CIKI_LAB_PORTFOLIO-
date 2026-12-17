import Link from "next/link";
import { PageHeading } from "@/components/page-heading";
import { Pagination } from "@/components/pagination";
import { ResearchPublicationList } from "@/components/research-publications";
import { ResearchModeNav } from "@/components/research-mode-nav";
import { PublicAchievementFilters } from "@/features/achievements/public-filters";
import { getPublishedAchievements } from "@/server/services/achievements";
import { publicContent } from "@/server/services/content";
import { contentMetadata } from "@/server/services/seo";
import {
  PAGE_SIZE,
  pageNumber,
  valueOf,
  type SearchParams,
} from "@/lib/pagination";

export function generateMetadata() {
  return contentMetadata("/research", "Latest Research");
}

export default async function Research({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const query = await searchParams;
  const page = pageNumber(query.page);
  const activeFilters = new URLSearchParams();
  for (const key of ["type", "year", "status", "department"]) {
    const value = valueOf(query[key]);
    if (value) activeFilters.set(key, value);
  }
  const activeCount = activeFilters.size;
  const search = valueOf(query.q).trim().slice(0, 200);
  if (search) activeFilters.set("q", search);
  const [research, departments] = await Promise.all([
    getPublishedAchievements({ ...query, q: search }, page),
    publicContent("DEPARTMENT", { limit: 1000 }),
  ]);

  return (
    <div className="container page-section research-page latest-research-page">
      <PageHeading
        title="Latest Research"
        description="Browse the lab’s recent research and publications."
      />
      <ResearchModeNav selected="latest" />
      <PublicAchievementFilters
        query={{ ...query, q: search }}
        activeCount={activeCount}
        departments={departments.entries.map((department) => ({
          id: department.id,
          label: department.data.title,
        }))}
      />
      <section
        className="research-results"
        aria-label="Latest research results"
      >
        <div className="research-results-heading">
          <p>
            {research.total} {research.total === 1 ? "result" : "results"}
          </p>
          {activeFilters.size > 0 && (
            <Link className="research-section-link" href="/research">
              Clear search and filters
            </Link>
          )}
        </div>
        {research.entries.length ? (
          <ResearchPublicationList entries={research.entries} catalog />
        ) : (
          <p className="research-results-empty">
            {research.total
              ? "No research items on this page."
              : activeFilters.size
                ? "No research items match your search or filters."
                : "No research has been published yet."}
          </p>
        )}
        {(page > 1 || research.total > PAGE_SIZE) && (
          <Pagination
            path="/research"
            params={query}
            page={page}
            total={research.total}
          />
        )}
      </section>
    </div>
  );
}
