import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicContent } from "@/server/services/content";
import { getPublishedAchievements } from "@/server/services/achievements";
import { contentMetadata } from "@/server/services/seo";
import { DepartmentNavigation } from "@/components/department-navigation";
import { AchievementAuthors } from "@/components/achievement-authors";
import { Pagination } from "@/components/pagination";
import { pageNumber, type SearchParams } from "@/lib/pagination";

function abstractPreview(value: string) {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length <= 280) return text;
  const end = text.lastIndexOf(" ", 280);
  return `${text.slice(0, end > 200 ? end : 280).trimEnd()}…`;
}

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
        `Related research · ${department.data.title}`,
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
      <DepartmentNavigation slug={slug} active="research" />
      <section
        className="department-research-page"
        aria-labelledby="department-research-heading"
      >
        <div className="research-section-heading">
          <div>
            <span className="eyebrow">PUBLISHED WORK</span>
            <h2 id="department-research-heading">
              Related research and achievements
            </h2>
          </div>
          <p>
            Research papers and other published work connected to this
            department.
          </p>
        </div>
        {research.entries.length ? (
          <div className="research-entries">
            {research.entries.map((item) => {
              const paper = item.publishedRevision!;
              return (
                <article className="research-entry" key={item.id}>
                  <div className="research-entry-meta">
                    <span>{paper.type.replaceAll("_", " ")}</span>
                    <span aria-hidden="true">·</span>
                    <span>{paper.year}</span>
                  </div>
                  <h3>
                    <Link href={`/achievements/${item.slug}`}>
                      {paper.title}
                    </Link>
                  </h3>
                  {paper.abstract && (
                    <p className="department-paper-abstract">
                      {abstractPreview(paper.abstract)}
                    </p>
                  )}
                  <AchievementAuthors
                    authors={paper.authors}
                    entries={paper.authorEntries}
                  />
                  <Link
                    className="research-entry-read"
                    href={`/achievements/${item.slug}`}
                  >
                    Read research <span aria-hidden="true">↗</span>
                  </Link>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="research-empty">
            <p>
              Published research linked to this department will appear here.
            </p>
            <Link href="/achievements">Browse all achievements ↗</Link>
          </div>
        )}
        <Pagination
          path={`/research/${slug}/research`}
          params={query}
          page={page}
          total={research.total}
        />
      </section>
    </>
  );
}
