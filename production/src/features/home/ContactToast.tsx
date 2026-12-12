"use client";

import { CircleAlert, CircleCheck, X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import styles from "./ContactSection.module.css";

export type ContactNotice = { kind: "success" | "error"; message: string };

type ToastProps = {
  notice: ContactNotice | null;
  dismissLabel: string;
  reducedMotion: boolean;
  onDismiss: (restoreFocus?: boolean) => void;
};

const successDurationMs = 6_000;
const subscribe = () => () => {};
const getOutlet = () => document.getElementById("contact-notifications");

export function ContactToast({ notice, ...props }: ToastProps) {
  const outlet = useSyncExternalStore(subscribe, getOutlet, () => null);
  if (!outlet) return null;

  return createPortal(
    <div className={styles.toastViewport}>
      <div className={styles.toastAnnouncements}>
        <p role="status" aria-atomic="true">{notice?.kind === "success" ? notice.message : ""}</p>
        <p role="alert" aria-atomic="true">{notice?.kind === "error" ? notice.message : ""}</p>
      </div>
      {notice && <ToastCard notice={notice} {...props} />}
    </div>,
    outlet,
  );
}

function ToastCard({ notice, dismissLabel, reducedMotion, onDismiss }: Omit<ToastProps, "notice"> & { notice: ContactNotice }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const remaining = useRef(successDurationMs);
  const success = notice.kind === "success";
  const Icon = success ? CircleCheck : CircleAlert;

  useEffect(() => {
    if (!success || hovered || focused) return;
    const start = performance.now();
    const timer = window.setTimeout(onDismiss, remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (performance.now() - start));
    };
  }, [success, hovered, focused, onDismiss]);

  return (
    <div
      className={styles.toast}
      data-contact-toast={notice.kind}
      data-reduced-motion={reducedMotion}
      onPointerEnter={(event) => { if (event.pointerType !== "touch") setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onDismiss(true);
        }
      }}
    >
      <Icon size={20} aria-hidden="true" />
      <p aria-hidden="true">{notice.message}</p>
      <button
        type="button"
        aria-label={dismissLabel}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onPointerDown={(event) => { if (event.pointerType === "mouse") event.preventDefault(); }}
        onClick={(event) => onDismiss(event.detail === 0 && document.activeElement === event.currentTarget)}
      >
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
