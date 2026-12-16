"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState, useSyncExternalStore, type Ref } from "react";
import { useMotionPreference } from "../../components/ui/MotionPreferenceProvider";
import { getAboutBustPreviewMode, isAboutScreenGridRequested } from "./about-bust-preview";
import { ABOUT_STACKED_GAZES, type AboutGazes } from "./about-story-motion";
import { createAboutVideoScrubber } from "./about-video-scrubber";
import styles from "./AboutSection.module.css";

const videoSource = "/about/portrait-dot-matrix-v1.mp4";
const videoPoster = "/about/portrait-dot-matrix-v1.png";
const fallbackPoster = "/about/368.webp";
const mobilePortraitQuery = "(orientation: portrait) and (max-width: 600px) and (pointer: coarse)";

type Renderer = "preview" | "mobile" | "video";

function subscribeToPreviewMode() {
  return () => {};
}

function getServerPreviewMode() {
  return process.env.NODE_ENV === "development" ? undefined : null;
}

function subscribeToMobilePortrait(listener: () => void) {
  const media = window.matchMedia(mobilePortraitQuery);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

function getMobilePortrait() {
  return window.matchMedia(mobilePortraitQuery).matches;
}

function getServerMobilePortrait() {
  return null;
}

export type AboutPortraitHandle = {
  setStoryProgress: (progress: number | null, source?: "selection") => void;
  setGazeTargets: (targets: AboutGazes) => void;
};

export function AboutPortrait({ locale, entranceComplete, ref }: {
  locale: "es" | "en";
  entranceComplete: boolean;
  ref?: Ref<AboutPortraitHandle>;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const posterRef = useRef<HTMLImageElement>(null);
  const [readyRenderer, setReadyRenderer] = useState<Renderer | null>(null);
  const [failedPosters, setFailedPosters] = useState<string[]>([]);
  const previewMode = useSyncExternalStore(subscribeToPreviewMode, getAboutBustPreviewMode, getServerPreviewMode);
  const mobilePortrait = useSyncExternalStore(subscribeToMobilePortrait, getMobilePortrait, getServerMobilePortrait);
  const { reducedMotion } = useMotionPreference();
  const renderer: Renderer | null = reducedMotion || previewMode === undefined || mobilePortrait === null
    ? null : previewMode ? "preview" : mobilePortrait ? "mobile" : "video";
  const alt = locale === "es" ? "Retrato de César Bastidas" : "Portrait of César Bastidas";
  const primaryPoster = previewMode ? "/about/736.webp" : videoPoster;
  const posterSource = [primaryPoster, fallbackPoster].find((source) => !failedPosters.includes(source));
  const storyProgress = useRef<number | null>(null);
  const gazeTargets = useRef<AboutGazes>(ABOUT_STACKED_GAZES);
  const applyStory = useRef<((source?: "selection") => void) | null>(null);
  const originPlayed = useRef(false);
  const markPosterFailed = useCallback((source: string) => {
    setFailedPosters((failed) => failed.includes(source) ? failed : [...failed, source]);
  }, []);

  useEffect(() => {
    const poster = posterRef.current;
    if (!posterSource || !poster?.complete || poster.naturalWidth > 0) return;
    // A request can fail before React attaches the image error handler.
    const frame = requestAnimationFrame(() => markPosterFailed(posterSource));
    return () => cancelAnimationFrame(frame);
  }, [markPosterFailed, posterSource]);

  useImperativeHandle(ref, () => ({
    setStoryProgress(progress, source) {
      if (storyProgress.current === progress && !source) return;
      storyProgress.current = progress;
      applyStory.current?.(source);
    },
    setGazeTargets(targets) {
      gazeTargets.current = targets;
      applyStory.current?.();
    },
  }), []);

  useEffect(() => {
    if (renderer !== "preview" || !previewMode || !entranceComplete) return;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const controller = new AbortController();
    let disposePreview = () => {};

    const initialize = async () => {
      try {
        const { createAboutBustLifecycle, loadAboutBustPreview } = await import("./about-bust-lifecycle");
        if (controller.signal.aborted) return;
        const { bust, source, surface, toneStatus } = await loadAboutBustPreview(previewMode, controller.signal);
        if (controller.signal.aborted) return;
        const screenGrid = source === "photo-tone" && isAboutScreenGridRequested();

        const preview = createAboutBustLifecycle({
          stage, canvas, bust, surface, screenGrid,
          progress: storyProgress.current ?? 0,
          gazes: gazeTargets.current,
          onReady: (ready) => { if (!controller.signal.aborted) setReadyRenderer(ready ? "preview" : null); },
        });
        disposePreview = preview.dispose;
        applyStory.current = () => preview.setStory(storyProgress.current ?? 0, gazeTargets.current);
        stage.dataset.aboutBustSource = source;
        if (toneStatus) stage.dataset.aboutBustToneReview = toneStatus;
        if (screenGrid) stage.dataset.aboutBustGrid = "screen";
      } catch {
        if (!controller.signal.aborted) setReadyRenderer(null);
      }
    };

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      void initialize();
    }, { rootMargin: "300px" });
    observer.observe(stage);

    return () => {
      observer.disconnect();
      controller.abort();
      disposePreview();
      delete stage.dataset.aboutBustSource;
      delete stage.dataset.aboutBustToneReview;
      delete stage.dataset.aboutBustGrid;
      applyStory.current = null;
      setReadyRenderer(null);
    };
  }, [entranceComplete, previewMode, renderer]);

  useEffect(() => {
    if (renderer !== "mobile" || !entranceComplete) return;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const controller = new AbortController();
    const { signal } = controller;
    let disposeMobile = () => {};

    const initialize = async () => {
      try {
        const { createAboutMobilePortrait } = await import("./about-mobile-portrait");
        if (signal.aborted) return;
        const mobile = await createAboutMobilePortrait({
          stage, canvas, signal,
          getProgress: () => storyProgress.current ?? 0,
          takeOriginEntrance() {
            if (originPlayed.current) return false;
            originPlayed.current = true;
            return true;
          },
          onReady: (ready) => { if (!signal.aborted) setReadyRenderer(ready ? "mobile" : null); },
        });
        if (!mobile) return;
        if (signal.aborted) {
          mobile.dispose();
          return;
        }
        disposeMobile = mobile.dispose;
        applyStory.current = (source) => mobile.setStory(storyProgress.current ?? 0, source === "selection");
      } catch {
        if (!signal.aborted) setReadyRenderer(null);
      }
    };

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      void initialize();
    }, { rootMargin: "300px" });
    observer.observe(stage);

    return () => {
      observer.disconnect();
      controller.abort();
      disposeMobile();
      applyStory.current = null;
      setReadyRenderer(null);
    };
  }, [entranceComplete, renderer]);

  useEffect(() => {
    if (renderer !== "video" || !entranceComplete) return;
    const stage = stageRef.current;
    const element = videoRef.current;
    if (!stage || !element) return;
    const video = element;

    let near = false;
    let loaded = false;
    let disposed = false;
    const scrubber = createAboutVideoScrubber(video, (ready) => setReadyRenderer(ready ? "video" : null));
    const updateActivity = () => scrubber.setActive(near && !document.hidden);
    scrubber.setProgress(storyProgress.current ?? 0);
    applyStory.current = () => scrubber.setProgress(storyProgress.current ?? 0);

    // Keep the observer alive: prefetch near About, suspend seeks when distant.
    const observer = new IntersectionObserver(([entry]) => {
      if (disposed) return;
      near = entry.isIntersecting;
      if (near && !loaded) {
        loaded = true;
        video.preload = "auto";
        video.src = videoSource;
        video.load();
      }
      updateActivity();
    }, { rootMargin: "300px" });
    observer.observe(stage);
    document.addEventListener("visibilitychange", updateActivity);

    return () => {
      disposed = true;
      observer.disconnect();
      document.removeEventListener("visibilitychange", updateActivity);
      scrubber.dispose();
      video.removeAttribute("src");
      video.preload = "none";
      video.load();
      applyStory.current = null;
      setReadyRenderer(null);
    };
  }, [entranceComplete, renderer]);

  const portraitReady = renderer !== null && readyRenderer === renderer;
  const usesCanvas = renderer === "preview" || renderer === "mobile";

  return (
    <div
      ref={stageRef}
      className={styles.portrait}
      data-about-portrait=""
      data-particle-interactive={usesCanvas && portraitReady}
    >
      {posterSource ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={posterSource}
          ref={posterRef}
          src={posterSource}
          alt={alt}
          width={600}
          height={600}
          loading="lazy"
          decoding="async"
          className={styles.image}
          onError={() => markPosterFailed(posterSource)}
        />
      ) : portraitReady ? (
        <span className={styles.srOnly} role="img" aria-label={alt} />
      ) : (
        <span className={styles.portraitUnavailable}>
          {locale === "es" ? "Retrato no disponible" : "Portrait unavailable"}
        </span>
      )}
      {usesCanvas ? (
        <canvas key={renderer} ref={canvasRef} aria-hidden="true" className={styles.canvas} data-ready={portraitReady} />
      ) : renderer === "video" ? (
        <video
          ref={videoRef}
          muted
          playsInline
          preload="none"
          aria-hidden="true"
          className={styles.canvas + " " + styles.video}
          data-ready={portraitReady}
        />
      ) : null}
    </div>
  );
}
