"use client";
import { useActionState, useState } from "react";
import { useActionToast } from "@/components/admin-toaster";
import {
  saveSettingsAction,
  saveCategoryAction,
  deleteCategoryAction,
} from "@/server/actions/settings";
import { type SettingsData } from "./schema";
import { TextField, type Choice } from "@/features/content/editor";
export function SettingsEditor({
  initial,
  version,
  media,
}: {
  initial: SettingsData;
  version: number;
  media: Choice[];
}) {
  const [state, action, pending] = useActionState(saveSettingsAction, {
    error: "",
  });
  useActionToast(state);
  const [links, setLinks] = useState(initial.socialLinks);
  return (
    <form action={action} className="panel form-stack">
      <input name="version" type="hidden" value={version} />
      <input name="socialLinks" type="hidden" value={JSON.stringify(links)} />
      <div className="form-grid">
        <TextField
          name="labName"
          label="Official lab name"
          value={initial.labName}
          required
        />
        <TextField name="tagline" label="Tagline" value={initial.tagline} />
        <TextField
          name="description"
          label="Default SEO description"
          value={initial.description}
          multiline
        />
        <TextField
          name="office"
          label="Office address"
          value={initial.office}
          multiline
        />
        <TextField name="phone" label="Public phone" value={initial.phone} />
        <TextField
          name="email"
          label="Public email"
          value={initial.email}
          type="email"
        />
        <TextField
          name="timezone"
          label="Lab timezone (IANA name)"
          value={initial.timezone}
          required
        />
        <label className="field">
          Logo
          <select aria-label="Logo" name="logoId" defaultValue={initial.logoId}>
            <option value="">Default lab symbol</option>
            {media.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        {(
          [
            "researchLabel",
            "achievementsLabel",
            "membersLabel",
            "recruitmentLabel",
            "aboutLabel",
          ] as const
        ).map((name) => (
          <TextField
            key={name}
            name={name}
            label={`Navigation: ${name.replace("Label", "")}`}
            value={initial[name]}
            required
          />
        ))}
      </div>
      <fieldset>
        <legend>Social links</legend>
        {links.map((link, index) => (
          <div key={index} className="repeat-row">
            <label className="field">
              Label
              <input
                value={link.label}
                required
                onChange={(e) =>
                  setLinks(
                    links.map((l, i) =>
                      i === index ? { ...l, label: e.target.value } : l,
                    ),
                  )
                }
              />
            </label>
            <label className="field">
              URL
              <input
                type="url"
                required
                value={link.url}
                onChange={(e) =>
                  setLinks(
                    links.map((l, i) =>
                      i === index ? { ...l, url: e.target.value } : l,
                    ),
                  )
                }
              />
            </label>
            <button
              className="button secondary"
              type="button"
              onClick={() => setLinks(links.filter((_, i) => i !== index))}
            >
              Remove link
            </button>
          </div>
        ))}
        <button
          type="button"
          className="button secondary"
          disabled={links.length >= 12}
          onClick={() => setLinks([...links, { label: "", url: "" }])}
        >
          Add social link +
        </button>
      </fieldset>
      <p className="muted">
        Settings are published immediately. Draft workflows apply to page
        content separately.
      </p>
      {state.error && (
        <p role="alert" className="form-error">
          {state.error}
        </p>
      )}
      <button disabled={pending} className="button primary">
        Save and publish settings
      </button>
    </form>
  );
}
export function CategoryEditor({
  value,
}: {
  value: {
    id: string;
    key: string;
    label: string;
    sortOrder: number;
    publishedCount?: number;
  };
}) {
  const [state, action, pending] = useActionState(saveCategoryAction, {
    error: "",
  });
  const [label, setLabel] = useState(value.label);
  const [key, setKey] = useState(value.key);
  const [keyEdited, setKeyEdited] = useState(Boolean(value.key));
  useActionToast(state);
  return (
    <form action={action} className="panel form-stack category-editor">
      <input name="id" value={value.id} type="hidden" />
      <div className="category-editor-heading">
        <div>
          <span className="eyebrow">
            {value.id ? "Membership category" : "New category"}
          </span>
          <h3>{label || "Set a category label"}</h3>
        </div>
        {value.id && (
          <span className="category-usage-count">
            {value.publishedCount || 0} published{" "}
            {value.publishedCount === 1 ? "profile" : "profiles"}
          </span>
        )}
      </div>
      <div className="form-grid">
        <label className="field">
          Category label
          <input
            name="label"
            value={label}
            placeholder="e.g. Faculty member"
            required
            minLength={2}
            maxLength={100}
            onChange={(event) => {
              setLabel(event.currentTarget.value);
              if (!keyEdited) {
                setKey(
                  event.currentTarget.value
                    .normalize("NFKD")
                    .replace(/[\u0300-\u036f]/g, "")
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-|-$/g, ""),
                );
              }
            }}
          />
        </label>
        <label className="field">
          Stable key
          <input
            name="key"
            value={key}
            onChange={(event) => {
              setKeyEdited(true);
              setKey(
                event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
              );
            }}
            placeholder="faculty-member"
            readOnly={Boolean(value.id)}
            minLength={2}
            maxLength={100}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            required
          />
          <span className="muted">
            {value.id
              ? "Fixed so existing category references remain stable."
              : "Lowercase words separated by hyphens."}
          </span>
        </label>
        <label className="field">
          Display order
          <input
            name="sortOrder"
            type="number"
            min="0"
            max="10000"
            defaultValue={value.sortOrder}
            required
          />
          <span className="muted">
            Smaller numbers appear first in the directory.
          </span>
        </label>
      </div>
      {state.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}
      <button
        disabled={pending}
        className="button primary category-save-button"
      >
        {pending ? "Saving…" : value.id ? "Save changes" : "Create category"}
      </button>
    </form>
  );
}

export function CategoryDelete({ id, label }: { id: string; label: string }) {
  const [state, action, pending] = useActionState(deleteCategoryAction, {
    error: "",
  });
  useActionToast(state);
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (
          !window.confirm(
            `Delete “${label}”? Categories used by profiles cannot be deleted.`,
          )
        ) {
          event.preventDefault();
        }
      }}
    >
      <input name="id" type="hidden" value={id} />
      <button className="button danger" disabled={pending}>
        {pending ? "Deleting…" : "Delete"}
      </button>
    </form>
  );
}
