"use client";

import Image from "next/image";
import { useMotionPreference } from "../../components/ui/MotionPreferenceProvider";
import { useSiteEntrance } from "../../components/layout/preloader/SiteEntranceProvider";
import { useHeroScene } from "./hooks/useHeroScene";
import { getScenePosterSources } from "./engine/hero-scene-assets";
import {
  getScenePosterFrameTransform,
  sceneFrameTransformToCss,
  SCENE_FRAME_BASE_ASPECT,
} from "./scene-frame-transform";
import styles from "./Scene01Preview.module.css";
import kineticStyles from "../../components/ui/KineticReveal.module.css";

type SceneExperienceText = {
  title: string;
  description: string;
  posterAlt: string;
};

type SceneExperienceCopy = {
  sceneOne: SceneExperienceText;
  sceneTwo: SceneExperienceText;
  sceneThree: SceneExperienceText;
  controls: {
    fallback: string;
    reducedMotion: string;
    previousScene: string;
    nextScene: string;
    navigation: string;
    sceneNames: readonly [string, string, string];
  };
};

type Scene01PreviewProps = {
  className?: string;
  captionClassName?: string;
  imageAlt?: string;
  experience?: SceneExperienceCopy;
  caption?: boolean;
  fitViewport?: boolean;
};

const SCENE_SMALL_VIEWPORT_QUERY = "(max-width: 800px), (max-height: 500px)";

export function Scene01Preview({
  className,
  captionClassName,
  imageAlt,
  caption,
  experience,
  fitViewport = false,
}: Scene01PreviewProps) {
  const { reducedMotion } = useMotionPreference();
  const { isEntranceComplete } = useSiteEntrance();

  const {
    stageRef,
    canvasRef,
    requestSceneStep,
    viewState: {
      isRendered,
      isTransitioning,
      activeScene,
      isSmallViewport,
      isStaticPresentation,
      hasScene02Points,
      hasScene03Points,
      sceneCount,
      statusMessage,
    },
  } = useHeroScene({
    isEntranceComplete,
    reducedMotion,
    experienceEnabled: Boolean(experience),
    fallbackMessage: experience?.controls.fallback ?? "",
    reducedMotionMessage: experience?.controls.reducedMotion ?? "",
  });

  const posterScene = reducedMotion ? 1 : activeScene;
  const posterSource = getScenePosterSources(posterScene);
  const posterFrameTransform = getScenePosterFrameTransform(
    posterScene,
    isSmallViewport,
    SCENE_FRAME_BASE_ASPECT,
  );
  const showStaticPresentation = reducedMotion || isStaticPresentation;
  const navigationReady =
    isEntranceComplete && isRendered && hasScene02Points && !showStaticPresentation;
  const displayedSceneCount = reducedMotion ? 1 : sceneCount;

  return (
    <figure className={[styles.figure, className].filter(Boolean).join(" ")}>
      <div className={styles.stageSlot} data-fit-viewport={fitViewport ? "true" : undefined}>
        <div ref={stageRef} className={styles.stage} data-particle-interactive={isEntranceComplete && isRendered && !showStaticPresentation}>
          <picture
            className={styles.posterPicture}
            style={{
              opacity:
                !isRendered ||
                showStaticPresentation ||
                (posterScene === 2 && !hasScene02Points) ||
                (posterScene === 3 && !hasScene03Points)
                  ? 1
                  : 0,
              transform: sceneFrameTransformToCss(posterFrameTransform),
              transformOrigin: "center",
            }}
          >
            {posterScene !== 1 && (
              <source
                media={SCENE_SMALL_VIEWPORT_QUERY}
                srcSet={posterSource.mobile}
              />
            )}
            <Image
              src={posterSource.desktop}
              alt={
                experience
                  ? experience[
                      posterScene === 1
                        ? "sceneOne"
                        : posterScene === 2
                          ? "sceneTwo"
                          : "sceneThree"
                    ].posterAlt
                  : (imageAlt ??
                    "Poster de Blender: retrato frontal plano formado por puntos")
              }
              className={styles.poster}
              width={700}
              height={767}
              sizes="(max-width: 620px) calc(100vw - 32px), (max-width: 800px) 44vw, 700px"
              loading={posterScene === 1 ? "eager" : "lazy"}
              fetchPriority={posterScene === 1 ? "high" : "auto"}
            />
          </picture>
          <canvas
            ref={canvasRef}
            className={styles.canvas}
            aria-hidden="true"
            style={{ opacity: showStaticPresentation ? 0 : 1 }}
          />
        </div>
      </div>

      <figcaption
        className={[styles.caption, captionClassName].filter(Boolean).join(" ")}
        role={caption ? undefined : "status"}
      >
        {caption ? (
          <>
            <div className={styles.sceneControlBar}>
              <div className={styles.sceneLabel}>
                <div className={`${styles.sceneLabelReveal} ${kineticStyles.root}`} data-kinetic-reveal="">
                  {([1, 2, 3] as const).map((scene) => (
                    <span
                      key={scene}
                      data-scene-copy={String(scene).padStart(2, "0")}
                      data-kinetic-item={scene}
                      aria-hidden={posterScene !== scene}
                    >
                      {`${String(scene).padStart(2, "0")} / ${String(displayedSceneCount).padStart(2, "0")}${experience ? ` — ${experience.controls.sceneNames[scene - 1]}` : ""}`}
                    </span>
                  ))}
                  <span className={kineticStyles.caret} data-kinetic-caret="" aria-hidden="true" hidden />
                </div>
              </div>
              {experience && (
                <div
                  className={styles.sceneControls}
                  role="group"
                  aria-label={experience.controls.navigation}
                >
                  <button
                    type="button"
                    aria-label={experience.controls.previousScene}
                    disabled={!navigationReady}
                    aria-disabled={isTransitioning || !navigationReady}
                    onClick={() => {
                      if (navigationReady && !isTransitioning) requestSceneStep(-1);
                    }}
                  >
                    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter"><path d="M20 12H4M11 5L4 12L11 19" /></svg>
                  </button>
                  <button
                    type="button"
                    aria-label={experience.controls.nextScene}
                    disabled={!navigationReady}
                    aria-disabled={isTransitioning || !navigationReady}
                    onClick={() => {
                      if (navigationReady && !isTransitioning) requestSceneStep(1);
                    }}
                  >
                    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter"><path d="M4 12H20M13 5L20 12L13 19" /></svg>
                  </button>
                </div>
              )}
            </div>
            {experience && (
              <span
                className={styles.visuallyHidden}
                role="status"
                aria-live="polite"
              >
                {statusMessage}
              </span>
            )}
          </>
        ) : isRendered ? (
          "Render estático desde points.json"
        ) : (
          "Poster estático como respaldo de carga y WebGL"
        )}
      </figcaption>
    </figure>
  );
}
