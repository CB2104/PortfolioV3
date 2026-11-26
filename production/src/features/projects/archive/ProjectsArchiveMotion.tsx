"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useMotionPreference } from "../../../components/ui/MotionPreferenceProvider";
import { useSiteEntrance } from "../../../components/layout/preloader/SiteEntranceProvider";
import { startArchiveEntrance } from "./archive-motion";

/** Route-local enhancement. Server-rendered content is visible without JS. */
export function ProjectsArchiveMotion({ className, children }: { className: string; children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const interruptedRef = useRef(false);
  const stopRef = useRef<(() => void) | null>(null);
  const { preference, reducedMotion } = useMotionPreference();
  const { isEntranceComplete } = useSiteEntrance();

  function interrupt() {
    interruptedRef.current = true;
    stopRef.current?.();
  }

  useEffect(() => {
    if (reducedMotion || document.hidden) {
      interruptedRef.current = true;
      return;
    }
    const root = rootRef.current;
    if (!root || !isEntranceComplete || interruptedRef.current) return;
    const stop = startArchiveEntrance(root);
    stopRef.current = stop;
    const onVisibilityChange = () => {
      if (document.hidden) {
        interruptedRef.current = true;
        stop();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      stop();
      if (stopRef.current === stop) stopRef.current = null;
    };
  }, [isEntranceComplete, reducedMotion]);

  return (
    <div ref={rootRef} className={className} data-archive-motion={reducedMotion ? "reduce" : preference}
      onClickCapture={(event) => {
        // Only a deliberate filter/reset action changes the initial result set.
        if (event.target instanceof Element && event.target.closest("[data-archive-filter-action]")) interrupt();
      }}
      onChangeCapture={(event) => {
        if (event.target instanceof Element && event.target.closest("[data-archive-toolbar]")) interrupt();
      }}>
      {children}
    </div>
  );
}
