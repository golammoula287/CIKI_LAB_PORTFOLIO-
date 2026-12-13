"use client";

import { useEffect, useRef } from "react";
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
  const current = Object.fromEntries(searchParams.entries());

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function apply(form: HTMLFormElement) {
    const params = new URLSearchParams();
    new FormData(form).forEach((value, key) => {
      if (typeof value === "string" && value.trim())
        params.set(key, value.trim());
    });
    const query = params.toString();
    if (query !== searchParams.toString()) {
      document.dispatchEvent(new Event("page-action-start"));
    }
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <form
      className="filter-form people-filter-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (timer.current) clearTimeout(timer.current);
        apply(event.currentTarget);
      }}
    >
      <label className="field">
        <span>Search people</span>
        <input
          type="search"
          name="q"
          placeholder="Name, expertise or keyword"
          defaultValue={current.q || ""}
          onChange={(event) => {
            const form = event.currentTarget.form;
            if (!form) return;
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => apply(form), 350);
          }}
        />
      </label>
      <label className="field">
        <span>Membership</span>
        <select
          name="category"
          defaultValue={current.category || ""}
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
          defaultValue={current.department || ""}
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
          if (timer.current) clearTimeout(timer.current);
          event.currentTarget.form?.reset();
          if (searchParams.toString()) {
            document.dispatchEvent(new Event("page-action-start"));
          }
          router.push(pathname, { scroll: false });
        }}
      >
        Clear filters
      </button>
    </form>
  );
}
