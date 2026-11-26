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

      if (!root || !background || !grid || !marker || !logo) {
        return;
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

      const timeline = createPreloaderTimeline({
        root,
        background,
        gridContainer: grid,
        marker,
        logo,
        onComplete: completeSafely,
      });

      // Evitar desalineaciones si cambia el ancho.
      // Los cambios de altura por barras móviles no la cancelan.
      const handleResize = (): void => {
        if (root.clientWidth === width) return;

        timeline.kill();
        completeSafely();
      };

      window.addEventListener("resize", handleResize, {
        passive: true,
      });

      return () => {
        disposed = true;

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

      <span className={styles.wordmark}>THE CESAR TIMES</span>

      <div ref={gridRef} className={styles.grid} />

      <div ref={markerRef} className={styles.marker}>
        <span ref={logoRef} className={styles.logoBadge}>
          CB
        </span>
      </div>
    </div>
  );
}
