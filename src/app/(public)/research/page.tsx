import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHeading } from "@/components/page-heading";
import { ContentView } from "@/components/content-view";
import { LatestPublications } from "@/components/research-publications";
import { ResearchAreaList } from "@/components/research-area-list";
import { getLatestResearch } from "@/server/services/achievements";
import { getPublicContent, publicContent } from "@/server/services/content";
import { contentMetadata } from "@/server/services/seo";
import { pageDefaults, pageTitle } from "@/lib/page-defaults";
export async function generateMetadata() {
  const content = await getPublicContent("PAGE", "research");
  const title = pageTitle(pageDefaults.research, content?.data.title);
  return contentMetadata(
    "/research",
    title,
    content && { ...content.data, title },
  );
}
export default async function Research() {
  const [content, areas, publications] = await Promise.all([
    getPublicContent("PAGE", "research"),
    publicContent("DEPARTMENT", { limit: 6 }),
    getLatestResearch(),
  ]);
  const defaults = pageDefaults.research;
  return (
    <div className="container page-section research-page">
      <PageHeading
        title={pageTitle(defaults, content?.data.title)}
        description={content?.data.summary || defaults.description}
      />
      <div className="research-overview">
        <section
          className="research-panel"
          aria-labelledby="research-areas-heading"
        >
          <div className="research-panel-heading">
            <h2 id="research-areas-heading">Research areas</h2>
            <Link
              className="research-section-link"
              href="/research/departments"
            >
              All departments <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          {areas.entries.length ? (
            <ResearchAreaList areas={areas.entries} />
          ) : (
            <p className="research-panel-message">
              No research areas have been published yet.
            </p>
          )}
        </section>
        <LatestPublications entries={publications} showExcerpt />
      </div>
      {content && (
        <div className="research-overview-content">
          <ContentView kind="PAGE" data={{ ...content.data, summary: "" }} />
        </div>
      )}
    </div>
  );
}
