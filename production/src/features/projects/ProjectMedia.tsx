"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { useMotionPreference } from "../../components/ui/MotionPreferenceProvider";
import type { ProjectMediaPreview } from "./project-preview-copy";
import styles from "./ProjectMedia.module.css";

export function ProjectMedia({ media }: { media: ProjectMediaPreview }) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const [isPreviewActive, setIsPreviewActive] = useState(false);
  const [isFramePresented, setIsFramePresented] = useState(false);
  const [inputMode, setInputMode] = useState<"desktop" | "mobile" | "none">("none");
  const { reducedMotion } = useMotionPreference();
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const phaseRef = useRef<"idle" | "waiting" | "started" | "failed">("idle");
  const attemptRef = useRef(0);
  const dwellTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const frameCallbackRef = useRef<number | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const previewSrc = media.kind === "image" ? media.preview?.src : undefined;

  const reset = useCallback(() => {
    attemptRef.current += 1;
    phaseRef.current = "idle";
    if (dwellTimerRef.current !== null) clearTimeout(dwellTimerRef.current);
    dwellTimerRef.current = null;
    const video = videoRef.current;
    if (video) {
      if (frameCallbackRef.current !== null && video.cancelVideoFrameCallback) {
        video.cancelVideoFrameCallback(frameCallbackRef.current);
      }
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    if (animationFrameRef.current !== null) cancelAnimationFrame(animationFrameRef.current);
    frameCallbackRef.current = null;
    animationFrameRef.current = null;
    setIsFramePresented(false);
    setIsPreviewActive(false);
  }, []);

  useEffect(() => {
    const desktop = window.matchMedia("(hover: hover) and (pointer: fine)");
    const mobile = window.matchMedia("(hover: none) and (pointer: coarse)");
    const update = () => {
      setInputMode(desktop.matches ? "desktop" : mobile.matches ? "mobile" : "none");
    };
    update();
    desktop.addEventListener("change", update);
    mobile.addEventListener("change", update);
    return () => {
      desktop.removeEventListener("change", update);
      mobile.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !previewSrc || reducedMotion || inputMode === "none" || failedSrc) return;

    const failPreview = () => {
      reset();
      phaseRef.current = "failed";
    };

    const startPreview = () => {
      if (phaseRef.current !== "idle" || document.hidden) return;
      phaseRef.current = "waiting";
      const token = ++attemptRef.current;
      dwellTimerRef.current = setTimeout(() => {
        dwellTimerRef.current = null;
        if (token !== attemptRef.current) return;
        const video = videoRef.current;
        if (!video) return;
        phaseRef.current = "started";
        setIsPreviewActive(true);
        video.src = previewSrc;
        const showFrame = () => {
          if (token === attemptRef.current && !video.paused && video.readyState >= 2) {
            setIsFramePresented(true);
          }
        };
        void video.play().then(() => {
          if (token !== attemptRef.current) return;
          if (video.requestVideoFrameCallback) {
            frameCallbackRef.current = video.requestVideoFrameCallback(showFrame);
          } else {
            animationFrameRef.current = requestAnimationFrame(showFrame);
          }
        }).catch(() => {
          if (token === attemptRef.current) failPreview();
        });
      }, 180);
    };

    const video = videoRef.current;
    video?.addEventListener("error", failPreview);
    const card = root.closest<HTMLElement>("[data-project-card]");
    const handleEnter = (event: PointerEvent) => {
      if (event.pointerType === "mouse") startPreview();
    };
    const handleLeave = (event: PointerEvent) => {
      if (event.pointerType === "mouse") reset();
    };
    let observer: IntersectionObserver | undefined;
    if (inputMode === "desktop") {
      card?.addEventListener("pointerenter", handleEnter);
      card?.addEventListener("pointerleave", handleLeave);
    } else {
      observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting || entry.intersectionRatio === 0) {
          reset();
        } else if (entry.intersectionRatio >= 0.6) {
          startPreview();
        } else if (phaseRef.current === "waiting") {
          reset();
        }
      }, { threshold: [0, 0.6] });
      observer.observe(root);
    }

    const handleVisibility = () => {
      if (document.hidden) {
        reset();
      } else if (observer) {
        observer.disconnect();
        observer.observe(root);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      card?.removeEventListener("pointerenter", handleEnter);
      card?.removeEventListener("pointerleave", handleLeave);
      observer?.disconnect();
      video?.removeEventListener("error", failPreview);
      reset();
    };
  }, [previewSrc, reducedMotion, inputMode, failedSrc, reset]);

  if (media.kind === "pending") {
    return <div className={styles.placeholder}>{media.message}</div>;
  }
  if (failedSrc === media.src) {
    return <div className={styles.placeholder} role="status">{media.unavailable}</div>;
  }

  return (
    <div
      ref={rootRef}
      className={styles.media}
      data-eligible={inputMode === "desktop" && !reducedMotion && !!previewSrc}
      data-active={isPreviewActive}
      data-presented={isFramePresented}
    >
      <Image
        className={styles.image}
        src={media.src}
        alt={media.alt}
        width={media.width}
        height={media.height}
        sizes="(max-width: 720px) calc(100vw - 2rem), (max-width: 850px) calc(100vw - 7rem), (max-width: 1200px) 52vw, 800px"
        loading="lazy"
        unoptimized={!!previewSrc}
        onError={() => { reset(); setFailedSrc(media.src); }}
      />
      {previewSrc && (
        <video
          ref={videoRef}
          className={styles.video}
          muted
          playsInline
          preload="none"
          aria-hidden="true"
          tabIndex={-1}
        />
      )}
    </div>
  );
}
