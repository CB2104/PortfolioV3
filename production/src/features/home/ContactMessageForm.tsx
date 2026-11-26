"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import type { Locale } from "../../i18n/locales";
import { useMotionPreference } from "../../components/ui/MotionPreferenceProvider";
import { contactCopy, contactIntents, type ContactIntent } from "./contact-copy";
import styles from "./ContactSection.module.css";

/** UI-only preview. No action, fetch, persistence, or simulated delivery. */
export function ContactMessageForm({ locale }: { locale: Locale }) {
  const text = contactCopy[locale];
  const { reducedMotion } = useMotionPreference();
  const [intent, setIntent] = useState<ContactIntent>("role");
  const [validated, setValidated] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const uid = useId();

  function validatePreview() {
    setValidated(formRef.current?.reportValidity() === true);
  }

  function preventSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    validatePreview();
  }

  return (
    <div className={styles.messagePanel} data-reduced-motion={reducedMotion}>
      <h3 id={`${uid}-title`} className={styles.panelTitle}>{text.messageTitle}</h3>
      <form ref={formRef} className={styles.form} aria-labelledby={`${uid}-title`} aria-describedby={`${uid}-notice`} onSubmit={preventSubmit} onInput={() => setValidated(false)}>
        <fieldset className={styles.intentGroup}>
          <legend>{text.intentLegend}</legend>
          <div className={styles.intentOptions}>
            {contactIntents.map((value) => (
              <label className={styles.intentOption} key={value}>
                <input type="radio" name={`${uid}-intent`} value={value} checked={intent === value} onChange={() => { setIntent(value); setValidated(false); }} />
                <span>{text.intents[value].label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className={styles.fieldsRow}>
          <label className={styles.field}>
            <span>{text.name}</span>
            <input type="text" autoComplete="name" required maxLength={120} />
          </label>
          <label className={styles.field}>
            <span>{text.email}</span>
            <input type="email" autoComplete="email" required maxLength={254} />
          </label>
        </div>
        <label className={styles.field}>
          <span>{text.message}</span>
          <textarea required maxLength={3000} rows={5} placeholder={text.intents[intent].placeholder} />
        </label>
        <p className={styles.previewNotice} id={`${uid}-notice`}>{text.previewNotice}</p>
        {/* Intentionally not a submit button; personal fields are unnamed until delivery is implemented. */}
        <button type="button" className={styles.previewButton} onClick={validatePreview}>
          {text.previewAction}<span className={styles.arrow} aria-hidden="true">↗</span>
        </button>
        <p className={styles.formStatus} role="status">{validated ? text.previewResult : ""}</p>
      </form>
    </div>
  );
}
