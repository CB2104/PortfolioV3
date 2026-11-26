import type { Locale } from "../../i18n/locales";

export type ProjectSlug = "soky" | "mojito";

export type ProjectMediaPreview =
  | Readonly<{
      kind: "pending";
      message: string;
    }>
  | Readonly<{
      kind: "image";
      src: string;
      width: number;
      height: number;
      alt: string;
      unavailable: string;
      preview?: Readonly<{ src: string }>;
    }>;

export type ProjectPreview = Readonly<{
  id: ProjectSlug;
  order: string;
  name: string;
  category: string;
  summary: string;
  contributionLabel: string;
  contribution: string;
  statusLabel: string;
  status: string;
  mediaPlacement: "media-first" | "copy-first";
  mediaCaption: string;
  media: ProjectMediaPreview;
}>;

export type SelectedWorkPreviewCopy = Readonly<{
  title: string;
  casePending: string;
  projects: readonly ProjectPreview[];
}>;

// Temporary preview fixture based on the supplied evidence reports.
// Move reviewed public content to src/content/projects.ts before publication.
export const selectedWorkPreviewCopy = {
  en: {
    title: "Selected work",
    casePending: "Case study in preparation",
    projects: [
      {
        id: "soky",
        order: "01",
        name: "SOKY",
        category: "Restaurant ordering prototype",
        summary:
          "An in-development restaurant experience designed to take SOKY's menu beyond Instagram, from browsing dishes to preparing a WhatsApp request.",
        contributionLabel: "Contribution",
        contribution:
          "Product direction, visual exploration and frontend work, with AI supporting review and iteration.",
        statusLabel: "Project status",
        status:
          "The customer and admin interfaces are advanced prototypes. The frontend demo uses mock data; the backend is in development.",
        mediaPlacement: "media-first",
        mediaCaption:
          "Preview of the SOKY ordering experience.",
        media: {
          kind: "image",
          src: "/projects/soky/soky-poster.webp",
          preview: { src: "/projects/soky/soky-preview.mp4" },
          width: 1280, height: 720,
          alt: "SOKY restaurant ordering experience.",
          unavailable: "The SOKY preview could not be loaded.",
        },
      },
      {
        id: "mojito",
        order: "02",
        name: "Mojito",
        category: "Cocktail landing page migration",
        summary:
          "I migrated the cocktail landing page from Vite/React to Next.js App Router and TypeScript, then adapted the GSAP behavior across screen sizes.",
        contributionLabel: "Contribution",
        contribution:
          "My work centered on code migration, TypeScript conversion, responsive GSAP timelines and navigation behavior.",
        statusLabel: "Project status",
        status:
          "Personal learning project based on GSAP Cocktails by JavaScript Mastery.",
        mediaPlacement: "copy-first",
        mediaCaption:
          "César's migration preview. Original concept and assets by JavaScript Mastery (Adrian Hajdin).",
        media: {
          kind: "image",
          src: "/projects/mojito/mojito-poster.webp",
          preview: { src: "/projects/mojito/mojito-preview.mp4" },
          width: 1280,
          height: 720,
          alt: "Mojito cocktail landing page with a dark background, a large title, lime and cocktail imagery.",
          unavailable: "The Mojito preview could not be loaded.",
        },
      },
    ],
  },
  es: {
    title: "PROYECTOS SELECCIONADOS",
    casePending: "Ficha del caso en preparación",
    projects: [
      {
        id: "soky",
        order: "01",
        name: "SOKY",
        category: "Prototipo de pedidos para restaurante",
        summary:
          "Experiencia de restaurante en desarrollo que busca llevar el menú de SOKY más allá de Instagram, desde explorar platos hasta preparar una solicitud por WhatsApp.",
        contributionLabel: "Aportación",
        contribution:
          "Dirección de producto, exploración visual y desarrollo frontend, con apoyo de IA para revisar e iterar.",
        statusLabel: "Estado del proyecto",
        status:
          "Las interfaces de cliente y administración son prototipos avanzados. La demo del frontend usa datos mock; el backend está en desarrollo.",
        mediaPlacement: "media-first",
        mediaCaption:
          "Vista previa de la experiencia de pedidos de SOKY.",
        media: {
          kind: "image",
          src: "/projects/soky/soky-poster.webp",
          preview: { src: "/projects/soky/soky-preview.mp4" },
          width: 1280, height: 720,
          alt: "Experiencia de pedidos del restaurante SOKY.",
          unavailable: "No se pudo cargar la vista previa de SOKY.",
        },
      },
      {
        id: "mojito",
        order: "02",
        name: "Mojito",
        category: "Migración de landing de cócteles",
        summary:
          "Migré la landing de cócteles de Vite/React a Next.js App Router y TypeScript, y adapté el comportamiento de GSAP a distintos tamaños de pantalla.",
        contributionLabel: "Aportación",
        contribution:
          "Mi trabajo se centró en migrar el código, convertirlo a TypeScript y adaptar secuencias GSAP y navegación.",
        statusLabel: "Estado del proyecto",
        status:
          "Proyecto personal de aprendizaje basado en GSAP Cocktails de JavaScript Mastery.",
        mediaPlacement: "copy-first",
        mediaCaption:
          "Vista de la migración de César. Concepto y recursos originales de JavaScript Mastery (Adrian Hajdin).",
        media: {
          kind: "image",
          src: "/projects/mojito/mojito-poster.webp",
          preview: { src: "/projects/mojito/mojito-preview.mp4" },
          width: 1280,
          height: 720,
          alt: "Landing de cócteles Mojito con fondo oscuro, título grande, lima e imágenes de cócteles.",
          unavailable: "No se pudo cargar la vista previa de Mojito.",
        },
      },
      
    ],
  },
} satisfies Record<Locale, SelectedWorkPreviewCopy>;
