"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "./AboutSection.module.css";

// Match the document itself, rather than guessing the language of a fallback CV.
const previews = {
  "/cv/CV-CesarBastidas-EN.pdf": { src: "/cv/resume-preview-en.webp", language: "EN" },
  "/cv/CV-CesarBastidas-ES.pdf": { src: "/cv/resume-preview-es.webp", language: "ES" },
} as const;

function getPreview(href: string) {
  if (href === "/cv/CV-CesarBastidas-EN.pdf" || href === "/cv/CV-CesarBastidas-ES.pdf") {
    return previews[href];
  }
  return undefined;
}

export function AboutResumeLink({ href, label, newTab }: {
  href: string;
  label: string;
  newTab: string;
}) {
  const linkRef = useRef<HTMLAnchorElement>(null);
  const [dismissed, setDismissed] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const preview = getPreview(href);

  useEffect(() => {
    if (!preview || previewFailed) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && linkRef.current?.matches(":hover, :focus-visible")) {
        setDismissed(true);
      }
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [preview, previewFailed]);

  return (
    <a
      ref={linkRef}
      className={styles.resumePrimary}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-preview-dismissed={dismissed}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setDismissed(false);
      }}
      onFocus={() => setDismissed(false)}
    >
      <span>{label}</span>
      <svg className={styles.resumeIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true" focusable="false">
        <path d="M5 19 19 5M5 5h14v14" />
      </svg>
      <span className={styles.srOnly}> ({newTab})</span>
      {preview && !previewFailed && (
        <span className={styles.resumePreview} aria-hidden="true">
          <span className={styles.resumePreviewCard}>
            <span className={styles.resumePreviewMeta}>{preview.language} / PDF</span>
            <Image
              src={preview.src}
              alt=""
              width={420}
              height={594}
              loading="lazy"
              unoptimized
              className={styles.resumePreviewImage}
              onError={() => setPreviewFailed(true)}
            />
          </span>
        </span>
      )}
    </a>
  );
}
