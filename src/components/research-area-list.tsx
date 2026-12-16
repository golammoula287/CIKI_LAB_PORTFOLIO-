import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ResearchIcon } from "./research-icon";

export function ResearchAreaList({
  areas,
  heading = "h3",
}: {
  areas: {
    id: string;
    slug: string;
    data: { title: string; summary: string };
  }[];
  heading?: "h2" | "h3";
}) {
  const Heading = heading;
  return (
    <ul className="research-area-list">
      {areas.map(({ id, slug, data }) => {
        const titleId = `research-area-${slug}`;
        return (
          <li key={id}>
            <Link
              className="research-area-row"
              href={`/research/${slug}`}
              aria-labelledby={titleId}
            >
              <ResearchIcon slug={slug} />
              <div className="research-area-copy">
                <Heading id={titleId}>{data.title}</Heading>
                {data.summary && <p>{data.summary}</p>}
              </div>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
