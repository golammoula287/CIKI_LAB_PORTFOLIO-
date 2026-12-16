import { statuses } from "./schema";
import { achievementStatusLabel, achievementTypeLabel } from "./labels";
import { valueOf, type SearchParams } from "@/lib/pagination";

export function AchievementFilterFields({
  query,
  departments,
}: {
  query: SearchParams;
  departments: { id: string; label: string }[];
}) {
  const maxYear = new Date().getFullYear() + 5;
  const year = Number(valueOf(query.year));
  return (
    <>
      <label className="field">
        Type
        <select name="type" defaultValue={valueOf(query.type)}>
          <option value="">All types</option>
          {Object.keys(statuses).map((type) => (
            <option key={type} value={type}>
              {achievementTypeLabel(type)}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        Year
        <input
          name="year"
          type="number"
          min={1900}
          max={maxYear}
          defaultValue={
            Number.isInteger(year) && year >= 1900 && year <= maxYear
              ? year
              : ""
          }
        />
      </label>
      <label className="field">
        Research status
        <select name="status" defaultValue={valueOf(query.status)}>
          <option value="">All statuses</option>
          {[...new Set(Object.values(statuses).flat())].map((status) => (
            <option key={status} value={status}>
              {achievementStatusLabel(status)}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        Department
        <select name="department" defaultValue={valueOf(query.department)}>
          <option value="">All departments</option>
          {departments.map((d) => (
            <option value={d.id} key={d.id}>
              {d.label}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}

export function AchievementFilters({
  query,
  departments,
  admin = false,
}: {
  query: SearchParams;
  departments: { id: string; label: string }[];
  admin?: boolean;
}) {
  return (
    <form className="filter-form">
      <label className="field">
        Search
        <input
          name="q"
          defaultValue={valueOf(query.q)}
          placeholder="Title, author, venue"
        />
      </label>
      <AchievementFilterFields query={query} departments={departments} />
      {query.person && (
        <input type="hidden" name="person" value={valueOf(query.person)} />
      )}
      {admin && (
        <label className="field">
          Website state
          <select name="state" defaultValue={valueOf(query.state)}>
            <option value="">All states</option>
            <option value="draft">Unpublished</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </label>
      )}
      <button className="button secondary">Filter</button>
    </form>
  );
}
