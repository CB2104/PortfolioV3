import type { Metadata } from "next";
import { homeHref, projectsHref, type Locale } from "@/i18n";

export type PublicRoute = { kind: "home" | "archive" } | { kind: "case"; slug: string };
type PageDescription = { title: string; description: string; image?: string };

const name = "The Cesar Times";
const defaultImage = "/scene01/hero-desktop.png";

export function getSiteOrigin(): string | undefined {
  try {
    const value = new URL(process.env.PORTFOLIO_SITE_URL ?? "");
    if (value.protocol !== "https:" || value.username || value.password ||
      value.pathname !== "/" || value.search || value.hash) return;
    return value.origin;
  } catch {
    return undefined;
  }
}

export function indexingEnabled(): boolean {
  const vercelEnvironment = process.env.VERCEL_ENV;
  return Boolean(getSiteOrigin()) && process.env.PORTFOLIO_INDEXING_ENABLED === "1" &&
    (!vercelEnvironment || vercelEnvironment === "production");
}

export function publicRoutePath(route: PublicRoute, locale: Locale): string {
  if (route.kind === "case") return projectsHref(locale) + "/" + encodeURIComponent(route.slug);
  return route.kind === "home" ? homeHref(locale) : projectsHref(locale);
}

export function routeLanguages(origin: string, route: PublicRoute) {
  const en = new URL(publicRoutePath(route, "en"), origin).href;
  const es = new URL(publicRoutePath(route, "es"), origin).href;
  return { en, es, "x-default": en };
}

export function portfolioMetadata(locale: Locale, route: PublicRoute, page: PageDescription): Metadata {
  const base = getSiteOrigin();
  const index = indexingEnabled();
  const languages = base ? routeLanguages(base, route) : undefined;
  const canonical = languages?.[locale];
  const image = base ? new URL(page.image ?? defaultImage, base).href : undefined;

  return {
    title: page.title,
    description: page.description,
    robots: { index, follow: index },
    alternates: languages ? { canonical, languages } : undefined,
    openGraph: base ? {
      type: "website", siteName: name, locale: locale === "en" ? "en_US" : "es_VE",
      title: page.title, description: page.description, url: canonical, images: image ? [image] : undefined,
    } : undefined,
    twitter: image ? { card: "summary_large_image", title: page.title, description: page.description, images: [image] } : undefined,
  };
}

export const homeMetadata = {
  en: { title: "César Bastidas | Full Stack Developer", description: "Bilingual portfolio of César Bastidas, full stack developer. Explore project case studies, technical decisions, and ways to get in touch." },
  es: { title: "César Bastidas | Desarrollador Full Stack", description: "Portafolio bilingüe de César Bastidas, desarrollador full stack. Explora casos de estudio, decisiones técnicas y formas de contacto." },
} satisfies Record<Locale, PageDescription>;

export const archiveMetadata = {
  en: { title: "Projects | The Cesar Times", description: "Explore César Bastidas’s software projects, case studies, and technical explorations." },
  es: { title: "Proyectos | The Cesar Times", description: "Explora los proyectos de software, casos de estudio y prácticas técnicas de César Bastidas." },
} satisfies Record<Locale, PageDescription>;
