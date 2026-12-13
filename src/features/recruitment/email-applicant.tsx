"use client";

import { useActionState } from "react";
import { useActionToast } from "@/components/admin-toaster";
import { sendApplicantEmail } from "@/server/actions/applications";

export function EmailApplicant({
  id,
  applicantName,
  applicantEmail,
  positionTitle,
}: {
  id: string;
  applicantName: string;
  applicantEmail: string;
  positionTitle: string;
}) {
  const [state, action, pending] = useActionState(sendApplicantEmail, {
    error: "",
  });
  useActionToast(state);
  return (
    <form action={action} className="form-stack">
      <input type="hidden" name="id" value={id} />
      <h2>Email applicant</h2>
      <p className="muted">To: {applicantEmail}</p>
      <label className="field">
        Subject
        <input
          name="subject"
          required
          maxLength={180}
          defaultValue={`Update about your application — ${positionTitle}`}
        />
      </label>
      <label className="field">
        Message
        <textarea
          name="message"
          required
          maxLength={10000}
          rows={7}
          defaultValue={`Dear ${applicantName},\n\n\nRegards,\nCIKI Recruitment Team`}
        />
      </label>
      <button className="button primary" disabled={pending}>
        {pending ? "Sending…" : "Send email"}
      </button>
    </form>
  );
}
