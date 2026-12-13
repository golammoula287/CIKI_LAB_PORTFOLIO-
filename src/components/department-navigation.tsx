import Link from "next/link";

export function DepartmentNavigation({
  slug,
  active,
}: {
  slug: string;
  active: "researchers" | "research";
}) {
  return (
    <nav className="department-navigation" aria-label="Department pages">
      <Link
        href={`/research/${slug}`}
        aria-current={active === "researchers" ? "page" : undefined}
      >
        Researchers
      </Link>
      <Link
        href={`/research/${slug}/research`}
        aria-current={active === "research" ? "page" : undefined}
      >
        Related research
      </Link>
    </nav>
  );
}
