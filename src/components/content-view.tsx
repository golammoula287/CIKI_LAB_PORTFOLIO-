import {
  type ContentData,
  type Kind,
  positionIsOpen,
} from "@/features/content/schema";
import { MediaImage } from "./media-image";
import { ApplicationForm } from "@/features/recruitment/application-form";
import { PersonProfile } from "@/features/content/person-profile";
export function ContentView({
  kind,
  data,
  preview = false,
  timezone = "Asia/Dhaka",
  recordId,
  applicationDepartments = [],
  optimizedImages = false,
}: {
  kind: Kind;
  data: ContentData;
  preview?: boolean;
  timezone?: string;
  recordId?: string;
  applicationDepartments?: { id: string; label: string }[];
  optimizedImages?: boolean;
}) {
  if (kind === "PERSON") return <PersonProfile data={data} preview={preview} />;
  if (
    kind === "PAGE" &&
    !preview &&
    !data.coverId &&
    !data.summary &&
    !data.body &&
    !data.sections.length
  )
    return null;
  return (
    <article className="content-view">
      {preview && <h2>{data.title}</h2>}
      {data.coverId && (
        <MediaImage
          id={data.coverId}
          alt={data.title}
          optimized={optimizedImages}
          sizes="(max-width: 760px) 100vw, 760px"
        />
      )}
      {data.summary && <p className="content-intro">{data.summary}</p>}
      {data.body && <div className="prose preserve-lines">{data.body}</div>}
      {data.sections.map((s, i) => (
        <section className="content-block" key={i}>
          <h2>{s.heading}</h2>
          <p className="preserve-lines">{s.body}</p>
        </section>
      ))}
      {kind === "POSITION" && (
        <>
          <div className="position-facts">
            {data.positionType && <span>{data.positionType}</span>}
            {data.location && <span>{data.location}</span>}
            {data.workMode && <span>{data.workMode}</span>}
            {data.hoursPerWeek && <span>{data.hoursPerWeek}</span>}
            {data.compensation && <span>{data.compensation}</span>}
          </div>
          <span className="badge">
            {positionIsOpen(data) ? "Open position" : "Applications closed"}
          </span>
          {data.responsibilities && (
            <section className="content-block">
              <h2>Role responsibilities</h2>
              <p className="preserve-lines">{data.responsibilities}</p>
            </section>
          )}
          {data.deadline && (
            <p>
              Deadline:{" "}
              {new Intl.DateTimeFormat("en-GB", {
                dateStyle: "long",
                timeStyle: "short",
                timeZone: timezone,
              }).format(new Date(data.deadline))}{" "}
              ({timezone})
            </p>
          )}
          {[
            ["Eligibility criteria", data.eligibility],
            ["Benefits", data.benefits],
            ["How to apply", data.howToApply],
          ].map(
            ([title, text]) =>
              text && (
                <section className="content-block" key={title}>
                  <h2>{title}</h2>
                  <p className="preserve-lines">{text}</p>
                </section>
              ),
          )}
          {data.applyUrl && positionIsOpen(data) && (
            <a
              href={data.applyUrl}
              className="button primary"
              target="_blank"
              rel="noopener noreferrer"
            >
              Apply externally ↗
            </a>
          )}
          {recordId && positionIsOpen(data) && (
            <ApplicationForm
              positionId={recordId}
              departments={applicationDepartments}
            />
          )}
        </>
      )}
      {kind === "ALBUM" && (
        <>
          {data.eventDate && <p>Event date: {data.eventDate}</p>}
          <div className="photo-grid">
            {data.photos.map((p, i) => (
              <figure key={`${p.assetId}-${i}`}>
                <MediaImage
                  id={p.assetId}
                  alt={p.alt}
                  optimized={optimizedImages}
                  sizes="(max-width: 760px) 100vw, 50vw"
                />
                {p.caption && <figcaption>{p.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </>
      )}
    </article>
  );
}
