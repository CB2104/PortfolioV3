"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n";
import { BrandIcon } from "../../components/ui/BrandIcon";
import { useMotionPreference } from "../../components/ui/MotionPreferenceProvider";
import { contactChannels, contactCopy } from "./contact-copy";
import styles from "./ContactSection.module.css";

export function DirectCorrespondence({ locale }: { locale: Locale }) {
  const text = contactCopy[locale];
  const { reducedMotion } = useMotionPreference();
  const [status, setStatus] = useState<"copied" | "error" | null>(null);
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(resetTimer.current);
    };
  }, []);

  async function copyEmail() {
    if (inFlight.current) return;
    inFlight.current = true;
    clearTimeout(resetTimer.current);
    setPending(true);
    setStatus(null);
    try {
      await navigator.clipboard.writeText(contactChannels.email);
      if (!mounted.current) return;
      setStatus("copied");
      resetTimer.current = setTimeout(() => setStatus(null), 3000);
    } catch {
      if (mounted.current) setStatus("error");
    } finally {
      inFlight.current = false;
      if (mounted.current) setPending(false);
    }
  }

  return (
    <div className={styles.correspondence} data-reduced-motion={reducedMotion}>
      <p className={styles.eyebrow}>{text.correspondence}</p>
      <div className={styles.emailRow}>
        <a className={styles.address} href={`mailto:${contactChannels.email}`}>
          {contactChannels.email}<span className={styles.arrow} aria-hidden="true">↗</span>
        </a>
        <button type="button" className={styles.copyButton} onClick={copyEmail} disabled={pending}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" focusable="false">
            {status === "copied" ? <path d="m5 12 4 4L19 6" /> : <><rect x="8" y="8" width="12" height="12" rx="0" /><path d="M16 5V4H4v12h1" /></>}
          </svg>
          <span className={styles.copyLabel}>{text.copy}</span>
        </button>
      </div>
      <p className={styles.copyStatus} role="status">
        {status === "copied" ? text.copied : status === "error" ? text.copyError : ""}
      </p>
      <ul className={styles.socialLinks}>
        {contactChannels.links.map(({ brand, label, href }) => (
          <li key={brand}>
            <a href={href} aria-label={label} title={label}>
              <BrandIcon name={brand} />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
