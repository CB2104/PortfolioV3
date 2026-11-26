import type { LocalizedText } from "../../../content/types";

export type RequestScenario = "valid" | "invalid";
export type RequestStep = 0 | 1 | 2 | 3 | 4;
export type ArchitectureStage = Readonly<{
  id: string;
  title: LocalizedText;
  responsibility: LocalizedText;
  result: LocalizedText;
}>;

export const architectureStages = [
  { id: "client", title: { en: "Client", es: "Cliente" }, responsibility: { en: "Constructs an HTTP request with a JSON payload.", es: "Construye una petición HTTP con un cuerpo JSON." }, result: { en: "The request is prepared. No server work has been simulated yet.", es: "La petición está preparada. Aún no se ha simulado trabajo en el servidor." } },
  { id: "controller", title: { en: "Controller", es: "Controlador" }, responsibility: { en: "Receives the request and routes it to the appropriate operation.", es: "Recibe la petición y la dirige a la operación correspondiente." }, result: { en: "POST /notes is matched to the create-note operation.", es: "POST /notes se dirige a la operación de creación de una nota." } },
  { id: "validation", title: { en: "Validation", es: "Validación" }, responsibility: { en: "Checks the payload against the input contract before application logic runs.", es: "Comprueba el cuerpo contra el contrato de entrada antes de ejecutar la lógica de aplicación." }, result: { en: "The title is non-empty; the request may continue.", es: "El título no está vacío; la petición puede continuar." } },
  { id: "application", title: { en: "Application logic", es: "Lógica de aplicación" }, responsibility: { en: "Applies the use case and prepares the data to persist.", es: "Aplica el caso de uso y prepara los datos que se persistirán." }, result: { en: "The create-note use case prepares a note for storage.", es: "El caso de uso prepara una nota para guardarla." } },
  { id: "persistence", title: { en: "Persistence", es: "Persistencia" }, responsibility: { en: "Stores the record and returns the result to the application.", es: "Guarda el registro y devuelve el resultado a la aplicación." }, result: { en: "The example record is saved in the simulation; the API responds with 201 Created.", es: "El registro de ejemplo se guarda en la simulación; la API responde con 201 Created." } },
] as const satisfies readonly ArchitectureStage[];

export function lastRequestStep(scenario: RequestScenario): RequestStep {
  return scenario === "invalid" ? 2 : 4;
}

export function changeRequestStep(step: RequestStep, direction: -1 | 1, scenario: RequestScenario): RequestStep {
  const next = Math.max(0, Math.min(lastRequestStep(scenario), step + direction));
  return next as RequestStep;
}

export function requestPayload(scenario: RequestScenario): Readonly<{ title: string }> {
  return { title: scenario === "valid" ? "Demo note" : "" };
}

export function getRequestStatus(step: RequestStep, scenario: RequestScenario): "pending" | "rejected" | "created" {
  if (scenario === "invalid" && step >= 2) return "rejected";
  if (scenario === "valid" && step === 4) return "created";
  return "pending";
}

export const architectureCopy = {
  prototype: { en: "Conceptual demo", es: "Demo conceptual" },
  caption: { en: "A simplified HTTP request lifecycle with a simulated validation gate. This is a conceptual example, not a deployed endpoint or the architecture of a specific project.", es: "Ciclo simplificado de una petición HTTP con una validación simulada. Es un ejemplo conceptual, no un endpoint desplegado ni la arquitectura de un proyecto específico." },
  request: { en: "Illustrative request", es: "Petición ilustrativa" },
  scenario: { en: "Payload scenario", es: "Escenario de entrada" },
  valid: { en: "Valid", es: "Válido" },
  invalid: { en: "Invalid", es: "Inválido" },
  previous: { en: "Previous", es: "Anterior" },
  next: { en: "Next step", es: "Siguiente" },
  reset: { en: "Reset", es: "Restablecer" },
  pipeline: { en: "Request pipeline", es: "Flujo de la petición" },
  outcome: { en: "Simulated result", es: "Resultado simulado" },
  current: { en: "Current", es: "Actual" },
  visited: { en: "Traversed", es: "Recorrido" },
  waiting: { en: "Pending", es: "Pendiente" },
  skipped: { en: "Not reached", es: "No alcanzado" },
  rejected: { en: "400 Bad Request — title is required. Application logic and persistence are not executed.", es: "400 Bad Request — el título es obligatorio. No se ejecutan la lógica de aplicación ni la persistencia." },
  principle: { en: "Validation protects the use case from invalid input. Persistence is reached only when the preceding stages allow it.", es: "La validación protege el caso de uso de entradas inválidas. Solo se alcanza la persistencia cuando las etapas anteriores lo permiten." },
  noScript: { en: "Enable JavaScript to step through the simulation. All stage responsibilities remain readable.", es: "Activa JavaScript para avanzar por la simulación. Las responsabilidades de todas las etapas siguen disponibles." },
} satisfies Record<string, LocalizedText>;
