"use client";

import { SlidersHorizontal } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type Option = { id: string; label: string };

export function PeopleFilters({
  categories,
  departments,
}: {
  categories: Option[];
  departments: Option[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const filterPanelId = useId();
  const [showFilters, setShowFilters] = useState(false);
  const category = searchParams.get("category") || "";
  const department = searchParams.get("department") || "";
  const activeFilters = Number(Boolean(category)) + Number(Boolean(department));

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function apply(form: HTMLFormElement) {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;

    const params = new URLSearchParams();
    new FormData(form).forEach((value, key) => {
      if (typeof value === "string" && value.trim())
        params.set(key, value.trim());
    });
    const query = params.toString();
    if (query === searchParams.toString()) return;
    document.dispatchEvent(new Event("page-action-start"));
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <form
      className="filter-form people-filter-form"
      onSubmit={(event) => {
        event.preventDefault();
        apply(event.currentTarget);
      }}
    >
      <label className="field people-filter-search">
        <span>Search people</span>
        <input
          type="search"
          name="q"
          placeholder="Search by name or role"
          defaultValue={searchParams.get("q") || ""}
          onChange={(event) => {
            const form = event.currentTarget.form;
            if (!form) return;
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => apply(form), 350);
          }}
        />
      </label>
      <button
        className="people-filter-toggle"
        type="button"
        aria-controls={filterPanelId}
        aria-expanded={showFilters}
        onClick={() => setShowFilters((open) => !open)}
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
        Filters{activeFilters > 0 && ` (${activeFilters})`}
      </button>
      <div
        className="people-filter-options"
        id={filterPanelId}
        hidden={!showFilters}
      >
        <label className="field">
          <span>Membership</span>
          <select
            name="category"
            defaultValue={category}
            onChange={(event) => apply(event.currentTarget.form!)}
          >
            <option value="">All categories</option>
            {categories.map((option) => (
              <option value={option.id} key={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Department</span>
          <select
            name="department"
            defaultValue={department}
            onChange={(event) => apply(event.currentTarget.form!)}
          >
            <option value="">All departments</option>
            {departments.map((option) => (
              <option value={option.id} key={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button
          className="people-filter-clear"
          type="button"
          onClick={(event) => {
            const form = event.currentTarget.form!;
            form
              .querySelectorAll<HTMLInputElement | HTMLSelectElement>(
                "input[type='search'], select",
              )
              .forEach((control) => {
                control.value = "";
              });
            apply(form);
          }}
        >
          Clear filters
        </button>
      </div>
    </form>
  );
}
