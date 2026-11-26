import type { LocalizedText } from "../../../content/types";

type QualityGate = Readonly<{
  id: "types" | "tests" | "browser" | "build";
  title: LocalizedText;
  purpose: LocalizedText;
  example: string;
  checks: readonly LocalizedText[];
  limitation: LocalizedText;
}>;

export const qualityGates = [
  {
    id: "types",
    title: { en: "Type Checking", es: "Comprobación de tipos" },
    purpose: { en: "Static type validation.", es: "Validación estática de tipos." },
    example: "pnpm exec tsc --noEmit",
    checks: [
      { en: "Strict types and component contracts.", es: "Tipos estrictos y contratos de componentes." },
      { en: "Nullability and incompatible data shapes.", es: "Nulabilidad y estructuras de datos incompatibles." },
    ],
    limitation: { en: "Static types do not validate untrusted runtime input.", es: "Los tipos estáticos no validan entradas no confiables en tiempo de ejecución." },
  },
  {
    id: "tests",
    title: { en: "Automated Tests", es: "Pruebas automatizadas" },
    purpose: { en: "Behavioral verification.", es: "Verificación del comportamiento." },
    example: "pnpm test",
    checks: [
      { en: "Expected results, edge cases and failure paths.", es: "Resultados esperados, casos límite y rutas de error." },
      { en: "Regression tests for corrected defects.", es: "Pruebas de regresión para defectos corregidos." },
    ],
    limitation: { en: "A passing suite does not prove that all behavior is covered.", es: "Una suite aprobada no demuestra que todo el comportamiento esté cubierto." },
  },
  {
    id: "browser",
    title: { en: "Browser Verification", es: "Verificación en navegador" },
    purpose: { en: "End-to-end scenarios.", es: "Escenarios de extremo a extremo." },
    example: "Playwright / DevTools",
    checks: [
      { en: "Responsive layouts, keyboard and touch interaction.", es: "Layouts responsive e interacción con teclado y pantalla táctil." },
      { en: "Reduced motion, console errors and accessibility checks.", es: "Movimiento reducido, errores de consola y comprobaciones de accesibilidad." },
    ],
    limitation: { en: "A browser sample does not cover every device or assistive technology.", es: "Una muestra de navegadores no cubre todos los dispositivos ni tecnologías de asistencia." },
  },
  {
    id: "build",
    title: { en: "Production Build", es: "Build de producción" },
    purpose: { en: "Compilation readiness.", es: "Preparación para la compilación." },
    example: "pnpm build",
    checks: [
      { en: "Compilation and build-time configuration.", es: "Compilación y configuración durante el build." },
      { en: "Routes, generated assets and build diagnostics.", es: "Rutas, recursos generados y diagnósticos del build." },
    ],
    limitation: { en: "A successful build does not verify deployment or production runtime behavior.", es: "Un build exitoso no verifica el despliegue ni el comportamiento en producción." },
  },
] as const satisfies readonly QualityGate[];

export const qualityGatesCopy = {
  prototype: { en: "Conceptual pipeline", es: "Pipeline conceptual" },
  caption: { en: "An illustrative software validation workflow. These gates describe review criteria, not recorded test results or a live CI run. Commands are examples and require the corresponding project configuration.", es: "Flujo ilustrativo de validación de software. Estas etapas describen criterios de revisión, no resultados registrados ni una ejecución de CI en directo. Los comandos son ejemplos y requieren la configuración correspondiente del proyecto." },
  heading: { en: "Validation sequence", es: "Secuencia de validación" },
  noRun: { en: "Not executed · conceptual", es: "No ejecutado · conceptual" },
  inspect: { en: "Inspect criteria", es: "Inspeccionar criterios" },
  limitation: { en: "What this gate cannot establish", es: "Qué no demuestra esta etapa" },
  principle: { en: "Each gate answers a different question. If a check fails, investigate and correct it before repeating the relevant checks. No gate alone establishes production readiness.", es: "Cada etapa responde a una pregunta distinta. Si una comprobación falla, investiga y corrige el problema antes de repetir las comprobaciones pertinentes. Ninguna etapa demuestra por sí sola que el software esté listo para producción." },
} satisfies Record<string, LocalizedText>;
