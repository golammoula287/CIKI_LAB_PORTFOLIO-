"use client";

import { useActionState } from "react";
import { submitContact } from "@/server/actions/contact";

export function ContactForm() {
  const [state, action, pending] = useActionState(
    submitContact,
    {},
    "/contact",
  );

  return (
    <section
      className="contact-form-section content-block"
      aria-labelledby="contact-form-title"
    >
      <h2 id="contact-form-title">Send us a message</h2>
      <div aria-live="polite">
        {state.sent && (
          <p className="form-success">
            Thanks for getting in touch. We received your message.
          </p>
        )}
      </div>
      {!state.sent && (
        <form action={action} className="form-stack" data-skip-page-loader>
          <div hidden>
            <label>
              Leave this field empty
              <input name="website" autoComplete="off" tabIndex={-1} />
            </label>
          </div>
          <div className="form-grid">
            <label className="field">
              Name
              <input
                name="name"
                autoComplete="name"
                required
                maxLength={120}
                defaultValue={state.fields?.name}
              />
            </label>
            <label className="field">
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                defaultValue={state.fields?.email}
              />
            </label>
            <label className="field full-width">
              Subject
              <input
                name="subject"
                required
                maxLength={150}
                defaultValue={state.fields?.subject}
              />
            </label>
            <div className="field full-width">
              <label htmlFor="contact-message">Message</label>
              <textarea
                id="contact-message"
                name="message"
                rows={6}
                required
                maxLength={5000}
                defaultValue={state.fields?.message}
              />
            </div>
          </div>
          {state.error && (
            <p className="form-error" role="alert">
              {state.error}
            </p>
          )}
          <div>
            <button className="button primary" type="submit" disabled={pending}>
              {pending ? "Sending…" : "Send message"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
