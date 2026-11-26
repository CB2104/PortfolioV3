import type { LocalizedText } from "./types";

export const dossierRecordsCopy = {
  heading: { en: "Technical records", es: "Registros técnicos" },
  source: { en: "Inspect original source", es: "Inspeccionar código original" },
  benefit: { en: "Benefit", es: "Beneficio" },
  tradeOff: { en: "Trade-off", es: "Contrapartida" },
  date: { en: "25 November 2026", es: "25 de noviembre de 2026" },
  testCount: { en: "Tests passed", es: "Pruebas aprobadas" },
  checks: { en: "Recorded checks", es: "Comprobaciones registradas" },
  architectureContext: { en: "Integration boundaries", es: "Límites de integración" },
  caseFinding: { en: "Finding", es: "Hallazgo" },
  caseCorrection: { en: "Correction", es: "Corrección" },
  caseVerification: { en: "Recorded verification", es: "Verificación documentada" },
} satisfies Record<string, LocalizedText>;

export const cartRecord = {
  title: { en: "Source note — Catalog reconciliation", es: "Nota de código — Reconciliación del catálogo" },
  status: { en: "Inspected source · Frontend prototype / mock API", es: "Código inspeccionado · Prototipo frontend / API mock" },
  description: { en: "A persisted cart can outlive the catalog data it was created from. SOKY matches items by product ID, refreshes their snapshots and records catalog issues.", es: "Un carrito persistido puede sobrevivir a los datos de catálogo con los que se creó. SOKY relaciona los artículos por ID de producto, actualiza sus snapshots y registra inconsistencias del catálogo." },
  path: "src/features/cart/reconcile-cart.ts",
  href: "https://github.com/CB2104/soky-frontend-prototype/blob/main/src/features/cart/reconcile-cart.ts",
  excerpt: `const catalogIssue: CartItem["catalogIssue"] =
  !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99
    ? "INVALID_QUANTITY"
    : product.status !== "ACTIVE"
      ? "INACTIVE"
      : !product.isAvailable
        ? "UNAVAILABLE"
        : snapshot.unitPriceCentsSnapshot === undefined
          ? "INVALID_PRICE"
          : undefined;

return { ...item, ...snapshot, catalogIssue };`,
  annotations: [
    { en: "Missing products are handled before this excerpt with NOT_FOUND.", es: "Los productos inexistentes se gestionan antes de este fragmento con NOT_FOUND." },
    { en: "Quantity, activity, availability and price are checked in explicit priority order.", es: "La cantidad, el estado activo, la disponibilidad y el precio se comprueban en un orden de prioridad explícito." },
    { en: "The returned item merges the current product snapshot with the detected issue; it does not silently drop the cart item.", es: "El artículo devuelto combina el snapshot actual del producto con la incidencia detectada; no elimina silenciosamente el artículo del carrito." },
  ] satisfies readonly LocalizedText[],
  limitation: { en: "Source excerpt (indentation normalized), not a live SOKY checkout or a claim of server-side validation.", es: "Fragmento de código (indentación normalizada), no un checkout de SOKY en directo ni una afirmación de validación del lado del servidor." },
} as const;

export const particleRecord = {
  title: { en: "Architecture note — Shared interaction model", es: "Nota de arquitectura — Modelo de interacción compartido" },
  status: { en: "Current architecture · Source inspected", es: "Arquitectura actual · Código inspeccionado" },
  description: { en: "Separate particle interaction behavior from the rendering surface. Hero uses the shared model through a compatibility export; About and Motion Study import it directly.", es: "Separar el comportamiento de interacción de partículas de la superficie de renderizado. Hero utiliza el modelo compartido mediante una exportación de compatibilidad; About y Motion Study lo importan directamente." },
  model: "particle-interaction.ts",
  consumers: [
    { name: "Hero", detail: { en: "Three.js · compatibility export", es: "Three.js · exportación de compatibilidad" } },
    { name: "About", detail: { en: "Three.js · direct import", es: "Three.js · importación directa" } },
    { name: "Motion Study", detail: { en: "SVG · sampled trajectory", es: "SVG · trayectoria muestreada" } },
  ],
  boundaries: { en: "Hero and About also share pointer sampling and contact handling, but retain their own coordinate transforms, Three.js renderers and lifecycles. Motion Study samples the same motion model for an illustrative SVG geometry.", es: "Hero y About también comparten el muestreo de punteros y la gestión de contactos, pero conservan sus propias transformaciones de coordenadas, renderizadores Three.js y ciclos de vida. Motion Study muestrea el mismo modelo de movimiento sobre una geometría SVG ilustrativa." },
  benefit: { en: "Reuse interaction rules and test them in isolation, without adding another WebGL renderer to the lab.", es: "Reutilizar las reglas de interacción y probarlas de forma aislada, sin añadir otro renderizador WebGL al laboratorio." },
  tradeOff: { en: "Shared contracts must account for coordinate systems, rendering lifecycles and differing interaction inputs.", es: "Los contratos compartidos deben considerar sistemas de coordenadas, ciclos de renderizado y diferentes entradas de interacción." },
  caseStudy: {
    title: { en: "Regression investigation — Interaction scale", es: "Investigación de regresión — Escala de interacción" },
    date: "2026-11-25",
    finding: { en: "The E0 audit found that the audited snapshot applied a 0.35 scene factor to Hero scenes 02 and 03, unlike the archived baseline. At fixed camera, aspect and zoom, this reduced the interaction radius and displacement limit to 35% of their baseline values.", es: "La auditoría E0 identificó que el snapshot auditado aplicaba un factor de escena de 0,35 a las escenas 02 y 03 del Hero, a diferencia del baseline archivado. Con cámara, aspecto y zoom fijos, el radio de interacción y el límite de desplazamiento quedaban en el 35 % de sus valores de referencia." },
    correction: { en: "The integration removed the scene-specific multiplier. The current Hero adapter derives scale from camera height, viewport aspect and zoom, without changing the shared interaction solver.", es: "La integración retiró el multiplicador específico por escena. El adaptador actual del Hero deriva la escala de la altura de cámara, la relación de aspecto del viewport y el zoom, sin cambiar el modelo de interacción compartido." },
    verification: { en: "The integration report records a regression test that failed before the correction and passed afterwards. It also reports exact particle recovery and offscreen pause checks in Chromium, including emulated mobile viewports.", es: "El informe de integración registra una prueba de regresión que falló antes de la corrección y pasó después. También documenta comprobaciones del retorno exacto de las partículas y de la pausa fuera del viewport en Chromium, incluyendo viewports móviles emulados." },
  },
  limitation: { en: "This diagram describes the inspected architecture, not a measured before/after comparison. The scale comparison is numerical, not a performance or perceptual benchmark. Historical records do not establish the original unification chronology. Browser checks are reported, not rerun for this note; physical mobile hardware, Safari and performance remain unverified here.", es: "Este diagrama describe la arquitectura inspeccionada, no una comparación antes/después medida. La comparación de escala es numérica, no una medición de rendimiento ni de percepción. Los registros históricos no permiten establecer la cronología de la unificación original. Las comprobaciones de navegador se citan del informe, no se repitieron para esta nota; quedan sin verificar aquí el hardware móvil físico, Safari y el rendimiento." },
} as const;

// Historical local command output supplied by the author on 2026-11-25, before P5.C.
// Never update these counts to reflect a later run; create a new dated snapshot instead.
export const verificationRecord = {
  title: { en: "Verification snapshot — Content Lock V1.0", es: "Registro de verificación — Content Lock V1.0" },
  status: { en: "Historical local run · Author-reported", es: "Ejecución local histórica · Reportada por el autor" },
  date: "2026-11-25",
  suites: [{ name: "Vitest", passed: 54, total: 54 }, { name: "Node Test Runner", passed: 26, total: 26 }],
  checks: [
    { command: "pnpm exec tsc --noEmit", detail: { en: "No errors reported", es: "Sin errores reportados" } },
    { command: "pnpm lint", detail: { en: "No errors reported", es: "Sin errores reportados" } },
    { command: "pnpm test", detail: { en: "54 Vitest + 26 legacy tests passed", es: "54 pruebas Vitest + 26 legacy aprobadas" } },
    { command: "pnpm build", detail: { en: "Build completed; / and /es prerendered", es: "Build completado; / y /es prerenderizadas" } },
  ],
  limitation: { en: "Historical snapshot from the author's local terminal output, before Connected Systems consolidation. Module-format warnings were present. No CI run, browser QA, deployment verification or coverage percentage is implied.", es: "Registro histórico de la salida de terminal local del autor, anterior a la consolidación de Connected Systems. Hubo advertencias de formato de módulos. No implica una ejecución de CI, QA en navegador, verificación del despliegue ni porcentaje de cobertura." },
} as const;
