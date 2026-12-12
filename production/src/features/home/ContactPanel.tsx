"use client";

import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useSiteEntrance } from "../../components/layout/preloader/SiteEntranceProvider";
import { useMotionPreference } from "../../components/ui/MotionPreferenceProvider";
import styles from "./ContactSection.module.css";

gsap.registerPlugin(useGSAP);

export function ContactPanel({ children }: { children?: ReactNode }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const artworkRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const played = useRef(false);
  const { isEntranceComplete } = useSiteEntrance();
  const { reducedMotion } = useMotionPreference();
  const hasForm = Boolean(children);

  useGSAP(() => {
    const panel = panelRef.current;
    const artwork = artworkRef.current;
    const form = formRef.current;
    if (!panel || !artwork || !isEntranceComplete || reducedMotion || played.current ||
      !("IntersectionObserver" in window)) return;
    if (window.location.hash === "#contact" || panel.contains(document.activeElement) ||
      panel.getBoundingClientRect().top < window.innerHeight * 0.82) {
      played.current = true;
      return;
    }

    const strokes = artwork.querySelectorAll<SVGPathElement>("[data-contact-stroke]");
    gsap.set(panel, { opacity: 0 });
    gsap.set(artwork, { opacity: 1 });
    gsap.set(strokes, { strokeDasharray: 1, strokeDashoffset: 1 });
    if (form) gsap.set(form, { opacity: 0 });

    const timeline = gsap.timeline({ paused: true });
    timeline.to(panel, { opacity: 1, duration: 0.45, ease: "power2.out" }, 0);
    timeline.to(strokes, { strokeDashoffset: 0, duration: 0.52, stagger: 0.08, ease: "power2.out" }, 0.02);
    if (form) {
      timeline.to(artwork, { opacity: 0, duration: 0.3 }, 0.7);
      timeline.to(form, { opacity: 1, duration: 0.3 }, 0.7);
      timeline.set(form, { clearProps: "opacity" });
    }
    timeline.set([panel, artwork], { clearProps: "opacity" });
    timeline.set(strokes, { clearProps: "strokeDasharray,strokeDashoffset" });

    const observer = new IntersectionObserver(([entry]) => {
      if (played.current || !entry.isIntersecting || entry.intersectionRatio < 0.12) return;
      played.current = true;
      observer.disconnect();
      timeline.play();
    }, { threshold: 0.12 });
    observer.observe(panel);
    const finish = () => {
      played.current = true;
      observer.disconnect();
      timeline.progress(1).pause();
    };
    const onHash = () => {
      if (window.location.hash === "#contact") finish();
    };
    panel.addEventListener("focusin", finish);
    window.addEventListener("hashchange", onHash);
    return () => {
      observer.disconnect();
      panel.removeEventListener("focusin", finish);
      window.removeEventListener("hashchange", onHash);
    };
  }, { scope: panelRef, dependencies: [isEntranceComplete, reducedMotion], revertOnUpdate: true });

  return (
    <div ref={panelRef} className={styles.messagePanel} data-contact-form-available={hasForm}>
      <div ref={artworkRef} className={styles.envelopeStage} aria-hidden="true">
        <svg data-contact-envelope viewBox="0 0 320 208" fill="none" focusable="false">
          <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path data-contact-stroke pathLength={1} d="M35 61h250v109H35z" />
            <path data-contact-stroke pathLength={1} d="m35 63 125 63 125-63M35 170l88-63m162 63-88-63" />
            <path data-contact-stroke pathLength={1} d="M35 42h56m-56-10h35m174 15h41V16h-41zM35 186h28m194 0h28" />
          </g>
          <path d="M254 22h21m-21 6h21m-21 6h21m-21 6h21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="0.1 6.9" />
        </svg>
      </div>
      {hasForm && <div ref={formRef}>{children}</div>}
    </div>
  );
}
