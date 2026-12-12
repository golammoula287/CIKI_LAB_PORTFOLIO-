"use client";

import { useActionState } from "react";
import { useActionToast } from "@/components/admin-toaster";
import { updateApplicationStatus } from "@/server/actions/applications";

const labels = {
  NEW: "New",
  REVIEWING: "Reviewing",
  SHORTLISTED: "Shortlisted",
  INTERVIEW: "Interview",
  REJECTED: "Not selected",
  HIRED: "Hired",
};

export function ApplicationStatus({
  id,
  status,
}: {
  id: string;
  status: keyof typeof labels;
}) {
  const [state, action, pending] = useActionState(updateApplicationStatus, {
    error: "",
  });
  useActionToast(state);
  return (
    <form action={action} className="application-status-form" key={status}>
      <input type="hidden" name="id" value={id} />
      <label className="field">
        Application status
        <select name="status" defaultValue={status}>
          {Object.entries(labels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <button className="button primary" disabled={pending}>
        {pending ? "Saving…" : "Update status"}
      </button>
      {state.error && <span className="form-error">{state.error}</span>}
    </form>
  );
}
