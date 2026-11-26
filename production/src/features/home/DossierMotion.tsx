"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { useMotionPreference } from "../../components/ui/MotionPreferenceProvider";
import { createDossierScrollCoordinator } from "./dossier-scroll";

/** Native details own disclosure state; only direct user activations request alignment. */
export function DossierMotion({ children, className }: { children: ReactNode; className: string }) {
  const { preference, reducedMotion } = useMotionPreference();
  const coordinator = useRef<ReturnType<typeof createDossierScrollCoordinator> | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const lineHandled = useRef(false);

  useEffect(() => {
    const current = createDossierScrollCoordinator(requestAnimationFrame, cancelAnimationFrame);
    coordinator.current = current;
    return () => { current.dispose(); coordinator.current = null; };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const clear = () => root.querySelectorAll("[data-editorial-opening]").forEach(detail => detail.removeAttribute("data-editorial-opening"));
    const finish = (event: Event) => {
      if (!(event instanceof AnimationEvent) || event.pseudoElement || !(event.target instanceof HTMLElement)) return;
      const panel = event.target;
      const detail = panel.parentElement;
      if (panel.hasAttribute("data-editorial-panel") && detail instanceof HTMLDetailsElement && detail.parentElement === root) {
        detail.removeAttribute("data-editorial-opening");
      }
    };
    const toggle = (event: Event) => {
      const detail = event.target;
      if (detail instanceof HTMLDetailsElement && detail.parentElement === root && !detail.open) detail.removeAttribute("data-editorial-opening");
    };
    root.addEventListener("animationend", finish);
    root.addEventListener("animationcancel", finish);
    root.addEventListener("toggle", toggle, true);
    return () => { clear(); root.removeEventListener("animationend", finish); root.removeEventListener("animationcancel", finish); root.removeEventListener("toggle", toggle, true); };
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      rootRef.current?.querySelectorAll("[data-editorial-opening]").forEach(detail => detail.removeAttribute("data-editorial-opening"));
    }
    const rule = document.querySelector<HTMLElement>("#capabilities [data-editorial-rule]");
    if (!rule || lineHandled.current) return;
    if (reducedMotion || !("IntersectionObserver" in window) || rule.getBoundingClientRect().top < window.innerHeight) {
      lineHandled.current = true;
      delete rule.dataset.reveal;
      return;
    }
    rule.dataset.reveal = "pending";
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        lineHandled.current = true;
        rule.dataset.reveal = "visible";
        observer.disconnect();
      }
    });
    observer.observe(rule);
    return () => {
      observer.disconnect();
      if (!lineHandled.current) lineHandled.current = true;
      delete rule.dataset.reveal;
    };
  }, [reducedMotion]);

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    if (!event.isTrusted || !(event.target instanceof Element)) return;
    const summary = event.target.closest("summary");
    const detail = summary?.parentElement;
    if (!(detail instanceof HTMLDetailsElement) || detail.parentElement !== event.currentTarget || summary !== detail.firstElementChild) return;
    event.currentTarget.querySelectorAll("[data-editorial-opening]").forEach(item => item.removeAttribute("data-editorial-opening"));
    if (!detail.open && !reducedMotion) detail.dataset.editorialOpening = "true";
    coordinator.current?.activate(detail);
  }

  return (
    <div ref={rootRef} className={className} data-dossier-motion={reducedMotion ? "reduce" : preference} onClick={handleClick}>
      {children}
    </div>
  );
}
