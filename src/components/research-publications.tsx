import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AchievementAuthors } from "./achievement-authors";
import type { getLatestResearch } from "@/server/services/achievements";
import {
  achievementStatusLabel,
  achievementTypeLabel,
} from "@/features/achievements/labels";

type Publication = Awaited<ReturnType<typeof getLatestResearch>>[number];

function shortAbstract(value: string) {
  const text = value.replace(/\s+/g, " ").trim();
  const limit = 170;
  if (text.length <= limit) return text;
  const wordEnd = text.lastIndexOf(" ", limit);
  return `${text.slice(0, wordEnd > 100 ? wordEnd : limit)}…`;
}

export function ResearchPublicationList({
  entries,
  showExcerpt = false,
  catalog = false,
}: {
  entries: Publication[];
  showExcerpt?: boolean;
  catalog?: boolean;
}) {
  const Heading = catalog ? "h2" : "h3";
  return (
    <ul
      className={`research-publication-list${catalog ? " publication-list-catalog" : ""}`}
    >
      {entries.map(({ id, slug, publishedRevision }, index) => {
        if (!publishedRevision) return null;
        const {
          title,
          type,
          year,
          abstract,
          authors,
          authorEntries,
          status,
          venue,
        } = publishedRevision;
        return (
          <li key={id}>
            <article className="research-publication">
              <div className="research-publication-facts">
                <p className="research-publication-meta">
                  {achievementTypeLabel(type)} <span aria-hidden="true">·</span>{" "}
                  {year}
                  {catalog && venue && (
                    <>
                      {" "}
                      <span aria-hidden="true">·</span> {venue}
                    </>
                  )}
                </p>
                {catalog && (
                  <span className="publication-status">
                    {achievementStatusLabel(status)}
                  </span>
                )}
              </div>
              <Heading>
                <Link href={`/achievements/${slug}`}>
                  <span>{title}</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              </Heading>
              <AchievementAuthors
                authors={authors}
                entries={authorEntries}
                compact
              />
              {showExcerpt && index === 0 && abstract && (
                <p className="research-publication-excerpt">
                  {shortAbstract(abstract)}
                </p>
              )}
            </article>
          </li>
        );
      })}
    </ul>
  );
}

export function LatestPublications({
  entries,
  departmentSlug,
  showExcerpt = false,
}: {
  entries: Publication[];
  departmentSlug?: string;
  showExcerpt?: boolean;
}) {
  const departmentHasPublications = departmentSlug && entries.length > 0;
  return (
    <section
      className="research-panel"
      id="recent-research"
      aria-labelledby="latest-publications-heading"
    >
      <div className="research-panel-heading">
        <h2 id="latest-publications-heading">Latest publications</h2>
        <Link
          className="research-section-link"
          href={
            departmentHasPublications
              ? `/research/${departmentSlug}/research`
              : "/achievements"
          }
        >
          {departmentHasPublications
            ? "Department publications"
            : "All publications"}
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
      {entries.length ? (
        <ResearchPublicationList entries={entries} showExcerpt={showExcerpt} />
      ) : (
        <p className="research-panel-message">
          {departmentSlug
            ? "No publications are linked to this department yet."
            : "No publications have been added yet."}
        </p>
      )}
    </section>
  );
}
