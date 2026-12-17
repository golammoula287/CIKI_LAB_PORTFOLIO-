"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useId, useState } from "react";
import { type SearchParams, valueOf } from "@/lib/pagination";

export function PublicPositionFilters({ query }: { query: SearchParams }) {
  const panelId = useId();
  const [expanded, setExpanded] = useState(false);
  const status = valueOf(query.status) === "all" ? "all" : "open";

  return (
    <form
      className="publication-filters recruitment-public-filters"
      role="search"
      aria-label="Find positions"
    >
      <div className="publication-search">
        <input
          aria-label="Search positions"
          type="search"
          name="q"
          defaultValue={valueOf(query.q)}
          maxLength={200}
          placeholder="Search positions"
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
        Filters{status === "all" ? " (1)" : ""}
      </button>
      <div
        className="publication-filter-options"
        id={panelId}
        hidden={!expanded}
      >
        <label className="field">
          Status
          <select name="status" defaultValue={status}>
            <option value="open">Open positions</option>
            <option value="all">All positions</option>
          </select>
        </label>
        <button type="submit" className="button secondary">
          Apply filters
        </button>
      </div>
    </form>
  );
}
