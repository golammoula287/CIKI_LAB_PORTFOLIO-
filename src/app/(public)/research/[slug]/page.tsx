import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicContent, publicContent } from "@/server/services/content";
import { contentMetadata } from "@/server/services/seo";
import { MediaImage } from "@/components/media-image";
import { DepartmentNavigation } from "@/components/department-navigation";
import { Pagination } from "@/components/pagination";
import { pageNumber, type SearchParams } from "@/lib/pagination";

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
  const people = await publicContent("PERSON", { department: entry.id, page });

  return (
    <>
      <DepartmentNavigation slug={slug} active="researchers" />
      <section
        className="department-researchers"
        aria-labelledby="department-researchers-heading"
      >
        <div className="research-section-heading">
          <div>
            <span className="eyebrow">THE PEOPLE</span>
            <h2 id="department-researchers-heading">Researchers</h2>
          </div>
          <p>Meet the people connected to this research department.</p>
        </div>
        {people.entries.length ? (
          <div className="department-researcher-grid">
            {people.entries.map((person) => (
              <Link
                className="department-researcher"
                href={`/members/${person.slug}`}
                key={person.id}
              >
                {person.data.coverId ? (
                  <MediaImage
                    id={person.data.coverId}
                    alt={person.data.title}
                    optimized
                    sizes="(max-width: 580px) 40vw, (max-width: 800px) 28vw, 18vw"
                  />
                ) : (
                  <span
                    className="department-researcher-placeholder"
                    aria-hidden="true"
                  >
                    {person.data.title.slice(0, 1)}
                  </span>
                )}
                <span className="department-researcher-name">
                  {person.data.title}
                </span>
                <span className="department-researcher-link">
                  View profile ↗
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="department-empty">
            Researchers linked to this department will appear here.
          </p>
        )}
        <Pagination
          path={`/research/${slug}`}
          params={query}
          page={page}
          total={people.total}
        />
      </section>
    </>
  );
}
