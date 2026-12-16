"use client";

import { useId, useRef, useState } from "react";
import { MAX_RESEARCH_PROFILES, type ContentData } from "./schema";

type ProfileLink = ContentData["researchProfiles"][number];
const platforms = [
  "ResearchGate",
  "Google Scholar",
  "ORCID",
  "Scopus",
  "GitHub",
];

export function ResearchProfileFields({ initial }: { initial: ProfileLink[] }) {
  const datalist = useId();
  const nextId = useRef(initial.length);
  const [rows, setRows] = useState(() =>
    initial.map((profile, id) => ({ ...profile, id })),
  );

  function update(id: number, field: keyof ProfileLink, value: string) {
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, [field]: value } : row)),
    );
  }

  return (
    <fieldset className="full-width form-stack">
      <legend>Research profile links (optional)</legend>
      <input
        type="hidden"
        name="researchProfiles"
        value={JSON.stringify(rows.map(({ label, url }) => ({ label, url })))}
      />
      <datalist id={datalist}>
        {platforms.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      {rows.map(({ id, label, url }) => (
        <div key={id} className="repeat-row">
          <div className="form-grid">
            <label className="field">
              Platform or label
              <input
                list={datalist}
                placeholder="ResearchGate or Google Scholar"
                value={label}
                maxLength={80}
                required
                onChange={(event) => update(id, "label", event.target.value)}
              />
            </label>
            <label className="field">
              Profile URL
              <input
                type="url"
                placeholder="https://…"
                value={url}
                maxLength={500}
                required
                onChange={(event) => update(id, "url", event.target.value)}
              />
            </label>
          </div>
          <button
            className="button secondary"
            type="button"
            aria-label={
              label.trim()
                ? `Remove ${label.trim()} link`
                : "Remove profile link"
            }
            onClick={() =>
              setRows((current) => current.filter((row) => row.id !== id))
            }
          >
            Remove link
          </button>
        </div>
      ))}
      <button
        className="button secondary"
        type="button"
        disabled={rows.length >= MAX_RESEARCH_PROFILES}
        onClick={() => {
          const id = nextId.current++;
          setRows((current) => [...current, { id, label: "", url: "" }]);
        }}
      >
        Add research profile link
      </button>
    </fieldset>
  );
}
