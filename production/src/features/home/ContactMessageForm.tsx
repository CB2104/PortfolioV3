"use client";

import { useCallback, useId, useRef, useState, type FormEvent } from "react";
import type { Locale } from "@/i18n";
import { useMotionPreference } from "../../components/ui/MotionPreferenceProvider";
import { contactCopy } from "./contact-copy";
import { contactFieldLimits, contactIntents, type ContactIntent } from "./contact-fields";
import { ContactToast, type ContactNotice } from "./ContactToast";
import styles from "./ContactSection.module.css";

type SubmissionStatus = "idle" | "sending" | "sent" | "invalid" | "rateLimited" | "unavailable" | "failed";

async function readSubmissionStatus(response: Response): Promise<Exclude<SubmissionStatus, "idle" | "sending">> {
  switch (response.status) {
    case 200: {
      const result: unknown = await response.json();
      return result && typeof result === "object" && "ok" in result && result.ok === true
        ? "sent"
        : "failed";
    }
    case 400:
      return "invalid";
    case 429:
      return "rateLimited";
    case 503:
      return "unavailable";
    default:
      return "failed";
  }
}

export function ContactMessageForm({ locale }: { locale: Locale }) {
  const text = contactCopy[locale];
  const { reducedMotion } = useMotionPreference();
  const [intent, setIntent] = useState<ContactIntent>("role");
  const [status, setStatus] = useState<SubmissionStatus>("idle");
  const [notice, setNotice] = useState<ContactNotice | null>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const inFlight = useRef(false);
  const uid = useId();
  const sending = status === "sending";
  const canRetry = status !== "idle" && !sending && status !== "sent";
  const dismissNotice = useCallback((restoreFocus = false) => {
    setNotice(null);
    if (restoreFocus) submitRef.current?.focus({ preventScroll: true });
  }, []);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    const companyWebsite = fields.get("companyWebsite");
    inFlight.current = true;
    setNotice(null);
    setStatus("sending");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          intent,
          name: fields.get("name"),
          email: fields.get("email"),
          message: fields.get("message"),
          ...(companyWebsite ? { companyWebsite } : {}),
        }),
        signal: AbortSignal.timeout(12_000),
      });

      const nextStatus = await readSubmissionStatus(response);
      if (nextStatus === "sent") {
        form.reset();
        setIntent("role");
      }
      setStatus(nextStatus);
      setNotice({ kind: nextStatus === "sent" ? "success" : "error", message: text[nextStatus] });
    } catch {
      setStatus("failed");
      setNotice({ kind: "error", message: text.failed });
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <div data-reduced-motion={reducedMotion}>
      <h3 id={`${uid}-title`} className={styles.panelTitle}>{text.messageTitle}</h3>
      <form
        action="/api/contact"
        method="post"
        className={styles.form}
        aria-labelledby={`${uid}-title`}
        aria-busy={sending}
        onSubmit={sendMessage}
        onInput={() => setStatus((current) => current === "sending" ? current : "idle")}
        onKeyDown={(event) => { if (event.key === "Escape" && notice) dismissNotice(); }}
      >
        <fieldset className={styles.intentGroup} disabled={sending}>
          <legend>{text.intentLegend}</legend>
          <div className={styles.intentOptions}>
            {contactIntents.map((value) => (
              <label className={styles.intentOption} key={value}>
                <input type="radio" name="intent" value={value} checked={intent === value} onChange={() => setIntent(value)} />
                <span>{text.intents[value].label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className={styles.fieldsRow}>
          <label className={styles.field}>
            <span>{text.name}</span>
            <input name="name" type="text" autoComplete="name" required maxLength={contactFieldLimits.name} readOnly={sending} />
          </label>
          <label className={styles.field}>
            <span>{text.email}</span>
            <input name="email" type="email" autoComplete="email" required maxLength={contactFieldLimits.email} readOnly={sending} />
          </label>
        </div>
        <label className={styles.field}>
          <span>{text.message}</span>
          <textarea name="message" required maxLength={contactFieldLimits.message} rows={5} placeholder={text.intents[intent].placeholder} readOnly={sending} />
        </label>
        <div hidden>
          <label>
            {text.website}
            <input type="text" name="companyWebsite" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <button ref={submitRef} type="submit" className={styles.sendButton} aria-disabled={sending}>
          {sending ? text.sending : canRetry ? text.retryAction : text.sendAction}
          <span className={styles.arrow} aria-hidden="true">↗</span>
        </button>
      </form>
      <ContactToast notice={notice} dismissLabel={text.dismissNotice} reducedMotion={reducedMotion} onDismiss={dismissNotice} />
    </div>
  );
}
