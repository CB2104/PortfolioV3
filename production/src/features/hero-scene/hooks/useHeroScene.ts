"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createHeroSceneEngine } from "../engine/createHeroSceneEngine";
import {
  INITIAL_HERO_SCENE_VIEW_STATE,
  type HeroSceneCopyFrame,
  type HeroSceneEngine,
  type HeroSceneViewState,
  type HeroSceneViewStatePatch,
} from "../engine/hero-scene-engine-contract";
import { getSceneCopyWeights } from "../scene-transition-motion";
import { createKineticReveal } from "../../../components/ui/kinetic-reveal";

type UseHeroSceneOptions = Readonly<{
  isEntranceComplete: boolean;
  reducedMotion: boolean;
  experienceEnabled: boolean;
  fallbackMessage: string;
  reducedMotionMessage: string;
}>;

const DEBUG_SKIP_WEBGL = false;

type ViewStateSession = Readonly<{
  key: string;
  generation: number;
  value: HeroSceneViewState;
}>;

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

/**
 * Actualización imperativa de copy y accesibilidad, sin setState por frame.
 * Se mantiene separado del motor Three.js.
 */
function updateHeroSceneCopy(
  stage: HTMLDivElement,
  { from, to, progress }: HeroSceneCopyFrame,
): void {
  const container = stage.closest<HTMLElement>("[data-scene-experience]");
  if (!container) return;

  const weights = getSceneCopyWeights(from, to, progress);
  for (const scene of [1, 2, 3] as const) {
    const id = String(scene).padStart(2, "0");
    container.style.setProperty(
      `--scene-copy-${id}`,
      weights[scene].toFixed(4),
    );
  }

  container.style.setProperty(
    "--scene-transition-progress",
    clamp01(progress).toFixed(4),
  );

  const accessibleScene = String(progress >= 0.44 ? to : from).padStart(2, "0");

  for (const item of container.querySelectorAll<HTMLElement>(
    "[data-scene-copy]",
  )) {
    item.setAttribute(
      "aria-hidden",
      String(item.dataset.sceneCopy !== accessibleScene),
    );
  }

  for (const item of container.querySelectorAll<HTMLElement>(
    "[data-scene-indicator]",
  )) {
    item.setAttribute(
      "aria-hidden",
      String(item.dataset.sceneIndicator !== accessibleScene),
    );
  }
}

/**
 * Puente React -> motor imperativo.
 * La instancia se crea dentro de un efecto, nunca durante el render.
 */
export function useHeroScene({
  isEntranceComplete,
  reducedMotion,
  experienceEnabled,
  fallbackMessage,
  reducedMotionMessage,
}: UseHeroSceneOptions) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Primitivas que también determinan cuándo se reconstruye el motor.
  // Un cambio de configuración no debe mostrar el estado de la sesión anterior.
  const configurationKey = JSON.stringify([
    isEntranceComplete,
    reducedMotion,
    experienceEnabled,
    fallbackMessage,
    reducedMotionMessage,
  ]);

  const [viewSession, setViewSession] = useState<ViewStateSession>(() => ({
    key: configurationKey,
    generation: 0,
    value: INITIAL_HERO_SCENE_VIEW_STATE,
  }));

  const viewState =
    viewSession.key === configurationKey
      ? viewSession.value
      : INITIAL_HERO_SCENE_VIEW_STATE;

  const engineRef = useRef<HeroSceneEngine | null>(null);
  const entranceCompleteRef = useRef(isEntranceComplete);
  const generationRef = useRef(0);

  useEffect(() => {
    entranceCompleteRef.current = isEntranceComplete;

    if (isEntranceComplete) {
      engineRef.current?.resumeAfterEntrance();
    }
  }, [isEntranceComplete]);

  useEffect(() => {
    if (!isEntranceComplete || DEBUG_SKIP_WEBGL) return;

    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    let active = true;
    const generation = ++generationRef.current;
    const container = stage.closest<HTMLElement>("[data-scene-experience]");
    const reveals = Array.from(
      container?.querySelectorAll<HTMLElement>("[data-kinetic-reveal]") ?? [],
      (root) => createKineticReveal(root, reducedMotion || !experienceEnabled),
    );

    function onViewStateChange(patch: HeroSceneViewStatePatch): void {
      if (!active) return;
      if (patch.isStaticPresentation) reveals.forEach((reveal) => reveal.disable());

      setViewSession((previous) => {
        // El updater puede ejecutarse después del cleanup de este engine.
        if (!active) return previous;

        // Nunca fusionar un patch nuevo con datos de una instancia anterior.
        const sameSession =
          previous.key === configurationKey &&
          previous.generation === generation;
        const base = sameSession
          ? previous.value
          : INITIAL_HERO_SCENE_VIEW_STATE;

        const unchanged = (
          Object.keys(patch) as Array<keyof HeroSceneViewState>
        ).every((key) => Object.is(base[key], patch[key]));

        if (unchanged && sameSession) return previous;

        return {
          key: configurationKey,
          generation,
          value: unchanged ? base : { ...base, ...patch },
        };
      });
    }

    const engine = createHeroSceneEngine({
      stage,
      canvas,
      reducedMotion,
      experienceEnabled,
      messages: {
        fallback: fallbackMessage,
        reducedMotion: reducedMotionMessage,
      },
      callbacks: {
        onViewStateChange,
        onCopyFrame: (frame) => {
          if (!active) return;
          updateHeroSceneCopy(stage, frame);
          for (const reveal of reveals) reveal.onFrame(frame);
        },
      },
    });

    engineRef.current = engine;
    void engine.initialize();

    // Respeta el caso en que el preloader termina antes que los assets.
    if (entranceCompleteRef.current) {
      engine.resumeAfterEntrance();
    }

    return () => {
      active = false;
      if (engineRef.current === engine) engineRef.current = null;
      for (const reveal of reveals) reveal.dispose();
      engine.dispose();
    };
  }, [
    configurationKey,
    isEntranceComplete,
    reducedMotion,
    experienceEnabled,
    fallbackMessage,
    reducedMotionMessage,
  ]);

  const requestSceneStep = useCallback((direction: -1 | 1): boolean => {
    return engineRef.current?.requestSceneStep(direction) ?? false;
  }, []);

  return { stageRef, canvasRef, viewState, requestSceneStep };
}
