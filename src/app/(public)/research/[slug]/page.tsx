import { notFound } from "next/navigation";
import { getPublicContent, publicContent } from "@/server/services/content";
import { contentMetadata } from "@/server/services/seo";
import { getLatestResearch } from "@/server/services/achievements";
import { PersonCard } from "@/features/content/person-profile";
import { LatestPublications } from "@/components/research-publications";
import { Pagination } from "@/components/pagination";
import { ContentView } from "@/components/content-view";
import { PAGE_SIZE, pageNumber, type SearchParams } from "@/lib/pagination";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entry = await getPublicContent("DEPARTMENT", slug);
  return entry
    ? contentMetadata(`/research/${slug}`, entry.data.title, entry.data)
    : {};
}

export default async function DepartmentResearchers({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const page = pageNumber(query.page);
  const entry = await getPublicContent("DEPARTMENT", slug);
  if (!entry) notFound();
  const [people, publications] = await Promise.all([
    publicContent("PERSON", { department: entry.id, page }),
    getLatestResearch(entry.id),
  ]);

  return (
    <>
      <div className="research-overview">
        <section
          className="research-panel department-researchers"
          aria-labelledby="department-researchers-heading"
        >
          <div className="research-panel-heading">
            <h2 id="department-researchers-heading">Researchers</h2>
          </div>
          {people.entries.length ? (
            <div className="people-directory">
              {people.entries.map((person) => (
                <PersonCard
                  href={`/members/${person.slug}`}
                  key={person.id}
                  data={person.data}
                  heading="h3"
                />
              ))}
            </div>
          ) : (
            <p className="research-panel-message">
              {people.total
                ? "No researchers on this page."
                : "No researchers are listed for this department yet."}
            </p>
          )}
          {(page > 1 || people.total > PAGE_SIZE) && (
            <Pagination
              path={`/research/${slug}`}
              params={query}
              page={page}
              total={people.total}
            />
          )}
        </section>
        <LatestPublications entries={publications} departmentSlug={slug} />
      </div>
      {(entry.data.body ||
        entry.data.sections.length > 0 ||
        entry.data.coverId) && (
        <section
          className="research-overview-content"
          aria-label="About this department"
        >
          <ContentView
            kind="DEPARTMENT"
            data={{ ...entry.data, summary: "" }}
          />
        </section>
      )}
    </>
  );
}
