import { requireStaff } from "@/server/auth";
import { getDb } from "@/server/db";
import Link from "next/link";
import { CategoryEditor, CategoryDelete } from "@/features/settings/editor";
export default async function Categories() {
  const user = await requireStaff();
  if (user.role === "EDITOR")
    return (
      <p className="notice">Administrators manage membership categories.</p>
    );
  const items = await getDb().membershipCategory.findMany({
    orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
  });
  const publishedProfiles = await getDb().contentRecord.findMany({
    where: {
      kind: "PERSON",
      archivedAt: null,
      publishedRevisionId: { not: null },
    },
    select: { publishedRevision: { select: { categoryId: true } } },
  });
  const countByCategory = new Map<string, number>();
  for (const profile of publishedProfiles) {
    const categoryId = profile.publishedRevision?.categoryId;
    if (categoryId)
      countByCategory.set(
        categoryId,
        (countByCategory.get(categoryId) || 0) + 1,
      );
  }
  const assignedProfileCount = [...countByCategory.values()].reduce(
    (sum, count) => sum + count,
    0,
  );
  return (
    <>
      <div className="admin-heading">
        <div>
          <h1>Membership categories</h1>
          <p>
            Manage the membership labels used on People profiles and the public
            directory.
          </p>
        </div>
      </div>
      <div className="category-overview">
        <div>
          <span>Categories</span>
          <strong>{items.length}</strong>
        </div>
        <div>
          <span>Published profiles assigned</span>
          <strong>{assignedProfileCount}</strong>
        </div>
      </div>
      <section className="category-create-section">
        <div>
          <h2>Add a category</h2>
          <p>
            Create a label for grouping People profiles. The key is generated
            from the label and stays fixed after creation.
          </p>
        </div>
        <CategoryEditor
          value={{
            id: "",
            key: "",
            label: "",
            sortOrder: items.length,
            publishedCount: 0,
          }}
        />
      </section>
      <section className="category-list-section">
        <div className="category-section-heading">
          <div>
            <h2>Current categories</h2>
            <p>
              Changing a label or order keeps the category attached to existing
              profiles.
            </p>
          </div>
        </div>
        {items.length ? (
          <div className="panel table-scroll">
            <table className="admin-table category-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Stable key</th>
                  <th>Published profiles</th>
                  <th>Order</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.label}</strong>
                    </td>
                    <td>
                      <code>{item.key}</code>
                    </td>
                    <td>{countByCategory.get(item.id) || 0}</td>
                    <td>{item.sortOrder}</td>
                    <td>
                      <div className="category-row-actions">
                        <Link
                          className="button secondary"
                          href={`/admin/categories/${item.id}`}
                        >
                          Edit
                        </Link>
                        <CategoryDelete id={item.id} label={item.label} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="panel muted">
            No categories yet. Use the form above to create the first one.
          </p>
        )}
      </section>
    </>
  );
}
