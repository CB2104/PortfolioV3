import type { Locale } from "../../i18n/locales";

// Original, curated bilingual messages. The same index represents the same
// editorial thought in either language. No network dependency.
const notes = [
  { en: "Stay curious. Keep building.", es: "Mantén la curiosidad. Sigue construyendo." },
  { en: "Small steps, steady progress.", es: "Pequeños pasos, progreso constante." },
  { en: "Make the next iteration count.", es: "Haz que la próxima iteración cuente." },
  { en: "Build with intention.", es: "Construye con intención." },
  { en: "Keep learning. Keep moving.", es: "Sigue aprendiendo. Sigue avanzando." },
  { en: "Clarity before complexity.", es: "Claridad antes que complejidad." },
  { en: "Progress begins with practice.", es: "El progreso empieza con la práctica." },
] as const satisfies readonly Record<Locale, string>[];

export function getEditionDay(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getEditionNote(day: string, locale: Locale): string {
  // UTC days, not local midnights: no DST-dependent rotation.
  const date = Date.parse(`${day}T00:00:00Z`);
  if (!Number.isFinite(date)) return notes[0][locale];
  const dayNumber = Math.floor(date / 86_400_000);
  const index = ((dayNumber % notes.length) + notes.length) % notes.length;
  return notes[index][locale];
}

export function formatEditionDay(day: string, locale: Locale): string {
  if (!day) return "";
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-ES", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${day}T00:00:00Z`));
}
