import Link from "next/link";

export function ResearchNavigation({
  active,
}: {
  active: "recent" | "departments";
}) {
  return (
    <nav className="research-navigation" aria-label="Research pages">
      <Link
        href="/research"
        aria-current={active === "recent" ? "page" : undefined}
      >
        Recent research
      </Link>
      <Link
        href="/research/departments"
        aria-current={active === "departments" ? "page" : undefined}
      >
        Research departments
      </Link>
    </nav>
  );
}
