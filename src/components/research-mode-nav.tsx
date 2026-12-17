import Link from "next/link";

export function ResearchModeNav({
  selected,
}: {
  selected: "latest" | "departments";
}) {
  return (
    <nav className="research-mode-nav" aria-label="Research sections">
      <Link
        href="/research"
        className={selected === "latest" ? "selected" : undefined}
        aria-current={selected === "latest" ? "page" : undefined}
      >
        Latest Research
      </Link>
      <Link
        href="/research/departments"
        className={selected === "departments" ? "selected" : undefined}
        aria-current={selected === "departments" ? "page" : undefined}
      >
        Research Departments
      </Link>
    </nav>
  );
}
