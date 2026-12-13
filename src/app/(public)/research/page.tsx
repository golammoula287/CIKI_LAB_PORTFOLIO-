import { PageHeading } from "@/components/page-heading";
import { ContentView } from "@/components/content-view";
import { RecentResearch } from "@/components/recent-research";
import { ResearchNavigation } from "@/components/research-navigation";
import { getRecentDepartmentResearch } from "@/server/services/achievements";
import { getPublicContent } from "@/server/services/content";
import { contentMetadata } from "@/server/services/seo";
import { pageDefaults } from "@/lib/page-defaults";
export async function generateMetadata() {
  const content = await getPublicContent("PAGE", "research");
  return contentMetadata("/research", "Research", content?.data);
}
export default async function Research() {
  const [content, recentResearch] = await Promise.all([
    getPublicContent("PAGE", "research"),
    getRecentDepartmentResearch(),
  ]);
  const defaults = pageDefaults.research;
  return (
    <div className="container page-section research-page">
      <PageHeading
        eyebrow={defaults.eyebrow}
        title={content?.data.title || defaults.title}
        description={content?.data.summary || defaults.description}
      />
      <ResearchNavigation active="recent" />
      <RecentResearch entries={recentResearch} />
      {content && (
        <ContentView kind="PAGE" data={{ ...content.data, summary: "" }} />
      )}
    </div>
  );
}
