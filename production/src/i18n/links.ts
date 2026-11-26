import type { Locale } from "./locales";

export function homeHref(locale: Locale): "/" | "/es" {
  return locale === "es" ? "/es" : "/";
}

export function projectsHref(locale: Locale): "/projects" | "/es/projects" {
  return locale === "es" ? "/es/projects" : "/projects";
}
