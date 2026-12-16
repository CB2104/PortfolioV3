"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useMotionPreference } from "../../../components/ui/MotionPreferenceProvider";
import type { Locale } from "@/i18n";
import { createPreviewPlayback } from "@/features/projects/media";
import type { PreviewCoordinator, PreviewState } from "@/features/projects/media";
import styles from "./ProjectsArchive.module.css";

type Props = {
  poster: { src: string; alt: string };
  src: string;
  title: string;
  locale: Locale;
  featured: boolean;
  coordinator: PreviewCoordinator;
};

const copy = {
  en: { play: "Play preview", stop: "Stop preview", loading: "Loading preview", failed: "Preview unavailable. Try again.", posterFailed: "Poster unavailable" },
  es: { play: "Reproducir vista previa", stop: "Detener vista previa", loading: "Cargando vista previa", failed: "Vista previa no disponible. Inténtalo de nuevo.", posterFailed: "Portada no disponible" },
} as const;

export function ArchiveProjectPreview(props: Props) {
  const { reducedMotion } = useMotionPreference();
  // A changed source or motion policy disposes the old attempt and starts clean.
  return <PreviewSurface key={`${props.poster.src}:${props.src}:${reducedMotion}`} {...props} reducedMotion={reducedMotion} />;
}

function PreviewSurface({ poster, src, title, locale, featured, coordinator, reducedMotion }: Props & { reducedMotion: boolean }) {
  const mediaRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const playbackRef = useRef<ReturnType<typeof createPreviewPlayback> | null>(null);
  const [state, setState] = useState<PreviewState>("idle");
  const [posterFailed, setPosterFailed] = useState(false);
  const text = copy[locale];
  const active = state === "loading" || state === "playing";

  useEffect(() => {
    const media = mediaRef.current;
    const video = videoRef.current;
    const card = media?.closest<HTMLElement>("[data-archive-card]");
    if (!media || !video || !card) return;
    const playback = createPreviewPlayback({ card, media, video, src, coordinator, reducedMotion, onState: setState });
    playbackRef.current = playback;
    return () => { playbackRef.current = null; playback.dispose(); };
  }, [src, coordinator, reducedMotion]);

  return (
    <>
      <div className={styles.media} data-archive-media ref={mediaRef} data-preview-state={state}>
        {posterFailed ? <div className={styles.previewPosterFallback}>{text.posterFailed}</div> : (
          <Image className={styles.previewPoster} src={poster.src} alt={poster.alt} fill sizes={featured ? "(max-width: 800px) 100vw, 60vw" : "(max-width: 800px) 100vw, 45vw"} onError={() => setPosterFailed(true)} />
        )}
        <video ref={videoRef} className={styles.previewVideo} muted playsInline preload="none" aria-hidden="true" tabIndex={-1} />
      </div>
      <div className={styles.previewControls}>
        <button type="button" className={styles.previewButton} onClick={() => playbackRef.current?.toggle()} aria-label={`${active ? text.stop : text.play}: ${title}`}>
          <span aria-hidden="true">{active ? "■" : "▷"}</span> {active ? text.stop : text.play}
        </button>
        <span className={styles.previewStatus} role="status">{state === "error" ? text.failed : state === "loading" ? text.loading : ""}</span>
      </div>
    </>
  );
}
