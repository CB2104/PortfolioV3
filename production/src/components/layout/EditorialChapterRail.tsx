"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { useMotionPreference } from "../ui/MotionPreferenceProvider";
import { selectEditorialChapter } from "./editorial-chapter";
import styles from "./Header.module.css";
import kineticStyles from "../ui/KineticReveal.module.css";
import { createChapterKineticReveal } from "./chapter-kinetic-reveal";

type Chapter = { id: string; label: string };

export function EditorialChapterRail({
  chapters,
}: {
  chapters: readonly Chapter[];
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef<HTMLDivElement>(null);
  const activeIndexRef = useRef(0);
  const { reducedMotion } = useMotionPreference();

  useEffect(() => {
    const header = railRef.current?.closest("header");
    const footer = header?.parentElement?.querySelector<HTMLElement>(":scope > footer");
    const compactLayout = window.matchMedia("(max-width: 800px), (max-height: 500px)");
    const sections = chapters.map(({ id }) => document.getElementById(id));
    if (sections.every((section) => !section)) return;
    const root = revealRef.current;
    if (!root) return;
    const kinetic = createChapterKineticReveal(root, activeIndexRef.current, reducedMotion);

    let frame = 0;
    let previousFooterOverlap = -1;
    const measure = () => {
      frame = 0;
      const viewportHeight = window.innerHeight;
      const headerBottom = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
      const readingLine = headerBottom + Math.min(160, Math.max(0, viewportHeight - headerBottom) * 0.25);
      const bounds = sections.map((section) => section?.getBoundingClientRect());
      const footerTop = footer?.getBoundingClientRect().top ?? viewportHeight;
      // Keep the brand mark within the sticky navbar, but stop the rail below it
      // at the footer boundary. Compact layouts do not use the fixed rail.
      const footerOverlap = compactLayout.matches
        ? 0
        : Math.max(0, viewportHeight - Math.max(headerBottom, footerTop));
      const last = bounds[bounds.length - 1];
      const scrollHeight = document.documentElement.scrollHeight;
      const lastChapterAtBottom = Boolean(
        last && last.top < viewportHeight && last.bottom > headerBottom &&
        scrollHeight > viewportHeight + 2 &&
        window.scrollY + viewportHeight >= scrollHeight - 2,
      );
      const next = selectEditorialChapter(
        bounds.map((bound) => bound?.top ?? Number.POSITIVE_INFINITY),
        readingLine,
        activeIndexRef.current,
        lastChapterAtBottom,
      );
      if (footerOverlap !== previousFooterOverlap) {
        header?.style.setProperty("--rail-footer-overlap", `${footerOverlap}px`);
        previousFooterOverlap = footerOverlap;
      }
      if (next !== activeIndexRef.current) {
        activeIndexRef.current = next;
        kinetic.setChapter(next);
      }
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("pageshow", schedule);
    const resizeObserver = typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(schedule);
    if (header) resizeObserver?.observe(header);
    if (footer) resizeObserver?.observe(footer);
    for (const section of sections) {
      if (section) resizeObserver?.observe(section);
    }
    schedule();

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pageshow", schedule);
      resizeObserver?.disconnect();
      header?.style.removeProperty("--rail-footer-overlap");
      kinetic.dispose();
    };
  }, [chapters, reducedMotion]);

  if (chapters.length === 0) return null;
  const labels = chapters.map(({ label }, index) => `${String(index + 1).padStart(2, "0")} / ${label}`);
  const maxLength = Math.max(...labels.map((label) => Array.from(label).length));
  const railStyle = { "--chapter-label-chars": maxLength } as CSSProperties;

  return (
    <div ref={railRef} className={styles.chapterRail} style={railStyle} aria-hidden="true">
      <div className={styles.chapterLabelSlot}>
        <div ref={revealRef} className={`${styles.chapterLabelReveal} ${kineticStyles.root}`}>
          {chapters.map(({ id }, index) => (
            <span key={id} className={styles.chapterLabel} data-kinetic-item={index}
              data-chapter-visible={index === 0 ? "" : undefined}>
              {labels[index]}
            </span>
          ))}
          <span className={kineticStyles.caret} data-kinetic-caret hidden />
        </div>
      </div>
      <span className={styles.chapterRule} />
    </div>
  );
}
