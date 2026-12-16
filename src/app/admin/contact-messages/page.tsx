import { redirect } from "next/navigation";
import { Pagination } from "@/components/pagination";
import { PAGE_SIZE, pageNumber, type SearchParams } from "@/lib/pagination";
import { requireStaff } from "@/server/auth";
import { getDb } from "@/server/db";
import { getSettings } from "@/server/services/content";

export default async function ContactMessagesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requireStaff();
  if (user.role === "EDITOR") redirect("/admin");

  const params = await searchParams;
  const db = getDb();
  const [total, { data: settings }] = await Promise.all([
    db.contactMessage.count(),
    getSettings(),
  ]);
  const page = Math.min(
    pageNumber(params.page),
    Math.max(1, Math.ceil(total / PAGE_SIZE)),
  );
  const messages = await db.contactMessage.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });
  const dateTime = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: settings.timezone,
  });

  return (
    <>
      <div className="admin-heading">
        <div>
          <h1>Contact messages</h1>
          <p>Inquiries from the public Get in Touch form.</p>
        </div>
      </div>
      {messages.length ? (
        <>
          <div className="form-stack contact-inbox">
            {messages.map((entry) => (
              <details className="panel" key={entry.id}>
                <summary>
                  <strong>{entry.subject}</strong>
                  <span>
                    {entry.name} ·{" "}
                    <time dateTime={entry.createdAt.toISOString()}>
                      {dateTime.format(entry.createdAt)}
                    </time>
                  </span>
                </summary>
                <p className="preserve-lines">{entry.message}</p>
                <a className="text-link" href={`mailto:${entry.email}`}>
                  Reply to {entry.email}
                </a>
              </details>
            ))}
          </div>
          <Pagination
            path="/admin/contact-messages"
            params={params}
            page={page}
            total={total}
          />
        </>
      ) : (
        <div className="panel">
          <p>No contact messages yet.</p>
        </div>
      )}
    </>
  );
}
