import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { notFound } from "next/navigation";
import { getPublicAchievement } from "@/server/services/achievements";
import { contentMetadata } from "@/server/services/seo";
import { PageHeading } from "@/components/page-heading";
import { AchievementAuthors } from "@/components/achievement-authors";
import {
  achievementStatusLabel,
  achievementTypeLabel,
} from "@/features/achievements/labels";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entry = await getPublicAchievement(slug);
  return entry?.publishedRevision
    ? contentMetadata(`/achievements/${slug}`, entry.publishedRevision.title)
    : {};
}
export default async function AchievementDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entry = await getPublicAchievement(slug);
  const revision = entry?.publishedRevision;
  if (!entry || !revision) notFound();
  const publication = [
    achievementTypeLabel(revision.type),
    revision.year,
    revision.venue,
  ]
    .filter(Boolean)
    .join(" · ");
  const departments = revision.departments.filter(
    ({ department }) => !department.archivedAt && department.publishedRevision,
  );
  return (
    <article className="container page-section research-page achievement-detail">
      <Link href="/achievements" className="research-breadcrumb">
        <ArrowLeft size={15} aria-hidden="true" /> Achievements
      </Link>
      <PageHeading title={revision.title} description={publication} />
      <div className="achievement-detail-byline">
        <div>
          <span className="publication-status">
            {achievementStatusLabel(revision.status)}
          </span>
          <AchievementAuthors
            authors={revision.authors}
            entries={revision.authorEntries}
            showAffiliations
          />
        </div>
        {revision.url && (
          <a
            className="button primary"
            href={revision.url}
            rel="noopener noreferrer"
            target="_blank"
          >
            {revision.type === "PATENT" ? "View patent" : "View publication"}
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        )}
      </div>
      <div
        className={
          departments.length
            ? "achievement-detail-content achievement-detail-columns"
            : "achievement-detail-content"
        }
      >
        <section
          className="research-panel achievement-abstract"
          aria-labelledby="abstract-heading"
        >
          <div className="research-panel-heading">
            <h2 id="abstract-heading">Abstract</h2>
          </div>
          <p className="preserve-lines">
            {revision.abstract || "No abstract provided."}
          </p>
        </section>
        {departments.length > 0 && (
          <aside
            className="research-panel achievement-departments"
            aria-labelledby="publication-departments-heading"
          >
            <div className="research-panel-heading">
              <h2 id="publication-departments-heading">Research departments</h2>
            </div>
            <ul>
              {departments.map(({ departmentId, department }) => (
                <li key={departmentId}>
                  <Link href={`/research/${department.slug}`}>
                    <span>{department.publishedRevision!.title}</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </article>
  );
}
