"use client";

import Image from "next/image";
import { useContext, useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n";
import { useMotionPreference } from "../../components/ui/MotionPreferenceProvider";
import { createPreviewPlayback, type PreviewState } from "./media/preview-playback";
import type { ProjectMediaPreview } from "./project-preview-copy";
import { SelectedWorkPreviewContext } from "./SelectedWorkMotion";
import styles from "./ProjectMedia.module.css";

const controls = {
  en: { play: "Play preview", stop: "Stop preview", loading: "Loading preview…" },
  es: { play: "Reproducir vista previa", stop: "Detener vista previa", loading: "Cargando vista previa…" },
} as const;

export function ProjectMedia({ media, name, locale, caption }: {
  media: ProjectMediaPreview;
  name: string;
  locale: Locale;
  caption: string;
}) {
  const [failedPoster, setFailedPoster] = useState<string>();
  const [state, setState] = useState<PreviewState>("idle");
  const { reducedMotion } = useMotionPreference();
  const coordinator = useContext(SelectedWorkPreviewContext);
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const playbackRef = useRef<ReturnType<typeof createPreviewPlayback> | null>(null);
  const previewSrc = media.kind === "image" ? media.preview?.src : undefined;

  useEffect(() => {
    const root = rootRef.current;
    const video = videoRef.current;
    const card = root?.closest<HTMLElement>("[data-project-card]");
    if (!root || !video || !card || !previewSrc || !coordinator) return;

    const playback = createPreviewPlayback({
      card, media: root, video, src: previewSrc, coordinator, reducedMotion, onState: setState,
    });
    playbackRef.current = playback;
    return () => {
      playback.stop();
      playback.dispose();
      playbackRef.current = null;
    };
  }, [coordinator, previewSrc, reducedMotion]);

  const active = state === "loading" || state === "playing";
  const copy = controls[locale];
  const action = active ? copy.stop : copy.play;

  return (
    <>
      <div
        ref={rootRef}
        className={styles.media}
        data-preview-state={state}
        data-preview-hover={!!previewSrc && !reducedMotion}
        data-preview-reduced={reducedMotion}
      >
        {media.kind === "pending" ? (
          <div className={styles.placeholder}>{media.message}</div>
        ) : (
          <>
            {failedPoster === media.src ? (
              <div className={styles.placeholder}>{media.unavailable}</div>
            ) : (
              <Image
                className={styles.image}
                src={media.src}
                alt={media.alt}
                width={media.width}
                height={media.height}
                loading="lazy"
                unoptimized={!!previewSrc}
                onError={() => setFailedPoster(media.src)}
              />
            )}
            {previewSrc && <video ref={videoRef} className={styles.video} muted playsInline preload="none" aria-hidden="true" />}
            {previewSrc && (
              <span role="status" className={styles.feedback}>
                {state === "loading" ? copy.loading : state === "error" && media.unavailable}
              </span>
            )}
          </>
        )}
      </div>
      <figcaption className={styles.caption}>
        <span>{caption}</span>
        {previewSrc && (
          <button
            type="button"
            className={styles.control}
            aria-label={locale === "en" ? `${action} of ${name}` : `${action} de ${name}`}
            onClick={() => playbackRef.current?.toggle()}
          >
            <span aria-hidden="true">{active ? "■" : "▶"}</span>
            {locale === "es" ? (active ? "Detener" : "Reproducir") : action}
          </button>
        )}
      </figcaption>
    </>
  );
}
