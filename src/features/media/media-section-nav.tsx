"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const sections = [
  { href: "/admin/media", label: "Media Upload" },
  { href: "/admin/media/home-banner", label: "Home banner" },
];

export function MediaSectionNav({
  canManageBanner,
}: {
  canManageBanner: boolean;
}) {
  const pathname = usePathname();
  return (
    <nav className="media-section-nav" aria-label="Media library sections">
      {sections
        .filter(
          (section) =>
            canManageBanner || section.href !== "/admin/media/home-banner",
        )
        .map((section) => {
          const active =
            section.href === "/admin/media"
              ? pathname === section.href
              : pathname === section.href ||
                pathname.startsWith(`${section.href}/`);
          return (
            <Link
              key={section.href}
              href={section.href}
              aria-current={active ? "page" : undefined}
            >
              {section.label}
            </Link>
          );
        })}
    </nav>
  );
}
