import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { getPublicContent } from "@/server/services/content";
import { PageHeading } from "@/components/page-heading";

export default async function DepartmentLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entry = await getPublicContent("DEPARTMENT", slug);
  if (!entry) notFound();

  return (
    <div className="container page-section research-page department-page">
      <Link className="research-breadcrumb" href="/research/departments">
        <ArrowLeft size={15} aria-hidden="true" /> Research departments
      </Link>
      <PageHeading title={entry.data.title} description={entry.data.summary} />
      {children}
    </div>
  );
}
