"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMotionPreference } from "../../components/ui/MotionPreferenceProvider";
import { useSiteEntrance } from "../../components/layout/preloader/SiteEntranceProvider";
import { getContactCurtainFrame, getContactCurtainGeometry } from "./contact-curtain-motion";
import styles from "./ContactSection.module.css";

/** Decorative, reversible entrance; never owns scroll or pins a section. */
export function ContactCurtain() {
  const veilRef = useRef<HTMLSpanElement>(null);
  const { reducedMotion } = useMotionPreference();
  const { isEntranceComplete } = useSiteEntrance();

  useEffect(() => {
    const root = veilRef.current?.closest<HTMLElement>("#contact");
    if (!root || reducedMotion || !isEntranceComplete || !window.CSS?.supports("clip-path", "inset(0%)")) return;
    const about = root.parentElement?.querySelector<HTMLElement>("#about");
    if (!about) return;
    gsap.registerPlugin(ScrollTrigger);
    const header = root.closest("main")?.parentElement?.querySelector<HTMLElement>(":scope > header");
    const compact = window.matchMedia("(max-width: 700px), (max-height: 500px)");
    const controls = Array.from(root.querySelectorAll<HTMLElement>("form, a[href], button, input, select, textarea, [tabindex], [contenteditable='true']"));
    let geometry = { height: 0, distance: 1 };
    let disposed = false;
    let measureFrame = 0;
    let enteredRange = root.getBoundingClientRect().top < window.innerHeight;
    // Do not cover a restored viewport, direct hash entry or a focused control.
    let skipVisit = enteredRange || window.location.hash === "#contact" || root.contains(document.activeElement);

    const clear = () => {
      delete root.dataset.contactCurtainActive;
      root.style.removeProperty("--contact-curtain-height");
      root.style.removeProperty("--contact-curtain-inset");
      root.style.removeProperty("--contact-headline-inset");
    };
    const measure = () => {
      const bounds = root.getBoundingClientRect();
      const sticky = header && getComputedStyle(header).position === "sticky" ? header.getBoundingClientRect().height : 0;
      const firstControl = controls.reduce((min, control) => {
        const rect = control.getBoundingClientRect();
        if (!rect.width || !rect.height) return min;
        return Math.min(min, rect.top - bounds.top);
      }, bounds.height);
      geometry = getContactCurtainGeometry(window.innerHeight, sticky, firstControl - 14, compact.matches);
      return geometry.distance;
    };
    const paint = (progress: number) => {
      if (disposed) return;
      if (progress <= 0) {
        if (enteredRange && !root.contains(document.activeElement)) skipVisit = false;
        enteredRange = false;
        clear();
        return;
      }
      enteredRange = true;
      if (progress >= 1 || skipVisit || geometry.height < 24 || document.hidden || (window.visualViewport?.scale ?? 1) > 1.01 || root.contains(document.activeElement)) {
        clear();
        return;
      }
      const frame = getContactCurtainFrame(progress);
      root.style.setProperty("--contact-curtain-height", `${geometry.height}px`);
      root.style.setProperty("--contact-curtain-inset", `${frame.curtainInset}%`);
      root.style.setProperty("--contact-headline-inset", `${frame.headlineInset}%`);
      root.dataset.contactCurtainActive = "true";
    };
    const bypass = () => {
      skipVisit = true;
      clear();
    };
    const onHash = () => {
      if (window.location.hash === "#contact") bypass();
    };
    const onVisibility = () => {
      if (document.hidden) {
        if (enteredRange) bypass();
        else clear();
      } else paint(trigger.progress);
    };
    const scheduleMeasure = () => {
      if (disposed || measureFrame) return;
      measureFrame = requestAnimationFrame(() => {
        measureFrame = 0;
        measure();
        paint(trigger.progress);
      });
    };

    measure();
    const trigger = ScrollTrigger.create({
      id: "contact-curtain",
      trigger: root,
      start: "top bottom",
      end: () => `+=${measure()}`,
      // Upstream pins (Hero / About) must be measured before this boundary.
      refreshPriority: -10,
      invalidateOnRefresh: true,
      onUpdate: (self) => paint(self.progress),
      onRefresh: (self) => paint(self.progress),
    });
    paint(trigger.progress);

    root.addEventListener("focusin", bypass);
    root.addEventListener("pointerdown", bypass, { passive: true, capture: true });
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onHash);
    document.addEventListener("visibilitychange", onVisibility);
    window.visualViewport?.addEventListener("resize", scheduleMeasure);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleMeasure) : undefined;
    observer?.observe(root);
    controls.forEach((control) => observer?.observe(control));
    if (header) observer?.observe(header);

    return () => {
      disposed = true;
      if (measureFrame) cancelAnimationFrame(measureFrame);
      observer?.disconnect();
      trigger.kill();
      root.removeEventListener("focusin", bypass);
      root.removeEventListener("pointerdown", bypass, true);
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("popstate", onHash);
      document.removeEventListener("visibilitychange", onVisibility);
      window.visualViewport?.removeEventListener("resize", scheduleMeasure);
      clear();
    };
  }, [isEntranceComplete, reducedMotion]);

  return <span ref={veilRef} className={styles.curtain} aria-hidden="true" />;
}
