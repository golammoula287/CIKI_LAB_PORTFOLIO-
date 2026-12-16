"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useId, useState } from "react";
import { type SearchParams, valueOf } from "@/lib/pagination";
import { AchievementFilterFields } from "./filters";

export function PublicAchievementFilters({
  query,
  departments,
  activeCount,
}: {
  query: SearchParams;
  departments: { id: string; label: string }[];
  activeCount: number;
}) {
  const panelId = useId();
  const [expanded, setExpanded] = useState(false);
  const person = valueOf(query.person);
  return (
    <form
      className="publication-filters"
      role="search"
      aria-label="Find publications"
    >
      <div className="publication-search">
        <input
          aria-label="Search publications"
          type="search"
          name="q"
          defaultValue={valueOf(query.q)}
          maxLength={200}
          placeholder="Title, author, or venue"
        />
        <button type="submit" aria-label="Search">
          <Search size={19} aria-hidden="true" />
        </button>
      </div>
      <button
        className="publication-filter-toggle"
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setExpanded((open) => !open)}
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
        Filters{activeCount > 0 && ` (${activeCount})`}
      </button>
      <div
        className="publication-filter-options"
        id={panelId}
        hidden={!expanded}
      >
        <AchievementFilterFields query={query} departments={departments} />
        <button type="submit" className="button secondary">
          Apply filters
        </button>
      </div>
      {person && <input type="hidden" name="person" value={person} />}
    </form>
  );
}
