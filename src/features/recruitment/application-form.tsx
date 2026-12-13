"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { submitApplication } from "@/server/actions/applications";

const draftLifetime = 24 * 60 * 60 * 1000;

function draftKey(positionId: string) {
  return `ciki-recruitment-application:${positionId}`;
}

function saveDraft(form: HTMLFormElement, positionId: string) {
  const values: Record<string, string[]> = {};
  const controls = form.querySelectorAll<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  >("input[name], textarea[name], select[name]");
  controls.forEach((control) => {
    const { name } = control;
    if (
      !name ||
      name === "website" ||
      (control instanceof HTMLInputElement &&
        ["file", "hidden"].includes(control.type))
    )
      return;
    const value =
      control instanceof HTMLInputElement &&
      ["checkbox", "radio"].includes(control.type)
        ? control.checked
          ? control.value
          : null
        : control.value;
    if (value === null) return;
    (values[name] ??= []).push(value);
  });
  try {
    localStorage.setItem(
      draftKey(positionId),
      JSON.stringify({ expiresAt: Date.now() + draftLifetime, values }),
    );
  } catch {
    // Storage can be unavailable in private browsing or when device storage is full.
  }
}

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
  const draftRestoredNoticeRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    draftRestoredNoticeRef.current?.setAttribute("hidden", "");
    try {
      const key = draftKey(positionId);
      const stored = localStorage.getItem(key);
      if (!stored) return;
      const draft = JSON.parse(stored) as {
        expiresAt?: number;
        values?: Record<string, string[]>;
      };
      if (!draft.expiresAt || draft.expiresAt <= Date.now() || !draft.values) {
        localStorage.removeItem(key);
        return;
      }
      const form = document.querySelector<HTMLFormElement>(
        ".application-form[data-position-id]",
      );
      if (!form) return;
      form
        .querySelectorAll<
          HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >("input[name], textarea[name], select[name]")
        .forEach((control) => {
          const values = draft.values?.[control.name];
          if (!values) return;
          if (
            control instanceof HTMLInputElement &&
            ["checkbox", "radio"].includes(control.type)
          ) {
            control.checked = values.includes(control.value);
          } else if (!(
            control instanceof HTMLInputElement &&
            ["file", "hidden"].includes(control.type)
          )) {
            control.value = values[0] ?? "";
          }
        });
      draftRestoredNoticeRef.current?.removeAttribute("hidden");
    } catch {
      // Ignore malformed or unavailable browser storage.
    }
  }, [positionId]);
  useEffect(() => {
    if (!state.error && !clientError) return;
    const form = document.querySelector<HTMLFormElement>(
      ".application-form[data-position-id]",
    );
    if (form) saveDraft(form, positionId);
  }, [clientError, positionId, state.error]);
  useEffect(() => {
    if (!state.success) return;
    try {
      localStorage.removeItem(draftKey(positionId));
    } catch {
      // Ignore unavailable browser storage.
    }
  }, [positionId, state.success]);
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
        {state.notice && <p>{state.notice}</p>}
      </div>
    );
  }
  return (
    <form
      action={action}
      className="application-form panel"
      data-position-id={positionId}
      onChangeCapture={(event) => saveDraft(event.currentTarget, positionId)}
      onInvalidCapture={(event) => saveDraft(event.currentTarget, positionId)}
      onSubmit={(event) => {
        const form = event.currentTarget;
        saveDraft(form, positionId);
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
      <p className="application-draft-notice">
        This browser keeps your text and selections for up to 24 hours to help
        recover from an error. Uploaded files must be selected again after a
        reload.
      </p>
      <p
        className="application-draft-notice"
        role="status"
        ref={draftRestoredNoticeRef}
        hidden
      >
        Your saved form details were restored. Please select your profile image
        and CV again.
      </p>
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
        <label className="field">
          Education *
          <textarea
            name="education"
            required
            minLength={2}
            maxLength={400}
            rows={4}
            placeholder="Schools, colleges, or universities attended"
          />
        </label>
        <label className="field">
          Qualification *
          <textarea
            name="qualification"
            required
            minLength={2}
            maxLength={1200}
            rows={4}
            placeholder="Degrees, certificates, subjects, institutions, and years"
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
          Skills *
          <textarea
            name="skills"
            required
            minLength={2}
            maxLength={3000}
            rows={4}
            placeholder="Research, technical, communication, and other relevant skills"
          />
        </label>
        <label className="field full-width">
          Relevant experience *
          <textarea
            name="experience"
            required
            minLength={10}
            maxLength={5000}
            rows={5}
            placeholder="Describe relevant roles, research, projects, and responsibilities"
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
            // Browser-only blob preview cannot be optimized by the image service.
            // eslint-disable-next-line @next/next/no-img-element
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
