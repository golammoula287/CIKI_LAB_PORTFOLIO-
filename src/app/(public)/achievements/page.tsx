import Link from "next/link";
import { PageHeading } from "@/components/page-heading";
import { ContentView } from "@/components/content-view";
import { Pagination } from "@/components/pagination";
import { getPublishedAchievements } from "@/server/services/achievements";
import { ResearchPublicationList } from "@/components/research-publications";
import { getPublicContent, publicContent } from "@/server/services/content";
import { PublicAchievementFilters } from "@/features/achievements/public-filters";
import {
  PAGE_SIZE,
  pageNumber,
  valueOf,
  type SearchParams,
} from "@/lib/pagination";
import { contentMetadata } from "@/server/services/seo";
import { pageDefaults, pageTitle } from "@/lib/page-defaults";
export async function generateMetadata() {
  const content = await getPublicContent("PAGE", "achievements");
  const title = pageTitle(pageDefaults.achievements, content?.data.title);
  return contentMetadata(
    "/achievements",
    title,
    content && { ...content.data, title },
  );
}
export default async function Achievements({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const query = await searchParams;
  const page = pageNumber(query.page);
  const person = valueOf(query.person);
  const activeFilters = new URLSearchParams();
  for (const key of ["type", "year", "status", "department"]) {
    const value = valueOf(query[key]);
    if (value) activeFilters.set(key, value);
  }
  const advancedCount = activeFilters.size;
  const search = valueOf(query.q).trim().slice(0, 200);
  if (search) activeFilters.set("q", search);
  const filtersQuery = activeFilters.toString();
  const clearMemberHref = filtersQuery
    ? `/achievements?${filtersQuery}`
    : "/achievements";
  const clearFiltersHref = person
    ? `/achievements?person=${encodeURIComponent(person)}`
    : "/achievements";
  const [result, departments, content] = await Promise.all([
    getPublishedAchievements({ ...query, q: search }, page),
    publicContent("DEPARTMENT", { limit: 1000 }),
    getPublicContent("PAGE", "achievements"),
  ]);
  const defaults = pageDefaults.achievements;
  return (
    <div className="container page-section research-page achievements-page">
      <PageHeading
        title={pageTitle(defaults, content?.data.title)}
        description={content?.data.summary || defaults.description}
      />
      <PublicAchievementFilters
        query={{ ...query, q: search }}
        activeCount={advancedCount}
        departments={departments.entries.map((d) => ({
          id: d.id,
          label: d.data.title,
        }))}
      />
      <section
        className="research-panel achievement-results"
        aria-label="Publication results"
      >
        <div className="achievement-results-heading">
          <p>
            {result.total} {result.total === 1 ? "result" : "results"}
          </p>
          <div>
            {person && (
              <Link className="research-section-link" href={clearMemberHref}>
                Clear member filter
              </Link>
            )}
            {filtersQuery && (
              <Link className="research-section-link" href={clearFiltersHref}>
                Clear search and filters
              </Link>
            )}
          </div>
        </div>
        {result.entries.length ? (
          <ResearchPublicationList entries={result.entries} catalog />
        ) : (
          <p className="research-panel-message">
            {result.total
              ? "No publications on this page."
              : filtersQuery || person
                ? "No publications match your search or filters."
                : "No publications have been added yet."}
          </p>
        )}
        {(page > 1 || result.total > PAGE_SIZE) && (
          <Pagination
            path="/achievements"
            params={query}
            page={page}
            total={result.total}
          />
        )}
      </section>
      {content && (
        <div className="research-overview-content">
          <ContentView kind="PAGE" data={{ ...content.data, summary: "" }} />
        </div>
      )}
    </div>
  );
}
