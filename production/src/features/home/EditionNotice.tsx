"use client";

import { useSyncExternalStore } from "react";
import type { Locale } from "@/i18n";
import { formatEditionDay, getEditionDay, getEditionNote } from "./edition-copy";
import styles from "./EditionNotice.module.css";

function subscribeToEdition(notify: () => void) {
  const interval = window.setInterval(notify, 60_000);
  window.addEventListener("focus", notify);
  document.addEventListener("visibilitychange", notify);
  return () => {
    window.clearInterval(interval);
    window.removeEventListener("focus", notify);
    document.removeEventListener("visibilitychange", notify);
  };
}

// Build-time HTML stays stable and never contains a stale build date.
function getServerEditionDay() { return ""; }

export function EditionNotice({ locale, label, className }: {
  locale: Locale;
  label: string;
  className: string;
}) {
  const day = useSyncExternalStore(subscribeToEdition, getEditionDay, getServerEditionDay);
  const message = `${label} — ${getEditionNote(day, locale)}`;

  return (
    <p className={`${className} ${styles.edition}`}>
      <span className={styles.message} title={message}>{message}</span>
      {day ? (
        <time className={styles.date} dateTime={day}>{formatEditionDay(day, locale)}</time>
      ) : (
        <span className={styles.date} aria-hidden="true" />
      )}
    </p>
  );
}
