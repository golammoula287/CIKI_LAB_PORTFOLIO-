import Link from "next/link";
import { MediaImage } from "@/components/media-image";
import type { ContentData } from "./schema";

export function PersonPortrait({
  data,
  size = "card",
  optimized = true,
}: {
  data: Pick<ContentData, "title" | "coverId">;
  size?: "card" | "profile";
  optimized?: boolean;
}) {
  const className = `person-portrait person-portrait--${size}`;
  return data.coverId ? (
    <MediaImage
      id={data.coverId}
      alt=""
      className={className}
      optimized={optimized}
      sizes={size === "card" ? "64px" : "(max-width: 560px) 88px, 144px"}
    />
  ) : (
    <span className={className} aria-hidden="true">
      {Array.from(data.title)[0]?.toLocaleUpperCase()}
    </span>
  );
}

export function PersonCard({
  data,
  href,
  category,
  heading = "h2",
}: {
  data: Pick<ContentData, "title" | "coverId" | "summary">;
  href: string;
  category?: string;
  heading?: "h2" | "h3";
}) {
  const Heading = heading;
  return (
    <Link className="person-card" href={href}>
      <PersonPortrait data={data} />
      <div className="person-card-copy">
        <Heading>{data.title}</Heading>
        {data.summary && <p>{data.summary}</p>}
        {category && <span className="person-card-category">{category}</span>}
      </div>
      <span className="person-card-arrow" aria-hidden="true">
        →
      </span>
    </Link>
  );
}

export function PersonProfile({
  data,
  category,
  departments = [],
  researchHref,
  preview = false,
}: {
  data: ContentData;
  category?: string;
  departments?: { id: string; slug: string; title: string }[];
  researchHref?: string;
  preview?: boolean;
}) {
  const Heading = preview ? "h2" : "h1";
  const SectionHeading = preview ? "h3" : "h2";
  const links = new Map(
    [
      ...(data.orcid
        ? [{ label: "ORCID iD", url: `https://orcid.org/${data.orcid}` }]
        : []),
      ...(data.website
        ? [{ label: "Personal website", url: data.website }]
        : []),
      ...data.researchProfiles,
    ].map((link) => [link.url, link]),
  );
  const phoneUrl = data.phone.replace(/[^+\d]/g, "");
  const hasDetails =
    links.size > 0 || departments.length > 0 || data.email || phoneUrl;
  const hasBiography = data.body || data.sections.length > 0;

  return (
    <article className="person-profile">
      <header className="person-profile-header">
        <PersonPortrait data={data} size="profile" optimized={!preview} />
        <div className="person-profile-identity">
          <Heading>{data.title}</Heading>
          {data.summary && (
            <p className="person-role preserve-lines">{data.summary}</p>
          )}
          {(category || data.advisory) && (
            <div className="person-profile-tags">
              {category && <span className="badge">{category}</span>}
              {data.advisory && category !== "Advisory panel" && (
                <span className="badge">Advisory panel</span>
              )}
            </div>
          )}
          {researchHref && (
            <Link className="text-link" href={researchHref}>
              View research contributions <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      </header>
      <div
        className={
          hasBiography && hasDetails
            ? "person-profile-body person-profile-columns"
            : "person-profile-body"
        }
      >
        {hasBiography ? (
          <div className="person-biography">
            {data.body && (
              <section>
                <SectionHeading>Biography</SectionHeading>
                <p className="preserve-lines">{data.body}</p>
              </section>
            )}
            {data.sections.map(({ heading, body }, index) => (
              <section key={index}>
                <SectionHeading>{heading}</SectionHeading>
                <p className="preserve-lines">{body}</p>
              </section>
            ))}
          </div>
        ) : null}
        {hasDetails ? (
          <div className="person-profile-details">
            {links.size > 0 && (
              <section>
                <SectionHeading>Research profiles</SectionHeading>
                <ul>
                  {[...links.values()].map(({ label, url }) => (
                    <li key={url}>
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        {label} <span aria-hidden="true">↗</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {departments.length > 0 && (
              <section>
                <SectionHeading>Research departments</SectionHeading>
                <ul>
                  {departments.map((department) => (
                    <li key={department.id}>
                      <Link href={`/research/${department.slug}`}>
                        {department.title} <span aria-hidden="true">→</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {(data.email || phoneUrl) && (
              <section>
                <SectionHeading>Contact</SectionHeading>
                <ul>
                  {data.email && (
                    <li>
                      <a href={`mailto:${data.email}`}>{data.email}</a>
                    </li>
                  )}
                  {phoneUrl && (
                    <li>
                      <a href={`tel:${phoneUrl}`}>{data.phone}</a>
                    </li>
                  )}
                </ul>
              </section>
            )}
          </div>
        ) : null}
      </div>
    </article>
  );
}
