import Link from "next/link";
import { redirect } from "next/navigation";
import { requireStaff } from "@/server/auth";
import { getDb } from "@/server/db";
import { CreatePeopleDraft } from "@/features/recruitment/create-person-draft";

const statusLabel: Record<string, string> = {
  NEW: "New",
  REVIEWING: "Reviewing",
  SHORTLISTED: "Shortlisted",
  INTERVIEW: "Interview",
  REJECTED: "Not selected",
  HIRED: "Hired",
};

export default async function Applications({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; position?: string }>;
}) {
  const user = await requireStaff();
  if (user.role === "EDITOR") redirect("/admin");
  const query = await searchParams;
  const statuses = Object.keys(statusLabel);
  const status = statuses.includes(query.status || "") ? query.status : "";
  const [applications, counts, positions] = await Promise.all([
    getDb().recruitmentApplication.findMany({
      where: {
        ...(status ? { status: status as never } : {}),
        ...(query.position ? { positionId: query.position } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        positionId: true,
        positionTitle: true,
        applicantName: true,
        email: true,
        location: true,
        status: true,
        createdAt: true,
        resumeName: true,
        personDraftId: true,
      },
    }),
    getDb().recruitmentApplication.groupBy({ by: ["status"], _count: true }),
    getDb().contentRecord.findMany({
      where: { kind: "POSITION" },
      select: { id: true, publishedRevision: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const total = counts.reduce((sum, item) => sum + item._count, 0);
  return (
    <>
      <div className="admin-heading">
        <div>
          <h1>Applications</h1>
          <p>Review candidates across every published position.</p>
        </div>
        <Link className="button secondary" href="/admin/recruitment">
          Recruitment Portal · Positions
        </Link>
      </div>
      <div className="stat-grid application-stats">
        <div className="stat-card">
          <span>Total applications</span>
          <strong>{total}</strong>
        </div>
        <div className="stat-card">
          <span>New</span>
          <strong>
            {counts.find((item) => item.status === "NEW")?._count || 0}
          </strong>
        </div>
        <div className="stat-card">
          <span>Under review</span>
          <strong>
            {counts.find((item) => item.status === "REVIEWING")?._count || 0}
          </strong>
        </div>
        <div className="stat-card">
          <span>Shortlisted</span>
          <strong>
            {counts.find((item) => item.status === "SHORTLISTED")?._count || 0}
          </strong>
        </div>
      </div>
      <form className="filter-form">
        <label className="field">
          Application stage
          <select name="status" defaultValue={status}>
            <option value="">All stages</option>
            {Object.entries(statusLabel).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Position
          <select name="position" defaultValue={query.position || ""}>
            <option value="">All positions</option>
            {positions.map((position) => (
              <option key={position.id} value={position.id}>
                {position.publishedRevision?.title || "Draft position"}
              </option>
            ))}
          </select>
        </label>
        <button className="button secondary">Filter</button>
      </form>
      <div className="panel table-scroll">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Applicant</th>
              <th>Position</th>
              <th>Location</th>
              <th>Received</th>
              <th>Stage</th>
              <th>CV</th>
              <th>People profile</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((application) => (
              <tr key={application.id}>
                <td>
                  <Link href={`/admin/applications/${application.id}`}>
                    <strong>{application.applicantName}</strong>
                    <br />
                    {application.email}
                  </Link>
                </td>
                <td>{application.positionTitle}</td>
                <td>{application.location}</td>
                <td>
                  {application.createdAt.toLocaleDateString("en-GB", {
                    timeZone: "UTC",
                  })}
                </td>
                <td>{statusLabel[application.status]}</td>
                <td>
                  {application.resumeName ? (
                    <a
                      className="text-link"
                      href={`/api/admin/applications/${application.id}/resume`}
                    >
                      Download CV
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td>
                  <CreatePeopleDraft
                    applicationId={application.id}
                    personDraftId={application.personDraftId}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!applications.length && (
          <p>No applications match these filters yet.</p>
        )}
      </div>
    </>
  );
}
