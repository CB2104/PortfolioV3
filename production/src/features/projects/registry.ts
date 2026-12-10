import type { Locale } from "@/i18n";
import { selectedWorkPreviewCopy } from "./project-preview-copy";

type Localized = Readonly<Record<Locale, string>>;
export type ProjectRecord = Readonly<{
  slug: string; title: string; category: Localized; summary: Localized;
  technologies: readonly string[]; publishedAt: string; featured?: boolean;
  poster?: Readonly<{ src: string; alt: Localized }>; preview?: string; showcase?: string;
  type: "prototype" | "learning" | "portfolio"; development: "in-progress" | "historical";
  maturity: "case-study" | "archive"; availability: "unverified"; repositories: readonly string[]; credits?: Localized;
}>;

// Source: PROJECTS_RECOVERY_AUDIT.md. Dates are repository creation dates, not development dates.
const selected = (id: "soky" | "mojito", locale: Locale) => selectedWorkPreviewCopy[locale].projects.find(project => project.id === id)!;
function media(id: "soky" | "mojito") {
  const en = selected(id, "en").media; const es = selected(id, "es").media;
  if (en.kind !== "image" || es.kind !== "image") return {};
  return { poster: { src: en.src, alt: { en: en.alt, es: es.alt } }, preview: en.preview?.src };
}
const verifiedCase = { maturity: "case-study", availability: "unverified" } as const;
const archiveEntry = { maturity: "archive", availability: "unverified" } as const;
export const projects: readonly ProjectRecord[] = [
  { ...verifiedCase, slug: "soky", title: "SOKY Sushi", category: { en: "Restaurant prototype", es: "Prototipo de restaurante" }, summary: { en: selected("soky", "en").summary, es: selected("soky", "es").summary }, technologies: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Zustand", "GSAP"], publishedAt: "2026-06-19", featured: true, ...media("soky"), type: "prototype", development: "in-progress", repositories: ["https://github.com/CB2104/soky-frontend-prototype"] },
  { ...verifiedCase, slug: "mojito", title: "Mojito", category: { en: "Creative development", es: "Desarrollo creativo" }, summary: { en: selected("mojito", "en").summary, es: selected("mojito", "es").summary }, technologies: ["Next.js", "React", "TypeScript", "GSAP"], publishedAt: "", ...media("mojito"), type: "learning", development: "historical", repositories: ["https://github.com/CB2104/gsap-lading-migration"], credits: { en: "Based on GSAP Cocktails by JavaScript Mastery (Adrian Hajdin).", es: "Basado en GSAP Cocktails de JavaScript Mastery (Adrian Hajdin)." } },
  { ...archiveEntry, slug: "portfolio-v3", title: "PortfolioV3", category: { en: "Editorial portfolio", es: "Portafolio editorial" }, summary: { en: "A bilingual editorial portfolio with interactive particle scenes.", es: "Un portafolio editorial bilingüe con escenas de partículas interactivas." }, technologies: ["Next.js", "React", "TypeScript", "Three.js", "GSAP"], publishedAt: "2026-11-25", type: "portfolio", development: "in-progress", repositories: ["https://github.com/CB2104/PortfolioV3"] },
  { ...archiveEntry, slug: "teslo-shop", title: "Teslo Shop", category: { en: "Commerce practice", es: "Práctica de comercio" }, summary: { en: "A storefront and product discovery practice.", es: "Una práctica de tienda y exploración de productos." }, technologies: ["React", "TypeScript", "Tailwind CSS", "Zustand"], publishedAt: "2026-01-25", type: "learning", development: "historical", repositories: ["https://github.com/CB2104/tesloShop"] },
  { ...archiveEntry, slug: "teslo-backend", title: "Teslo Backend", category: { en: "Backend practice", es: "Práctica backend" }, summary: { en: "A NestJS service for a commerce application.", es: "Un servicio NestJS para una aplicación de comercio." }, technologies: ["NestJS", "TypeScript", "PostgreSQL", "TypeORM"], publishedAt: "2026-01-30", type: "learning", development: "historical", repositories: ["https://github.com/CB2104/teslo-shop-backend"] },
  { ...archiveEntry, slug: "teslo-wss", title: "Teslo WebSockets", category: { en: "Real-time practice", es: "Práctica en tiempo real" }, summary: { en: "A client for exploring real-time communication.", es: "Un cliente para explorar comunicación en tiempo real." }, technologies: ["TypeScript", "Vite", "Socket.IO"], publishedAt: "2026-08-20", type: "learning", development: "historical", repositories: ["https://github.com/CB2104/teslowss"] },
  { ...archiveEntry, slug: "heroes-explorer", title: "Heroes Explorer", category: { en: "Web application", es: "Aplicación web" }, summary: { en: "An explorer for searching heroes and saving favorites.", es: "Un explorador para buscar héroes y guardar favoritos." }, technologies: ["React", "TypeScript", "TanStack Query", "Tailwind CSS"], publishedAt: "2026-01-18", type: "learning", development: "historical", repositories: ["https://github.com/CB2104/heroesApp"] },
  { ...archiveEntry, slug: "weather-app", title: "Weather App", category: { en: "Weather utility", es: "Aplicación del clima" }, summary: { en: "A weather interface using external data.", es: "Una interfaz de clima que utiliza datos externos." }, technologies: ["JavaScript", "HTML", "CSS"], publishedAt: "2025-05-23", type: "learning", development: "historical", repositories: ["https://github.com/CB2104/climaTest"] },
];
export function getProject(slug: string) { return projects.find(project => project.slug === slug); }

export function isPublicCaseStudy(slug: string): boolean {
  return getProject(slug)?.maturity === "case-study";
}
