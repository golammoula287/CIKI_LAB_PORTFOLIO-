import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireStaff } from "@/server/auth";
import { getDb } from "@/server/db";
import { CategoryEditor } from "@/features/settings/editor";

export default async function EditCategory({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireStaff();
  if (user.role === "EDITOR") redirect("/admin/categories");
  const { id } = await params;
  const [category, publishedProfiles] = await Promise.all([
    getDb().membershipCategory.findUnique({ where: { id } }),
    getDb().contentRecord.findMany({
      where: {
        kind: "PERSON",
        archivedAt: null,
        publishedRevisionId: { not: null },
      },
      select: { publishedRevision: { select: { categoryId: true } } },
    }),
  ]);
  if (!category) notFound();
  const publishedCount = publishedProfiles.filter(
    (profile) => profile.publishedRevision?.categoryId === category.id,
  ).length;
  return (
    <>
      <Link className="back-link" href="/admin/categories">
        ← Membership categories
      </Link>
      <div className="admin-heading">
        <div>
          <h1>Edit category</h1>
          <p>
            Update the public label or directory order. The stable key cannot be
            changed.
          </p>
        </div>
      </div>
      <CategoryEditor value={{ ...category, publishedCount }} />
    </>
  );
}
