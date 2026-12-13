import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireStaff } from "@/server/auth";
import { getDb } from "@/server/db";
import { ApplicationStatus } from "@/features/recruitment/application-status";
import { CreatePeopleDraft } from "@/features/recruitment/create-person-draft";
import { EmailApplicant } from "@/features/recruitment/email-applicant";

export default async function ApplicationDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireStaff();
  if (user.role === "EDITOR") redirect("/admin");
  const { id } = await params;
  const item = await getDb().recruitmentApplication.findUnique({
    where: { id },
  });
  if (!item) notFound();
  const departmentNames = item.departmentIds.length
    ? await getDb().contentRecord.findMany({
        where: { id: { in: item.departmentIds }, kind: "DEPARTMENT" },
        select: { publishedRevision: { select: { title: true } } },
      })
    : [];
  const date = item.createdAt.toLocaleString("en-GB", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  });
  return (
    <>
      <Link className="back-link" href="/admin/applications">
        ← Applications
      </Link>
      <div className="admin-heading">
        <div>
          <h1>{item.applicantName}</h1>
          <p>
            Applied for {item.positionTitle} · {date}
          </p>
        </div>
        <a
          className="button primary"
          href={`/api/admin/applications/${item.id}/resume`}
        >
          Download CV
        </a>
      </div>
      <div className="application-detail-grid">
        <section className="panel form-stack">
          <h2>Candidate details</h2>
          {item.profilePhotoData && (
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/admin/applications/${item.id}/photo`}
                alt={`${item.applicantName} profile`}
                width={180}
                height={180}
                style={{
                  width: 180,
                  height: 180,
                  borderRadius: 14,
                  objectFit: "cover",
                }}
              />
            </div>
          )}
          <p>
            <strong>Email</strong>
            <br />
            <a className="text-link" href={`mailto:${item.email}`}>
              {item.email}
            </a>
          </p>
          {item.phone && (
            <p>
              <strong>Phone</strong>
              <br />
              <a className="text-link" href={`tel:${item.phone}`}>
                {item.phone}
              </a>
            </p>
          )}
          <p>
            <strong>Location</strong>
            <br />
            {item.location}
          </p>
          <p>
            <strong>Education</strong>
            <br />
            {item.education}
          </p>
          <p>
            <strong>Qualifications</strong>
            <br />
            {item.qualification}
          </p>
          <p>
            <strong>Skills</strong>
            <br />
            {item.skills}
          </p>
          {item.profileSummary && (
            <p>
              <strong>Candidate summary</strong>
              <br />
              {item.profileSummary}
            </p>
          )}
          {item.orcid && (
            <p>
              <strong>ORCID</strong>
              <br />
              <a
                className="text-link"
                href={`https://orcid.org/${item.orcid}`}
                target="_blank"
                rel="noreferrer"
              >
                {item.orcid} ↗
              </a>
            </p>
          )}
          {item.researchInterests && (
            <p>
              <strong>Research interests</strong>
              <br />
              {item.researchInterests}
            </p>
          )}
          {departmentNames.length > 0 && (
            <p>
              <strong>Departments of interest</strong>
              <br />
              {departmentNames
                .map((department) => department.publishedRevision?.title)
                .filter(Boolean)
                .join(", ")}
            </p>
          )}
          {item.availability && (
            <p>
              <strong>Availability</strong>
              <br />
              {item.availability}
            </p>
          )}
          {item.compensationExpectation && (
            <p>
              <strong>Compensation expectation</strong>
              <br />
              {item.compensationExpectation}
            </p>
          )}
          <p>
            <strong>Experience</strong>
          </p>
          <p className="preserve-lines">{item.experience}</p>
          {item.linkedinUrl && (
            <p>
              <strong>LinkedIn</strong>
              <br />
              <a
                className="text-link"
                href={item.linkedinUrl}
                target="_blank"
                rel="noreferrer"
              >
                Open profile ↗
              </a>
            </p>
          )}
          {item.portfolioUrl && (
            <p>
              <strong>Portfolio</strong>
              <br />
              <a
                className="text-link"
                href={item.portfolioUrl}
                target="_blank"
                rel="noreferrer"
              >
                Open portfolio ↗
              </a>
            </p>
          )}
          <p>
            <strong>Cover letter</strong>
          </p>
          <p className="preserve-lines">{item.coverLetter}</p>
          <p className="muted">CV: {item.resumeName || "Not provided"}</p>
          <p className="muted">
            Application data consent recorded{" "}
            {item.consentAt.toLocaleDateString("en-GB", {
              timeZone: "Asia/Dhaka",
            })}
            .
          </p>
        </section>
        <aside className="panel form-stack">
          <h2>Recruitment stage</h2>
          <ApplicationStatus id={item.id} status={item.status} />
          <hr />
          <h2>People profile</h2>
          <p>
            Create an unpublished People draft with the submitted portrait,
            biography, contact details, education, qualifications, skills, and
            experience.
          </p>
          <CreatePeopleDraft
            applicationId={item.id}
            personDraftId={item.personDraftId}
          />
          <hr />
          <EmailApplicant
            id={item.id}
            applicantName={item.applicantName}
            applicantEmail={item.email}
            positionTitle={item.positionTitle}
          />
        </aside>
      </div>
    </>
  );
}
