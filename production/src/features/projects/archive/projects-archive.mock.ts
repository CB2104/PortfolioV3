import type { Locale } from "../../../i18n/locales";

type Localized = Readonly<Record<Locale, string>>;

export type ArchiveProjectMock = Readonly<{
  slug: string;
  title: string;
  category: Localized;
  summary: Localized;
  technologies: readonly string[];
  publishedAt: string;
  featured?: boolean;
  poster?: Readonly<{ src: string; alt: Localized }>;
  preview?: string;
}>;

// UI fixtures only. Dates, technologies and copy are not verified evidence.
// Replace before publication. Do not use this module in Selected Work.
export const archiveProjects: readonly ArchiveProjectMock[] = [
  { slug: "soky", title: "SOKY Sushi", category: { en: "Fullstack", es: "Fullstack" }, summary: { en: "A digital ordering experience for a restaurant.", es: "Una experiencia digital de pedidos para un restaurante." }, technologies: ["React", "Next.js", "TypeScript", "Tailwind CSS", "NestJS"], publishedAt: "2026-11-20", featured: true, poster: { src: "/projects/soky/soky-poster.webp", alt: { en: "SOKY ordering interface", es: "Interfaz de pedidos de SOKY" } }, preview: "/projects/soky/soky-preview.mp4" },
  { slug: "mojito", title: "Mojito", category: { en: "Creative development", es: "Desarrollo creativo" }, summary: { en: "An editorial landing page with expressive motion.", es: "Una landing editorial con movimiento expresivo." }, technologies: ["React", "Next.js", "TypeScript", "GSAP"], publishedAt: "2026-11-15", poster: { src: "/projects/mojito/mojito-poster.webp", alt: { en: "Mojito landing page preview", es: "Vista previa de la landing de Mojito" } }, preview: "/projects/mojito/mojito-preview.mp4" },
  { slug: "teslo-shop", title: "Teslo Shop", category: { en: "Fullstack", es: "Fullstack" }, summary: { en: "An online storefront and product discovery flow.", es: "Una tienda digital y flujo de exploración de productos." }, technologies: ["React", "TypeScript", "Tailwind CSS", "NestJS"], publishedAt: "2026-10-24" },
  { slug: "teslo-backend", title: "Teslo Backend", category: { en: "Backend", es: "Backend" }, summary: { en: "A service layer for a commerce application.", es: "Una capa de servicios para una aplicación de comercio." }, technologies: ["NestJS", "TypeScript", "PostgreSQL"], publishedAt: "2026-10-16" },
  { slug: "teslo-wss", title: "Teslo WebSockets", category: { en: "Backend", es: "Backend" }, summary: { en: "An exploration of real-time communication.", es: "Una exploración de comunicación en tiempo real." }, technologies: ["Node.js", "TypeScript", "WebSocket"], publishedAt: "2026-10-08" },
  { slug: "fitness-tracker", title: "Fitness Tracker", category: { en: "Product development", es: "Desarrollo de producto" }, summary: { en: "A dashboard for tracking training and progress.", es: "Un dashboard para registrar entrenamiento y progreso." }, technologies: ["React", "Tailwind CSS", "Express", "TypeScript"], publishedAt: "2026-09-26" },
  { slug: "portfolio-v3", title: "PortfolioV3", category: { en: "Creative development", es: "Desarrollo creativo" }, summary: { en: "A generative editorial portfolio experience.", es: "Una experiencia de portafolio editorial generativo." }, technologies: ["React", "Next.js", "TypeScript", "GSAP", "Three.js"], publishedAt: "2026-09-18" },
];
