"use client";

import { useActionState, useEffect, useState } from "react";
import { submitApplication } from "@/server/actions/applications";

export function ApplicationForm({
  positionId,
  departments = [],
}: {
  positionId: string;
  departments?: { id: string; label: string }[];
}) {
  const [state, action, pending] = useActionState(submitApplication, {
    error: "",
  });
  const [clientError, setClientError] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  useEffect(
    () => () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    },
    [photoPreview],
  );
  if (state.success) {
    return (
      <div className="application-success" role="status">
        <strong>Application received</strong>
        <p>{state.success}</p>
      </div>
    );
  }
  return (
    <form
      action={action}
      className="application-form panel"
      onSubmit={(event) => {
        const form = event.currentTarget;
        const resume = form.elements.namedItem("resume");
        const photo = form.elements.namedItem("profilePhoto");
        const resumeFile =
          resume instanceof HTMLInputElement ? resume.files?.[0] : undefined;
        const photoFile =
          photo instanceof HTMLInputElement ? photo.files?.[0] : undefined;
        const error =
          !photoFile || photoFile.size === 0
            ? "Please attach a profile image."
            : !resumeFile || resumeFile.size === 0
              ? "Please attach your CV or resume."
              : resumeFile.size > 1024 * 1024
                ? "Your CV or resume must be 1 MB or smaller."
                : photoFile && photoFile.size > 300 * 1024
                  ? "Your profile image must be 300 KB or smaller."
                  : photoFile &&
                      !["image/jpeg", "image/png", "image/webp"].includes(
                        photoFile.type,
                      )
                    ? "Upload a JPEG, PNG, or WebP profile image."
                    : "";
        setClientError(error);
        if (error) event.preventDefault();
      }}
    >
      <input type="hidden" name="positionId" value={positionId} />
      <label className="application-honeypot" aria-hidden="true">
        Leave this field empty
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <h2>Apply for this position</h2>
      <p>Complete the form below. Fields marked * are required.</p>
      <div className="form-grid">
        <h3 className="application-section-heading">Personal details</h3>
        <label className="field">
          Full name *
          <input
            name="applicantName"
            autoComplete="name"
            required
            minLength={2}
            maxLength={120}
          />
        </label>
        <label className="field">
          Email address *
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </label>
        <label className="field">
          Phone number (optional)
          <input name="phone" type="tel" autoComplete="tel" maxLength={40} />
        </label>
        <label className="field">
          Current location *
          <input
            name="location"
            autoComplete="address-level2"
            required
            maxLength={120}
          />
        </label>
        <label className="field full-width">
          Short profile (optional)
          <textarea
            name="profileSummary"
            maxLength={1200}
            rows={3}
            placeholder="A short introduction that could be adapted into your People profile"
          />
        </label>
        <label className="field full-width">
          Education and qualification *
          <textarea
            name="education"
            required
            minLength={2}
            maxLength={400}
            rows={3}
            placeholder="Degree, institution, graduation year"
          />
        </label>
        <h3 className="application-section-heading">Research and experience</h3>
        <label className="field">
          ORCID iD (optional)
          <input
            name="orcid"
            placeholder="0000-0002-1825-0097"
            inputMode="numeric"
            pattern="[0-9]{4}-[0-9]{4}-[0-9]{4}-[0-9]{3}[0-9Xx]"
          />
        </label>
        <label className="field">
          Availability / earliest start (optional)
          <input
            name="availability"
            maxLength={300}
            placeholder="e.g. Available from September"
          />
        </label>
        <label className="field full-width">
          Research interests (optional)
          <textarea
            name="researchInterests"
            maxLength={1500}
            rows={3}
            placeholder="Topics or areas you would like to work on"
          />
        </label>
        {departments.length > 0 && (
          <fieldset className="field full-width application-departments">
            <legend>Research interests</legend>
            <p className="application-departments-hint">
              Select any CIKI research areas you would like to contribute to.
              You may choose more than one.
            </p>
            <div className="application-department-options">
              {departments.map((department) => (
                <label
                  className="application-department-option"
                  key={department.id}
                >
                  <input
                    type="checkbox"
                    name="departmentIds"
                    value={department.id}
                  />
                  <span>{department.label}</span>
                  <span
                    className="application-department-check"
                    aria-hidden="true"
                  >
                    ✓
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <label className="field full-width">
          Relevant experience and skills *
          <textarea
            name="experience"
            required
            minLength={10}
            maxLength={5000}
            rows={5}
            placeholder="Describe relevant work, research, projects, tools, and skills"
          />
        </label>
        <label className="field">
          LinkedIn profile (optional)
          <input
            name="linkedinUrl"
            type="url"
            placeholder="https://www.linkedin.com/in/…"
          />
        </label>
        <label className="field">
          Portfolio / website (optional)
          <input name="portfolioUrl" type="url" placeholder="https://…" />
        </label>
        <label className="field full-width">
          Compensation expectation (optional)
          <input
            name="compensationExpectation"
            maxLength={300}
            placeholder="Optional; include currency if applicable"
          />
        </label>
        <label className="field full-width">
          Cover letter *
          <textarea
            name="coverLetter"
            required
            minLength={20}
            maxLength={8000}
            rows={7}
            placeholder="Tell us why this position interests you and what you would bring to the team."
          />
        </label>
        <h3 className="application-section-heading">Attachments</h3>
        <label className="field">
          Profile image (JPEG, PNG, or WebP · max 300 KB) *
          <input
            name="profilePhoto"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            onChange={(event) => {
              const selected = event.currentTarget.files?.[0];
              setPhotoPreview((current) => {
                if (current) URL.revokeObjectURL(current);
                return selected &&
                  selected.size <= 300 * 1024 &&
                  selected.type.startsWith("image/")
                  ? URL.createObjectURL(selected)
                  : "";
              });
              setClientError(
                selected && selected.size > 300 * 1024
                  ? "Your profile image must be 300 KB or smaller."
                  : "",
              );
            }}
          />
          <span className="application-upload-hint">
            Add a clear image for your candidate profile. Max 300 KB.
          </span>
          {photoPreview && (
            <img
              className="application-photo-preview"
              src={photoPreview}
              alt="Selected profile preview"
            />
          )}
        </label>
        <label className="field full-width">
          CV or resume (PDF or DOCX, up to 1 MB) *
          <input
            name="resume"
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            required
          />
        </label>
        <label className="checkbox-field full-width">
          <input name="consent" type="checkbox" required />I consent to CIKI
          using this information to review my application. *
        </label>
      </div>
      {(clientError || state.error) && (
        <p className="form-error" role="alert">
          {clientError || state.error}
        </p>
      )}
      <button className="button primary" disabled={pending}>
        {pending ? "Submitting application…" : "Submit application"}
      </button>
      <p className="muted">
        Your application, image, and CV are visible only to authorized
        recruitment staff. Membership category and profile photo are added by
        staff if a People profile is created.
      </p>
    </form>
  );
}
