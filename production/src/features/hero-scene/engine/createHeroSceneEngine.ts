import * as THREE from "three";

import { createHeroProfiler } from "../hero-performance";
import { mapSceneInWorker } from "../workers/map-scene-in-worker";
import {
  getNextSceneNumber,
  getPreviousSceneNumber,
  getSceneCount,
  type HeroSceneNumber,
} from "../scene-transition-motion";
import {
  getSceneFrameTransform,
  interpolateSceneFrameTransform,
  mapViewportPointToScene,
  projectSourcePointToScene,
  SCENE_FRAME_BASE_ASPECT,
  type SceneFrameTransform,
} from "../scene-frame-transform";
import {
  countSceneTargets,
  createSceneOneParticleBuffers,
  createSceneParticleTargets,
  fetchHeroScenePoints,
  loadSecondaryScenePoints,
  mapHeroSceneTargets,
  preloadSecondaryScenePosters,
  type Scene01PointFile,
  type SceneParticleTarget,
  type ScenePointFile,
} from "./hero-scene-assets";
import {
  isHeroTouchTap,
  vibrateHeroTap,
} from "./hero-scene-mobile-tap";
import { createHeroRenderResources } from "./createHeroRenderResources";
import { createHeroSceneLifecycle } from "./createHeroSceneLifecycle";
import {
  createHeroScenePlayback,
  type HeroPlaybackStatus,
} from "./hero-scene-playback";
import { createHeroSceneTransitionController } from "./hero-scene-transition-controller";
import {
  createSceneOneSchedules,
  createSceneTargetSchedules,
} from "./hero-scene-schedules";
import {
  writeHeroSceneTransitionPoints,
  applyHeroSceneTransitionAppearance,
} from "./hero-scene-transition";
import { createHeroSceneViewport } from "./createHeroSceneViewport";
import { createHeroParticleHover, getHoverSceneScale, heroHoverConfig } from "./hero-particle-hover";
import { createParticlePointerInput } from "../../particles/particle-pointer-input";
import type {
  HeroSceneEngine,
  HeroSceneEngineOptions,
  HeroSceneViewStatePatch,
} from "./hero-scene-engine-contract";

type Scene02TransitionTarget = SceneParticleTarget;
type Scene03TransitionTarget = SceneParticleTarget;

const CAMERA_HEIGHT = 2.42;
const SCENE01_BACKGROUND = "#f7f7f6";
const SCENE02_BACKGROUND = "#f8f9fa";
const SCENE03_BACKGROUND = "#f7f7f6";
const DOT_COLOR = "#111111";
const SCENE02_DOT_COLOR = "#17191c";
const SCENE03_DOT_COLOR = "#111111";
const SCENE02_CAMERA_CENTER = { x: 627, y: 627 };
const SCENE02_CAMERA_SCALE = 2;
const SCENE_SMALL_VIEWPORT_QUERY = "(max-width: 800px), (max-height: 500px)";

/**
 * Motor imperativo, sin dependencias de React.
 * La factory crea una instancia por montaje; React controla cuándo
 * arrancarla, cuándo reanudarla y cuándo destruirla.
 */
export function createHeroSceneEngine({
  stage,
  canvas,
  reducedMotion,
  experienceEnabled,
  messages,
  callbacks,
}: HeroSceneEngineOptions): HeroSceneEngine {
  const activeStage = stage;
  const activeCanvas = canvas;
  const experience = experienceEnabled;
  const profiler = createHeroProfiler();
  const lifecycle = createHeroSceneLifecycle();
  const playbackClock = createHeroScenePlayback();
  let entranceComplete = false;
  let secondaryPostersPreloaded = false;
  let resumePlayback: (() => void) | null = null;
  let requestStep: ((direction: -1 | 1) => boolean) | null = null;
  let initialization: Promise<void> | null = null;

  function emitViewState(patch: HeroSceneViewStatePatch): void {
    if (!lifecycle.disposed) callbacks.onViewStateChange(patch);
  }

  // Compatibilidad temporal con los puntos de emisión existentes:
  // sustituiremos estos adaptadores al extraer el frame loop.
  const setIsRendered = (isRendered: boolean) => emitViewState({ isRendered });
  const setActiveScene = (activeScene: HeroSceneNumber) =>
    emitViewState({ activeScene });
  const setIsSmallViewport = (isSmallViewport: boolean) =>
    emitViewState({ isSmallViewport });
  const setIsStaticPresentation = (isStaticPresentation: boolean) =>
    emitViewState({ isStaticPresentation });
  const setHasScene02Points = (hasScene02Points: boolean) =>
    emitViewState({ hasScene02Points });
  const setHasScene03Points = (hasScene03Points: boolean) =>
    emitViewState({ hasScene03Points });
  const setSceneCount = (sceneCount: 2 | 3) => emitViewState({ sceneCount });
  const setStatusMessage = (statusMessage: string) =>
    emitViewState({ statusMessage });

  let stageIsVisible = true;
  let hasRendered = false;
  const motionIsReduced = reducedMotion;
  let sceneTwoDataReady = false;
  let sceneThreeDataReady = false;
  let activeSceneNumber: HeroSceneNumber = 1;
  let currentStageAspect = 700 / 767;
  let currentFrameTransform: SceneFrameTransform = getSceneFrameTransform(
    1,
    false,
    SCENE_FRAME_BASE_ASPECT,
  );
  const smallViewportQuery = window.matchMedia(SCENE_SMALL_VIEWPORT_QUERY);
  let isSmallViewport = smallViewportQuery.matches;
  setIsSmallViewport(isSmallViewport);
  let sceneTwoSourceWidth = 1254;
  let sceneTwoSourceHeight = 1254;
  let sceneThreeSourceWidth = 1254;
  let sceneThreeSourceHeight = 1254;
  let activeRestPositions: Float32Array | null = null;
  let activeRestDiameters: Float32Array | null = null;
  let sceneTwoPositions: Float32Array | null = null;
  let sceneTwoDiameters: Float32Array | null = null;
  let sceneThreePositions: Float32Array | null = null;
  let sceneThreeDiameters: Float32Array | null = null;
  let sceneTwoTargets: Scene02TransitionTarget[] = [];
  let sceneThreeTargets: Scene03TransitionTarget[] = [];
  let sceneTwoTargetToSource: Int32Array | null = null;
  let sceneThreeTargetToSource: Int32Array | null = null;
  let backgroundColor01: THREE.Color | null = null;
  let backgroundColor02: THREE.Color | null = null;
  let backgroundColor03: THREE.Color | null = null;
  let currentBackground: THREE.Color | null = null;
  let currentDotColor: THREE.Color | null = null;
  let dotColor01: THREE.Color | null = null;
  let dotColor02: THREE.Color | null = null;
  let dotColor03: THREE.Color | null = null;
  let pointerIsInContact = false;
  let animationMode: "idle" | "hover" = "idle";

  function updateSceneCopy(
    from: HeroSceneNumber,
    to: HeroSceneNumber,
    progress: number,
  ): void {
    if (!experienceEnabled || lifecycle.disposed) return;
    callbacks.onCopyFrame({ from, to, progress });
  }

  function getSceneBackground(sceneNumber: HeroSceneNumber) {
    if (sceneNumber === 1) return backgroundColor01;
    if (sceneNumber === 2) return backgroundColor02;
    return backgroundColor03;
  }

  function getSceneDotColor(sceneNumber: HeroSceneNumber) {
    if (sceneNumber === 1) return dotColor01;
    if (sceneNumber === 2) return dotColor02;
    return dotColor03;
  }

  function setPlayback(next: HeroPlaybackStatus, message = "") {
    playbackClock.setStatus(next);
    setStatusMessage(message);
  }

  function updateActiveScene(sceneNumber: HeroSceneNumber) {
    activeSceneNumber = sceneNumber;
    setActiveScene(sceneNumber);
  }

  async function initializeScene() {
    updateActiveScene(1);
    updateSceneCopy(1, 1, 0);

    if (motionIsReduced) {
      setIsStaticPresentation(true);
      setPlayback("manual", messages.reducedMotion);
      updateSceneCopy(1, 1, 0);
      return;
    }

    const sceneTwoPromise: Promise<ScenePointFile | null> = experience
      ? loadSecondaryScenePoints(2, lifecycle.signal).catch(
          (error: unknown) => {
            if (!lifecycle.signal.aborted) {
              console.error("Scene 02 usa los pósteres estáticos:", error);
            }
            return null;
          },
        )
      : Promise.resolve(null);

    const sceneThreePromise: Promise<ScenePointFile | null> = experience
      ? loadSecondaryScenePoints(3, lifecycle.signal).catch(
          (error: unknown) => {
            if (!lifecycle.signal.aborted) {
              console.warn(
                "Scene 03 no está disponible; el Hero conserva el ciclo de dos escenas.",
                error,
              );
            }
            return null;
          },
        )
      : Promise.resolve(null);

    try {
      const response = await profiler.timeAsync("scene01:fetch", () =>
        fetchHeroScenePoints(1, lifecycle.signal),
      );

      if (!response.ok) {
        throw new Error(`No se pudieron cargar los puntos: ${response.status}`);
      }

      const data = await profiler.timeAsync(
        "scene01:parse-json",
        () => response.json() as Promise<Scene01PointFile>,
      );

      const [sceneTwoData, sceneThreeData] = await Promise.all([sceneTwoPromise, sceneThreePromise]);
      if (lifecycle.disposed) return;

      const capacity = Math.max(
        data.points.length,
        countSceneTargets(sceneTwoData),
        sceneTwoData ? countSceneTargets(sceneThreeData) : 0,
      );
      const sceneSlotCounts: Record<HeroSceneNumber, number> = { 1: data.points.length, 2: 0, 3: 0 };
      let transitionSlotCount = 0;
      const {
        positions,
        restPositions,
        diameters,
      } = profiler.time("scene01:normalize-points", () =>
        createSceneOneParticleBuffers(data, capacity),
      );
      const sceneOneDiameters = new Float32Array(diameters);

      activeRestPositions = restPositions;
      activeRestDiameters = sceneOneDiameters;

      const transitionController = createHeroSceneTransitionController(
        diameters.length,
      );

      transitionController.registerScene(
        1,
        {
          positions: restPositions,
          diameters: sceneOneDiameters,
        },
        createSceneOneSchedules(diameters.length),
      );

      backgroundColor01 = new THREE.Color(SCENE01_BACKGROUND);
      backgroundColor02 = new THREE.Color(SCENE02_BACKGROUND);
      backgroundColor03 = new THREE.Color(SCENE03_BACKGROUND);

      dotColor01 = new THREE.Color(DOT_COLOR);
      dotColor02 = new THREE.Color(SCENE02_DOT_COLOR);
      dotColor03 = new THREE.Color(SCENE03_DOT_COLOR);

      const resources = profiler.time("scene01:create-webgl-resources", () =>
        createHeroRenderResources({
          canvas: activeCanvas,
          positions,
          diameters,
          initialSlotCount: sceneSlotCounts[1],
          backgroundColor: SCENE01_BACKGROUND,
          dotColor: DOT_COLOR,
          cameraHeight: CAMERA_HEIGHT,
        }),
      );

      lifecycle.ownResource(resources);

      const {
        material: pointMaterial,
        positionAttribute,
        diameterAttribute,
      } = resources;

      const viewport = createHeroSceneViewport({
        resources,
        cameraHeight: CAMERA_HEIGHT,
        sourceWidth: data.width,
      });

      currentBackground = resources.currentBackground;
      currentDotColor = resources.currentDotColor;

      function applySceneFrameTransform(frame: SceneFrameTransform) {
        currentFrameTransform = frame;

        viewport.applyFrameTransform(frame, currentStageAspect);
      }

      function applyTransitionFrameTransform(progress: number): void {
        const transition = transitionController.current;

        if (!transition) {
          applySceneFrameTransform(
            getSceneFrameTransform(
              activeSceneNumber,
              isSmallViewport,
              currentStageAspect,
            ),
          );

          return;
        }

        applySceneFrameTransform(
          interpolateSceneFrameTransform(
            getSceneFrameTransform(
              transition.fromScene,
              isSmallViewport,
              currentStageAspect,
            ),
            getSceneFrameTransform(
              transition.toScene,
              isSmallViewport,
              currentStageAspect,
            ),
            progress,
          ),
        );
      }

      let hoverInteraction: ReturnType<typeof createHeroParticleHover> | null = null;

      function hoverScale(): number {
        return getHoverSceneScale(CAMERA_HEIGHT, currentStageAspect, currentFrameTransform.zoom);
      }

      let hoverNeedsDraw = false;
      let contextLost = false;

      function clearHover(): void {
        input.clear();
        pointerIsInContact = false;
        hoverInteraction?.reset();
        if (animationMode !== "hover") return;
        animationMode = "idle";
        if (activeRestPositions) positions.set(activeRestPositions);
        positionAttribute.needsUpdate = true;
        hoverNeedsDraw = true;
      }

      function renderFrame() {
        if (lifecycle.disposed) return;
        viewport.render();
        hoverNeedsDraw = false;
      }

      function mapPointerToScene(clientX: number, clientY: number) {
        const bounds = activeStage.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return null;
        return mapViewportPointToScene(
          { x: (clientX - bounds.left) / bounds.width, y: (clientY - bounds.top) / bounds.height },
          currentFrameTransform,
          CAMERA_HEIGHT,
          currentStageAspect,
        );
      }

      function canInteract(): boolean {
        return entranceComplete && !motionIsReduced && !lifecycle.disposed &&
          stageIsVisible && !document.hidden && hasRendered && !contextLost &&
          activeStage.dataset.particleInteractive === "true" &&
          transitionController.current === null && !!activeRestPositions && !!activeRestDiameters;
      }

      function hasPointWithinReach(x: number, y: number): boolean {
        if (!activeRestPositions || !activeRestDiameters) return false;
        const radiusSquared = (heroHoverConfig.radius * hoverScale()) ** 2;
        for (let i = 0; i < sceneSlotCounts[activeSceneNumber]; i++) {
          if (activeRestDiameters[i] <= 0) continue;
          const dx = activeRestPositions[i * 3] - x;
          const dy = activeRestPositions[i * 3 + 1] - y;
          if (dx * dx + dy * dy < radiusSquared) return true;
        }
        return false;
      }

      const input = createParticlePointerInput({
        stage: activeStage,
        signal: lifecycle.signal,
        canInteract,
        schedule: scheduleAnimation,
        onHoverEnd: () => { pointerIsInContact = false; },
        onSingleTap: (start, end) => {
          if (!isHeroTouchTap(start, end)) return;
          const point = mapPointerToScene(end.x, end.y);
          if (point && hasPointWithinReach(point.x, point.y)) vibrateHeroTap(motionIsReduced);
        },
      });

      function applyPointerSamples(now: number): void {
        const samples = input.drain();
        if (!samples.length || !canInteract() || !activeRestPositions || !activeRestDiameters) return;
        const contacts = samples.flatMap((sample) => {
          const point = mapPointerToScene(sample.x, sample.y);
          return point ? [{ ...point, pointerType: sample.pointerType }] : [];
        });
        if (!contacts.length) return;
        hoverInteraction ??= createHeroParticleHover(sceneSlotCounts[activeSceneNumber]);
        const hit = hoverInteraction.moveMany(activeRestPositions, activeRestDiameters, contacts, hoverScale(), now);
        const hoverContact = contacts.find((contact) => contact.pointerType !== "touch");
        if (hoverContact) {
          pointerIsInContact = contacts.length === 1 ? hit : hasPointWithinReach(hoverContact.x, hoverContact.y);
        }
        if (hit) animationMode = "hover";
      }

      function projectSceneTwoPoint(target: Scene02TransitionTarget) {
        return projectSourcePointToScene(
          target, sceneTwoSourceWidth, sceneTwoSourceHeight,
          SCENE02_CAMERA_CENTER, SCENE02_CAMERA_SCALE, CAMERA_HEIGHT, currentStageAspect,
        );
      }

      function projectSceneThreePoint(target: Scene03TransitionTarget) {
        // P3-C preview uses square pixels in centered, Y-up photo coordinates.
        return {
          x: (2 * target.x - sceneThreeSourceWidth) / sceneThreeSourceHeight,
          y: 1 - (2 * target.y) / sceneThreeSourceHeight,
        };
      }

      function refreshSecondaryRestPositions(
        scene: 2 | 3,
        scenePositions: Float32Array,
        sceneDiameters: Float32Array,
        mapping: Int32Array,
        targets: readonly SceneParticleTarget[],
        project: (target: SceneParticleTarget) => { x: number; y: number },
        diameterScale: number,
      ): void {
        targets.forEach((target, index) => {
          const slot = mapping[index];
          const { x, y } = project(target);
          scenePositions[slot * 3] = x;
          scenePositions[slot * 3 + 1] = y;
          sceneDiameters[slot] = target.diameter * diameterScale;
        });
        if (activeSceneNumber === scene && transitionController.current === null) {
          positions.set(scenePositions);
          diameters.set(sceneDiameters);
          positionAttribute.needsUpdate = true;
          diameterAttribute.needsUpdate = true;
        }
      }

      function refreshSceneTwoRestPositions(): void {
        if (!sceneTwoPositions || !sceneTwoDiameters || !sceneTwoTargetToSource) return;
        refreshSecondaryRestPositions(2, sceneTwoPositions, sceneTwoDiameters, sceneTwoTargetToSource,
          sceneTwoTargets, projectSceneTwoPoint, CAMERA_HEIGHT / SCENE02_CAMERA_SCALE);
      }

      function refreshSceneThreeRestPositions(): void {
        if (!sceneThreePositions || !sceneThreeDiameters || !sceneThreeTargetToSource) return;
        // The shader expresses diameters in Scene01 source pixels.
        refreshSecondaryRestPositions(3, sceneThreePositions, sceneThreeDiameters, sceneThreeTargetToSource,
          sceneThreeTargets, projectSceneThreePoint, data.width / sceneThreeSourceHeight);
      }

      function draw() {
        const width = activeStage.clientWidth;
        const height = activeStage.clientHeight;

        if (!width || !height || lifecycle.disposed) {
          return false;
        }

        // A changed frame invalidates offsets in the previous coordinate system.
        clearHover();
        const aspect = width / height;

        currentStageAspect = aspect;

        // 1. Actualizar los límites de la cámara.
        viewport.configureCameraBounds(aspect);

        // 2. Aplicar el encuadre actual o su transición.

        applyTransitionFrameTransform(playbackClock.getTransitionProgress());

        // 3. Sincronizar resolución y uniforms de WebGL.
        viewport.syncDrawingSurface({
          width,
          height,
          frame: currentFrameTransform,
        });

        // 4. Actualizar las posiciones de las escenas.
        refreshSceneTwoRestPositions();
        refreshSceneThreeRestPositions();

        // 5. Renderizar.
        renderFrame();

        // 6. Notificar a React el primer render.
        if (!hasRendered) {
          hasRendered = true;
          setIsRendered(true);
          setIsStaticPresentation(false);
        }

        return true;
      }

      function mapTargets(
        source: { positions: Float32Array; diameters: Float32Array },
        targets: readonly SceneParticleTarget[],
        project: (target: SceneParticleTarget) => { x: number; y: number },
      ) {
        return mapHeroSceneTargets(source, targets.map((target) => ({ ...project(target), group: target.group })),
          (sourcePositions, destinations) => mapSceneInWorker(sourcePositions, destinations, lifecycle.signal));
      }

      async function prepareSceneTwo(sceneTwoData: ScenePointFile) {
        sceneTwoSourceWidth = sceneTwoData.width;
        sceneTwoSourceHeight = sceneTwoData.height;
        sceneTwoTargets = createSceneParticleTargets(sceneTwoData);
        sceneTwoTargetToSource = await profiler.timeAsync("scene02:stable-mapping", () =>
          mapTargets({ positions: restPositions, diameters: sceneOneDiameters }, sceneTwoTargets, projectSceneTwoPoint));
        if (lifecycle.disposed) return;

        sceneTwoPositions = new Float32Array(capacity * 3);
        sceneTwoDiameters = new Float32Array(capacity);
        sceneSlotCounts[2] = sceneTwoTargetToSource.reduce((span, slot) => Math.max(span, slot + 1), 0);
        refreshSceneTwoRestPositions();
        transitionController.registerScene(
          2, { positions: sceneTwoPositions, diameters: sceneTwoDiameters },
          createSceneTargetSchedules(sceneTwoTargetToSource, sceneTwoTargets, capacity),
        );
        sceneTwoDataReady = true;
        setHasScene02Points(true);
        updateSceneCopy(1, 1, 0);
        if (playbackClock.status === "running") scheduleAnimation();
      }

      async function prepareSceneThree(sceneThreeData: ScenePointFile) {
        const source = { positions: sceneTwoPositions, diameters: sceneTwoDiameters };
        if (!source.positions || !source.diameters) throw new Error("Scene 02 no está preparada.");
        const sourceBuffers = { positions: source.positions, diameters: source.diameters };
        sceneThreeSourceWidth = sceneThreeData.width;
        sceneThreeSourceHeight = sceneThreeData.height;
        sceneThreeTargets = createSceneParticleTargets(sceneThreeData, true);
        sceneThreeTargetToSource = await profiler.timeAsync("scene03:stable-mapping", () =>
          mapTargets(sourceBuffers, sceneThreeTargets, projectSceneThreePoint));
        if (lifecycle.disposed) return;

        sceneThreePositions = new Float32Array(capacity * 3);
        sceneThreeDiameters = new Float32Array(capacity);
        sceneSlotCounts[3] = sceneThreeTargetToSource.reduce((span, slot) => Math.max(span, slot + 1), 0);
        refreshSceneThreeRestPositions();
        transitionController.registerScene(
          3, { positions: sceneThreePositions, diameters: sceneThreeDiameters },
          createSceneTargetSchedules(sceneThreeTargetToSource, sceneThreeTargets, capacity, true),
        );
        sceneThreeDataReady = true;
        setHasScene03Points(true);
        setSceneCount(getSceneCount(true));
        if (playbackClock.status === "running") scheduleAnimation();
      }

      function startSceneTransition(targetScene: HeroSceneNumber): boolean {
        if (!sceneTwoDataReady || targetScene === activeSceneNumber) {
          return false;
        }
        const started = transitionController.begin(
          activeSceneNumber,
          targetScene,
          {
            positions,
            diameters,
          },
        );
        if (!started) {
          return false;
        }
        transitionSlotCount = Math.max(sceneSlotCounts[activeSceneNumber], sceneSlotCounts[targetScene]);
        resources.setSlotCount(transitionSlotCount);
        playbackClock.startTransition();
        emitViewState({ isTransitioning: true });
        input.clear();
        // begin() has already captured the currently displayed positions.
        hoverInteraction?.reset();
        animationMode = "idle";
        pointerIsInContact = false;
        setPlayback("running");
        updateSceneCopy(activeSceneNumber, targetScene, 0);
        scheduleAnimation();
        return true;
      }

      requestStep = (direction) => {
        if (
          lifecycle.disposed ||
          !entranceComplete ||
          !experience ||
          !hasRendered ||
          !sceneTwoDataReady ||
          !stageIsVisible ||
          document.hidden ||
          playbackClock.status !== "running" ||
          transitionController.current !== null
        ) {
          return false;
        }

        const targetScene = direction === 1
          ? getNextSceneNumber(activeSceneNumber, sceneThreeDataReady)
          : getPreviousSceneNumber(activeSceneNumber, sceneThreeDataReady);

        return startSceneTransition(targetScene);
      };

      function renderSceneTransition(progress: number): void {
        const transition = transitionController.current;

        if (!transition) {
          return;
        }

        // 1. Interpolar los buffers de partículas.
        writeHeroSceneTransitionPoints({
          progress,
          slotCount: transitionSlotCount,

          current: {
            positions,
            diameters,
          },

          from: transition.from,
          to: transition.to,
          schedules: transition.schedules,
        });

        // 2. Interpolar el encuadre.
        applyTransitionFrameTransform(progress);

        // 3. Obtener los colores.
        const sourceBackground = getSceneBackground(transition.fromScene);

        const targetBackground = getSceneBackground(transition.toScene);

        const sourceDotColor = getSceneDotColor(transition.fromScene);

        const targetDotColor = getSceneDotColor(transition.toScene);

        if (
          !currentBackground ||
          !currentDotColor ||
          !sourceBackground ||
          !targetBackground ||
          !sourceDotColor ||
          !targetDotColor
        ) {
          return;
        }

        // 4. Aplicar colores y marcar los buffers GPU.
        applyHeroSceneTransitionAppearance({
          progress,

          background: {
            current: currentBackground,
            from: sourceBackground,
            to: targetBackground,
          },

          dots: {
            current: currentDotColor,
            from: sourceDotColor,
            to: targetDotColor,
          },

          material: pointMaterial,
          positionAttribute,
          diameterAttribute,
        });

        // 5. Sincronizar contenido e indicadores.
        updateSceneCopy(transition.fromScene, transition.toScene, progress);

        // 6. Renderizar.
        renderFrame();
      }

      function finishSceneTransition(): void {
        const completed = transitionController.finish({
          positions,
          diameters,
        });
        if (!completed) {
          return;
        }
        const targetScene = completed.scene;
        resources.setSlotCount(sceneSlotCounts[targetScene]);
        hoverInteraction = null;
        // Establecer el nuevo reposo.
        activeRestPositions = completed.rest.positions;
        activeRestDiameters = completed.rest.diameters;
        // Sincronizar Scene activa y accesibilidad.
        updateActiveScene(targetScene);
        setPlayback("running");
        updateSceneCopy(targetScene, targetScene, 1);
        // Reiniciar el reloj de playback.
        playbackClock.finishTransition();
        emitViewState({ isTransitioning: false });
        pointerIsInContact = false;
        // Aplicar el encuadre definitivo.
        applySceneFrameTransform(
          getSceneFrameTransform(
            targetScene,
            isSmallViewport,
            currentStageAspect,
          ),
        );
        positionAttribute.needsUpdate = true;
        diameterAttribute.needsUpdate = true;
        renderFrame();
      }

      function scheduleAnimation() {
        const sequenceIsRunning = Boolean(
          experience && sceneTwoDataReady && playbackClock.status === "running",
        );

        if (
          lifecycle.disposed ||
          !entranceComplete ||
          document.hidden ||
          !stageIsVisible ||
          (!sequenceIsRunning && animationMode === "idle" && !input.hasPending) ||
          lifecycle.hasPendingFrame
        ) {
          return;
        }

        lifecycle.requestFrame(animate);
      }

      function animate(now: number) {
        if (
          lifecycle.disposed ||
          !entranceComplete ||
          document.hidden ||
          !stageIsVisible
        ) {
          return;
        }

        const deltaMs = playbackClock.consumeFrameDelta(now);

        if (
          transitionController.current !== null &&
          playbackClock.status === "running"
        ) {
          const progress = playbackClock.advanceTransition(deltaMs);

          renderSceneTransition(progress);
          if (progress >= 1) finishSceneTransition();
          scheduleAnimation();
          return;
        }

        applyPointerSamples(now);

        if (
          experience &&
          sceneTwoDataReady &&
          playbackClock.status === "running"
        ) {
          const interactionIsActive =
            pointerIsInContact || input.hasActiveTouches || animationMode !== "idle";

          const holdFinished = playbackClock.advanceHold(
            deltaMs,
            interactionIsActive,
          );

          if (holdFinished) {
            const targetScene = getNextSceneNumber(
              activeSceneNumber,
              sceneThreeDataReady,
            );
            if (startSceneTransition(targetScene)) {
              renderSceneTransition(0);
            } else {
              setPlayback("manual", messages.fallback);
            }
            scheduleAnimation();
            return;
          }
        }

        if (animationMode === "hover") {
          if (!activeRestPositions || !hoverInteraction) {
            animationMode = "idle";
          } else if (!hoverInteraction.advance(now, positions, activeRestPositions, hoverScale())) {
            animationMode = "idle";
          }
        }

        positionAttribute.needsUpdate = true;
        renderFrame();
        scheduleAnimation();
      }

      function handleViewportChange() {
        isSmallViewport = smallViewportQuery.matches;
        setIsSmallViewport(isSmallViewport);
        draw();
      }

      function handleVisibilityChange() {
        if (document.hidden) {
          clearHover();
          pointerIsInContact = false;
          playbackClock.resetFrameClock();
          lifecycle.cancelFrame();

          return;
        }

        if (stageIsVisible && hoverNeedsDraw) renderFrame();
        scheduleAnimation();
      }

      function handleContextLost(event: Event) {
        event.preventDefault();
        contextLost = true;
        input.clear();
        transitionController.cancel();
        hoverInteraction?.reset();
        emitViewState({ isTransitioning: false });
        playbackClock.resetTransition();
        pointerIsInContact = false;
        animationMode = "idle";
        updateActiveScene(activeSceneNumber);
        updateSceneCopy(activeSceneNumber, activeSceneNumber, 1);
        setIsRendered(false);
        setIsStaticPresentation(true);
        setPlayback("manual", messages.fallback);
        lifecycle.cancelFrame();
      }

      profiler.time("scene01:first-draw", () => draw());

      resumePlayback = () => {
        playbackClock.resumeAfterEntrance();

        if (experience && !secondaryPostersPreloaded) {
          secondaryPostersPreloaded = true;
          preloadSecondaryScenePosters(isSmallViewport);
        }

        scheduleAnimation();
      };

      // Cubre el caso en que el preloader haya terminado
      // antes de que Three.js completara su inicialización.
      if (entranceComplete) {
        resumePlayback();
      }

      lifecycle.observeResize(activeStage, draw);

      window.addEventListener("resize", draw, {
        signal: lifecycle.signal,
      });

      smallViewportQuery.addEventListener("change", handleViewportChange, {
        signal: lifecycle.signal,
      });

      document.addEventListener("visibilitychange", handleVisibilityChange, {
        signal: lifecycle.signal,
      });

      activeCanvas.addEventListener("webglcontextlost", handleContextLost, {
        signal: lifecycle.signal,
      });

      lifecycle.observeIntersection(activeStage, ([entry]) => {
        if (!entry) return;

        stageIsVisible = entry.isIntersecting;

        if (stageIsVisible) {
          if (!document.hidden && hoverNeedsDraw) renderFrame();
          scheduleAnimation();
          return;
        }

        clearHover();
        pointerIsInContact = false;
        playbackClock.resetFrameClock();
        lifecycle.cancelFrame();
      });

      if (lifecycle.disposed) return;
      if (!sceneTwoData) {
        setIsStaticPresentation(true);
        setPlayback("manual", messages.fallback);
        setHasScene02Points(false);
        return;
      }

      try {
        await profiler.timeAsync("scene02:prepare-total", () =>
          prepareSceneTwo(sceneTwoData),
        );

        if (lifecycle.disposed) return;
      } catch (error) {
        console.error("Scene 02 queda disponible como póster:", error);
        setIsStaticPresentation(true);
        setPlayback("manual", messages.fallback);
        return;
      }

      if (lifecycle.disposed) return;
      if (!sceneThreeData) {
        setSceneCount(getSceneCount(false));
        return;
      }

      try {
        await profiler.timeAsync("scene03:prepare-total", () =>
          prepareSceneThree(sceneThreeData),
        );

        if (lifecycle.disposed) return;
      } catch (error) {
        console.warn(
          "Scene 03 no pudo prepararse; el Hero conserva el ciclo de dos escenas.",
          error,
        );
        sceneThreeDataReady = false;
        setHasScene03Points(false);
        setSceneCount(getSceneCount(false));
      }
    } catch (error: unknown) {
      if (!lifecycle.disposed) {
        console.error("Scene 01 sigue usando el poster estático:", error);

        setIsRendered(false);
        setIsStaticPresentation(true);

        if (experience) {
          setPlayback("manual", messages.fallback);
        }

        lifecycle.dispose();
      }
    }
  }

  function initialize(): Promise<void> {
    if (lifecycle.disposed) return Promise.resolve();

    if (initialization !== null) return initialization;

    initialization = profiler
      .timeAsync("hero:initialize-total", initializeScene)
      .then(() => {
        profiler.report();
      })
      .catch((error: unknown) => {
        if (lifecycle.disposed) return;
        console.error(
          "Error inesperado al inicializar HeroSceneEngine:",
          error,
        );
        emitViewState({
          isRendered: false,
          isStaticPresentation: true,
          statusMessage: messages.fallback,
        });
        lifecycle.dispose();
      });

    return initialization;
  }

  function resumeAfterEntrance(): void {
    if (lifecycle.disposed) return;
    entranceComplete = true;
    resumePlayback?.();
  }

  function requestSceneStep(direction: -1 | 1): boolean {
    if (lifecycle.disposed) return false;
    return requestStep?.(direction) ?? false;
  }

  function dispose(): void {
    requestStep = null;
    resumePlayback = null;
    lifecycle.dispose();
  }

  return { initialize, resumeAfterEntrance, requestSceneStep, dispose };
}
