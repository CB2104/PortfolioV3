"use client";

import { useCallback, useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

import { useMotionPreference } from "../../ui/MotionPreferenceProvider";
import { useSiteEntrance } from "./SiteEntranceProvider";
import { createPreloaderTimeline } from "./createPreloaderTimeline";

import styles from "./Preloader.module.css";

gsap.registerPlugin(useGSAP);

export function Preloader() {
  const { reducedMotion } = useMotionPreference();
  const { completeEntrance } = useSiteEntrance();

  const [isVisible, setIsVisible] = useState(true);

  const rootRef = useRef<HTMLDivElement>(null);
  const backgroundRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLSpanElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);

  const finishEntrance = useCallback((): void => {
    completeEntrance();
    setIsVisible(false);
  }, [completeEntrance]);

  useGSAP(
    () => {
      const root = rootRef.current;
      const background = backgroundRef.current;
      const grid = gridRef.current;
      const marker = markerRef.current;
      const logo = logoRef.current;
      const counter = counterRef.current;

      if (!root || !background || !grid || !marker || !logo || !counter) {
        const frameId = window.requestAnimationFrame(finishEntrance);
        return () => window.cancelAnimationFrame(frameId);
      }

      // Respetar la preferencia de movimiento del portfolio.
      if (reducedMotion) {
        const frameId = window.requestAnimationFrame(finishEntrance);

        return () => {
          window.cancelAnimationFrame(frameId);
        };
      }

      const width = root.clientWidth;
      const height = root.clientHeight;

      if (width <= 0 || height <= 0) {
        const frameId = window.requestAnimationFrame(finishEntrance);

        return () => {
          window.cancelAnimationFrame(frameId);
        };
      }

      let disposed = false;

      const completeSafely = (): void => {
        if (!disposed) {
          finishEntrance();
        }
      };

      let timeline: gsap.core.Timeline;
      try {
        timeline = createPreloaderTimeline({
          root,
          background,
          gridContainer: grid,
          marker,
          counter,
          logo,
          onComplete: completeSafely,
        });
      } catch (error) {
        console.error("[site-entrance] Animation initialization failed", error);
        grid.replaceChildren();
        const frameId = window.requestAnimationFrame(completeSafely);
        return () => { disposed = true; window.cancelAnimationFrame(frameId); };
      }

      // Do not leave an incorrectly sized overlay after viewport changes.
      const handleResize = (): void => {
        if (root.clientWidth === width && root.clientHeight === height) return;

        timeline.kill();
        completeSafely();
      };

      window.addEventListener("resize", handleResize, {
        passive: true,
      });

      const handleVisibility = () => {
        if (!document.hidden) return;
        timeline.kill();
        completeSafely();
      };
      document.addEventListener("visibilitychange", handleVisibility);
      const watchdog = window.setTimeout(completeSafely, 7000);
      return () => {
        disposed = true;
        window.clearTimeout(watchdog);
        document.removeEventListener("visibilitychange", handleVisibility);
        window.removeEventListener("resize", handleResize);
        timeline.kill();
        grid.replaceChildren();
      };
    },
    {
      scope: rootRef,
      dependencies: [reducedMotion, finishEntrance],
      revertOnUpdate: true,
    },
  );

  if (!isVisible) return null;

  return (
    <div
      ref={rootRef}
      className={styles.preloader}
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) {
          finishEntrance();
        }
      }}
    >
      <div ref={backgroundRef} className={styles.background} />

      <div ref={gridRef} className={styles.grid} />

      <div ref={markerRef} className={styles.marker}>
        <span ref={counterRef}>0%</span>
        <span ref={logoRef} className={styles.logoBadge}>
          CB
        </span>
      </div>
    </div>
  );
}
