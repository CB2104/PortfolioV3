import type { HeroSceneNumber } from "../scene-transition-motion";

/**
 * Estado que React utiliza para presentar el Hero.
 *
 * No contiene buffers, recursos GPU ni valores
 * que cambian en cada animation frame.
 */
export type HeroSceneViewState = Readonly<{
  isRendered: boolean;
  isTransitioning: boolean;
  activeScene: HeroSceneNumber;
  isSmallViewport: boolean;
  isStaticPresentation: boolean;
  hasScene02Points: boolean;
  hasScene03Points: boolean;
  sceneCount: 2 | 3;
  statusMessage: string;
}>;

export const INITIAL_HERO_SCENE_VIEW_STATE: HeroSceneViewState = {
  isRendered: false,
  isTransitioning: false,
  activeScene: 1,
  isSmallViewport: false,
  isStaticPresentation: false,
  hasScene02Points: false,
  hasScene03Points: false,
  sceneCount: 2,
  statusMessage: "",
};

export type HeroSceneViewStatePatch = Readonly<Partial<HeroSceneViewState>>;

/**
 * Información necesaria para sincronizar las
 * transiciones del copy, CSS y atributos ARIA.
 *
 * Puede emitirse por frame sin provocar
 * renders de React.
 */
export type HeroSceneCopyFrame = Readonly<{
  from: HeroSceneNumber;
  to: HeroSceneNumber;
  progress: number;
}>;

export type HeroSceneEngineCallbacks = Readonly<{
  onViewStateChange: (patch: HeroSceneViewStatePatch) => void;

  onCopyFrame: (frame: HeroSceneCopyFrame) => void;
}>;

/**
 * Dependencias y configuración inicial del motor.
 */
export type HeroSceneEngineOptions = Readonly<{
  stage: HTMLDivElement;
  canvas: HTMLCanvasElement;

  reducedMotion: boolean;
  experienceEnabled: boolean;

  messages: Readonly<{
    fallback: string;
    reducedMotion: string;
  }>;

  callbacks: HeroSceneEngineCallbacks;
}>;

/**
 * Contrato público del futuro HeroSceneEngine.
 *
 * El motor será propietario de su lifecycle,
 * sus recursos WebGL y el playback.
 */
export interface HeroSceneEngine {
  /**
   * Inicializa recursos y prepara las escenas.
   * Su implementación deberá ser segura ante
   * llamadas repetidas.
   */
  initialize(): Promise<void>;

  /**
   * Reanuda el reloj inicial y la programación
   * de frames después del preloader.
   */
  resumeAfterEntrance(): void;

  /** Solicita un cambio; false si el motor no puede aceptarlo. */
  requestSceneStep(direction: -1 | 1): boolean;

  /**
   * Cancela trabajo pendiente y libera recursos.
   * Debe ser idempotente y evitar nuevos callbacks.
   */
  dispose(): void;
}
