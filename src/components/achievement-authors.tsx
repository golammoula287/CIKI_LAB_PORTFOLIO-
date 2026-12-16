import Link from "next/link";

type AuthorEntry = {
  id: string;
  name: string;
  affiliation?: string;
  person?: {
    slug: string;
    archivedAt: Date | null;
    publishedRevisionId: string | null;
  } | null;
};

export function AchievementAuthors({
  authors,
  entries,
  showAffiliations = false,
  compact = false,
}: {
  authors: string;
  entries: AuthorEntry[];
  showAffiliations?: boolean;
  compact?: boolean;
}) {
  const names: AuthorEntry[] = entries.length
    ? entries
    : authors
        .split(";")
        .map((name, index) => ({ id: String(index), name: name.trim() }))
        .filter((entry) => entry.name);

  if (!names.length) return null;
  const visibleNames = compact ? names.slice(0, 3) : names;
  const hiddenCount = names.length - visibleNames.length;

  return (
    <div
      className={`achievement-authors${compact ? " achievement-authors-compact" : ""}`}
    >
      {!compact && <span className="achievement-authors-label">Authors</span>}
      <ul aria-label={compact ? "Authors" : undefined}>
        {visibleNames.map((author) => {
          const profile = author.person;
          const linked =
            profile && !profile.archivedAt && profile.publishedRevisionId;
          return (
            <li key={author.id}>
              {linked ? (
                <Link href={`/members/${profile.slug}`}>{author.name}</Link>
              ) : (
                <span>{author.name}</span>
              )}
              {showAffiliations && author.affiliation && (
                <small> — {author.affiliation}</small>
              )}
            </li>
          );
        })}
        {hiddenCount > 0 && <li>and {hiddenCount} more</li>}
      </ul>
    </div>
  );
}
