import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { PageHeading, EmptyState } from "@/components/page-heading";
import { Pagination } from "@/components/pagination";
import { PersonCard } from "@/features/content/person-profile";
import { getPublicContent, publicContent } from "@/server/services/content";
import { contentMetadata } from "@/server/services/seo";
import { PAGE_SIZE, pageNumber, type SearchParams } from "@/lib/pagination";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const department = await getPublicContent("DEPARTMENT", slug);
  return department
    ? contentMetadata(
        `/research/${slug}/researchers`,
        `Researchers · ${department.data.title}`,
      )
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
  const department = await getPublicContent("DEPARTMENT", slug);
  if (!department) notFound();
  const people = await publicContent("PERSON", {
    department: department.id,
    page,
  });

  return (
    <>
      <Link className="research-breadcrumb" href={`/research/${slug}`}>
        <ArrowLeft size={15} aria-hidden="true" /> {department.data.title}
      </Link>
      <PageHeading
        title={`Researchers in ${department.data.title}`}
        description={`Meet the people working in this department.`}
      />
      {people.entries.length ? (
        <div className="department-people-list">
          {people.entries.map((person) => (
            <PersonCard
              href={`/members/${person.slug}`}
              key={person.id}
              data={person.data}
              heading="h2"
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No researchers listed yet"
          description={`Researchers in ${department.data.title} will appear here.`}
        />
      )}
      {(page > 1 || people.total > PAGE_SIZE) && (
        <Pagination
          path={`/research/${slug}/researchers`}
          params={query}
          page={page}
          total={people.total}
        />
      )}
    </>
  );
}
