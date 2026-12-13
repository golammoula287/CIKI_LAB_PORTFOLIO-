import Link from "next/link";
import { AchievementAuthors } from "@/components/achievement-authors";
import type { getRecentDepartmentResearch } from "@/server/services/achievements";

type ResearchEntry = Awaited<
  ReturnType<typeof getRecentDepartmentResearch>
>[number];

function excerpt(text: string, limit = 220) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  const end = clean.lastIndexOf(" ", limit);
  return `${clean.slice(0, end > 140 ? end : limit).trimEnd()}…`;
}

export function RecentResearch({
  entries,
  departmentId,
  title = "Our recent research",
  description = "New ideas, findings and contributions from across the lab.",
}: {
  entries: ResearchEntry[];
  departmentId?: string;
  title?: string;
  description?: string;
}) {
  return (
    <section
      className="research-recent"
      id="recent-research"
      aria-labelledby="recent-research-heading"
    >
      <div className="research-section-heading">
        <div>
          <span className="eyebrow">LATEST WORK</span>
          <h2 id="recent-research-heading">{title}</h2>
        </div>
        <p>{description}</p>
      </div>
      {entries.length ? (
        <div className="research-entries">
          {entries.map((entry, index) => {
            const revision = entry.publishedRevision!;
            return (
              <article
                className={`research-entry${index === 0 ? " research-entry-featured" : ""}`}
                key={entry.id}
              >
                <div className="research-entry-meta">
                  <span>{revision.type.replaceAll("_", " ")}</span>
                  <span aria-hidden="true">·</span>
                  <span>{revision.year}</span>
                </div>
                <h3>
                  <Link href={`/achievements/${entry.slug}`}>
                    {revision.title}
                  </Link>
                </h3>
                {revision.abstract && <p>{excerpt(revision.abstract)}</p>}
                <AchievementAuthors
                  authors={revision.authors}
                  entries={revision.authorEntries}
                />
                <div className="research-entry-footer">
                  <div
                    className="research-entry-departments"
                    aria-label="Research departments"
                  >
                    {revision.departments.map(({ department }) => (
                      <Link
                        href={`/research/${department.slug}`}
                        key={department.slug}
                      >
                        {department.publishedRevision!.title}
                      </Link>
                    ))}
                  </div>
                  <Link
                    className="research-entry-read"
                    href={`/achievements/${entry.slug}`}
                  >
                    Read research <span aria-hidden="true">↗</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="research-empty">
          <p>
            Published research linked to this{" "}
            {departmentId ? "department" : "lab"} will appear here.
          </p>
          <Link href="/achievements">Browse all achievements ↗</Link>
        </div>
      )}
      {entries.length > 0 && (
        <Link
          className="research-all-link"
          href={
            departmentId
              ? `/achievements?department=${encodeURIComponent(departmentId)}`
              : "/achievements"
          }
        >
          View all achievements <span aria-hidden="true">↗</span>
        </Link>
      )}
    </section>
  );
}
