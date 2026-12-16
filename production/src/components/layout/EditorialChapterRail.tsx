"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { useMotionPreference } from "../ui/MotionPreferenceProvider";
import { selectEditorialChapter } from "./editorial-chapter";
import styles from "./Header.module.css";
import { createEditorialScrollRail, SCROLL_RAIL_STEPS, readEditorialScroll } from "./editorial-scroll-rail";
import type { Locale } from "@/i18n";

type Chapter = { id: string; label: string };

export function EditorialChapterRail({
  chapters,
  locale,
}: {
  chapters: readonly Chapter[];
  locale: Locale;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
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
    const track = trackRef.current;
    const input = inputRef.current;
    if (!root || !track || !input) return;
    const labels = Array.from(root.querySelectorAll<HTMLElement>("[data-chapter-index]"));
    const showChapter = (index: number) => {
      labels.forEach((label, i) => label.toggleAttribute("data-chapter-visible", i === index));
    };
    showChapter(activeIndexRef.current);

    let frame = 0;
    let previousFooterOverlap = -1;
    const scrollRail = createEditorialScrollRail({
      track, input, markers: Array.from(track.querySelectorAll<HTMLElement>("[data-chapter-marker]")),
      sections, footer, reducedMotion, schedule: () => schedule(),
    });
    const measure = () => {
      frame = 0;
      const { position, range, viewport: viewportHeight, footerTop } = readEditorialScroll(footer);
      const headerBottom = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
      const readingLine = headerBottom + Math.min(160, Math.max(0, viewportHeight - headerBottom) * 0.25);
      const bounds = sections.map((section) => section?.getBoundingClientRect());
      const footerOverlap = compactLayout.matches || footerTop === undefined
        ? 0
        : Math.max(0, viewportHeight - Math.max(headerBottom, footerTop));
      const last = bounds[bounds.length - 1];
      const lastChapterAtBottom = Boolean(last && range > 2 && position >= range - 2);
      // The rail's interactive geometry is constant before the footer. Once
      // the footer enters, only the original decorative rail retracts.
      if (footerOverlap !== previousFooterOverlap) {
        header?.style.setProperty("--rail-footer-overlap", `${footerOverlap}px`);
        previousFooterOverlap = footerOverlap;
      }
      const next = selectEditorialChapter(
        bounds.map((bound) => bound?.top ?? Number.POSITIVE_INFINITY),
        readingLine,
        activeIndexRef.current,
        lastChapterAtBottom,
      );
      scrollRail.sync(position, range, headerBottom, bounds.map((bound) => bound?.top), next, footerOverlap);
      if (next !== activeIndexRef.current) {
        activeIndexRef.current = next;
        showChapter(next);
      }
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("pageshow", schedule);
    document.addEventListener("toggle", schedule, true);
    const resizeObserver = typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(schedule);
    resizeObserver?.observe(document.body);
    const main = header?.parentElement?.querySelector<HTMLElement>(":scope > main");
    if (main) resizeObserver?.observe(main);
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
      document.removeEventListener("toggle", schedule, true);
      scrollRail.dispose();
      header?.style.removeProperty("--rail-footer-overlap");
    };
  }, [chapters, reducedMotion]);

  if (chapters.length === 0) return null;
  const labels = chapters.map(({ label }, index) => `${String(index + 1).padStart(2, "0")} / ${label}`);
  const maxLength = Math.max(...labels.map((label) => Array.from(label).length));
  const railStyle = { "--chapter-label-chars": maxLength } as CSSProperties;

  return (
    <div ref={railRef} className={styles.chapterRail} style={railStyle}>
      <div className={styles.chapterLabelSlot} aria-hidden="true">
        <div ref={revealRef} className={styles.chapterLabelReveal}>
          {chapters.map(({ id }, index) => (
            <span key={id} className={styles.chapterLabel} data-chapter-index={index}
              data-chapter-visible={index === 0 ? "" : undefined}>
              {labels[index]}
            </span>
          ))}
        </div>
      </div>
      <span className={styles.chapterRule} aria-hidden="true" />
      <div ref={trackRef} className={styles.scrollRail} data-editorial-scroll-rail="" data-reduced-motion={reducedMotion}>
        <div className={styles.scrollRailVisual} aria-hidden="true">
          <span className={styles.scrollRailLine} />
          <span className={styles.scrollRailProgress} />
          {chapters.map(({ id }) => <span key={id} data-chapter-marker="" className={styles.scrollRailMarker} />)}
          <span className={styles.scrollRailPulse} />
        </div>
        <span className={styles.scrollRailValue} data-scroll-rail-value="" aria-hidden="true">0%</span>
        <input ref={inputRef} className={styles.scrollRailInput} type="range" min={0} max={SCROLL_RAIL_STEPS} step={1}
          defaultValue={0} disabled aria-orientation="vertical"
          aria-label={locale === "es" ? "Desplazamiento del contenido" : "Content scroll"} />
      </div>
    </div>
  );
}
