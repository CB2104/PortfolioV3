"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { destinationPreviewAssets } from "./destination-preview-assets";
import { getDestinationPreviewKey, startDestinationPreview } from "./destination-preview-playback";
import styles from "./DesktopNavigation.module.css";

export function DestinationPreview({ href, active, reducedMotion }: {
  href: string;
  active: boolean;
  reducedMotion: boolean;
}) {
  const key = getDestinationPreviewKey(href);
  const asset = key ? destinationPreviewAssets[key] : undefined;
  const surfaceRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [posterFailed, setPosterFailed] = useState(false);
  const videoSrc = asset?.video;
  useEffect(() => {
    const surface = surfaceRef.current;
    const video = videoRef.current;
    if (!active || reducedMotion || posterFailed || !videoSrc || !surface || !video) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;
    return startDestinationPreview(video, surface, videoSrc);
  }, [active, reducedMotion, posterFailed, videoSrc]);
  if (!asset) return null;
  return (
    <div ref={surfaceRef} className={styles.destinationMedia} aria-hidden="true" data-poster-failed={posterFailed}>
      {!posterFailed && (
        <Image src={asset.poster} alt="" fill unoptimized sizes="(min-width: 1600px) 800px, 60vw"
          className={styles.destinationPoster} onError={() => setPosterFailed(true)} />
      )}
      {videoSrc && <video ref={videoRef} className={styles.destinationVideo} muted playsInline preload="none" tabIndex={-1} />}
    </div>
  );
}
