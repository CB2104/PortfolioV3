/**
 * Ajustes visibles del movimiento de arena de Scene 01.
 * Las distancias usan las unidades de escena de la cámara ortográfica.
 */
export const scene01MotionConfig = {
  /** Alcance radial del puntero sobre el retrato. */
  radius: 0.6,
  /** Amplitud cuando el puntero se desplaza de forma apreciable. */
  moveDisplacement: 0.09,
  /** Amplitud de dispersión cuando el puntero se detiene. */
  holdDisplacement: 0.24,
  /** Variación determinista de amplitud por grano, entre ±35 %. */
  scatterVariation: 0.35,
  /** Peso máximo del rastro opuesto al sentido del cursor. */
  directionalInfluence: 0.3,
  /** Tiempo desde el último movimiento apreciable hasta el reposo exacto. */
  restAfterMs: 2000,
  /** Umbral de movimiento en unidades de escena para reiniciar el reloj. */
  appreciableMovement: 0.008,
  /** Suavizado de seguimiento del centro de la fuerza. */
  followMs: 32,
  /** Apertura progresiva de la dispersión después de detenerse. */
  holdRampMs: 460,
  /** Comienzo del retorno que completa el efecto en restAfterMs. */
  returnStartMs: 650,
  /** Duración máxima de retorno al salir del radio del retrato. */
  leaveReturnMs: 320,
  /** Ventana temporal del rastro direccional. */
  trailMs: 150,
  /** Entrada gradual y recuperación al reactivar sin saltos. */
  transitionMs: 110,
} as const;
