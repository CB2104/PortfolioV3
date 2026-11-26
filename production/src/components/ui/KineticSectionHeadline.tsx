"use client";

import { useEffect, useRef } from "react";
import { useSiteEntrance } from "../layout/preloader/SiteEntranceProvider";
import { useMotionPreference } from "./MotionPreferenceProvider";
import { createKineticReveal, EDITORIAL_REVEAL_TIMING } from "./kinetic-reveal";
import kineticStyles from "./KineticReveal.module.css";
import styles from "./KineticSectionHeadline.module.css";

type KineticSectionHeadlineProps = {
  id?: string;
  as?: "h2" | "h3";
  projectTitle?: boolean;
  text: string;
  className?: string;
};

/** A semantic heading with a one-shot, presentation-only viewport reveal. */
export function KineticSectionHeadline({ id, text, className, as: Tag = "h2", projectTitle = false }: KineticSectionHeadlineProps) {
  const rootRef = useRef<HTMLHeadingElement>(null);
  const revealedRef = useRef(false);
  const { reducedMotion } = useMotionPreference();
  const { isEntranceComplete } = useSiteEntrance();

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !isEntranceComplete || revealedRef.current) return;
    if (typeof IntersectionObserver === "undefined") return;

    let disposed = false;
    let reveal: ReturnType<typeof createKineticReveal> | undefined;
    const observer = new IntersectionObserver((entries) => {
      if (disposed || revealedRef.current || !entries.some((entry) => entry.isIntersecting)) return;
      // Mark first, even if motion is disabled or the core falls back to plain text.
      // Turning motion back on must not replay a section already visited.
      revealedRef.current = true;
      observer.disconnect();
      if (reducedMotion || document.hidden) return;
      reveal = createKineticReveal(root, false, { timing: EDITORIAL_REVEAL_TIMING });
      reveal.onFrame({ from: 1, to: 1, progress: 1 });
    }, { threshold: 0 });

    observer.observe(root);
    return () => {
      disposed = true;
      observer.disconnect();
      reveal?.dispose();
    };
  }, [isEntranceComplete, reducedMotion]);

  return (
    <Tag ref={rootRef} data-project-title={projectTitle ? "" : undefined} id={id} className={[className, kineticStyles.root, styles.heading].filter(Boolean).join(" ")}>
      <span className={styles.ink} data-kinetic-item="1">{text}</span>
      <span className={kineticStyles.caret} data-kinetic-caret="" aria-hidden="true" hidden />
    </Tag>
  );
}
