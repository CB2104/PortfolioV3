import type { Locale } from "@/i18n";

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
  projects: readonly ProjectPreview[];
}>;

export const selectedWorkPreviewCopy = {
  en: {
    title: "Selected work",
    projects: [
      {
        id: "soky",
        order: "01",
        name: "SOKY",
        category: "Restaurant ordering prototype",
        summary:
          "An online menu for browsing SOKY’s dishes and drafting an order message for WhatsApp.",
        contributionLabel: "Contribution",
        contribution:
          "I designed the order flow and built most of the frontend with support from Codex.",
        statusLabel: "Project status",
        status:
          "Storefront and admin prototypes use mock data. Backend in development.",
        mediaPlacement: "media-first",
        mediaCaption:
          "SOKY’s homepage carousel.",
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
          "A migration of the Velvet Pour cocktail landing page from Vite to Next.js App Router and TypeScript.",
        contributionLabel: "Contribution",
        contribution:
          "I converted the React components to TypeScript and adapted the GSAP timelines, section links and cocktail carousel.",
        statusLabel: "Project status",
        status:
          "Personal learning project based on GSAP Cocktails by JavaScript Mastery.",
        mediaPlacement: "copy-first",
        mediaCaption:
          "Video and image reveals on scroll. Original concept and assets by JavaScript Mastery (Adrian Hajdin).",
        media: {
          kind: "image",
          src: "/projects/mojito/mojito-poster.webp",
          preview: { src: "/projects/mojito/mojito-preview.mp4" },
          width: 1280,
          height: 720,
          alt: "Velvet Pour’s dark opening section with a cocktail glass, lime and drink menu.",
          unavailable: "The Mojito preview could not be loaded.",
        },
      },
    ],
  },
  es: {
    title: "Proyectos seleccionados",
    projects: [
      {
        id: "soky",
        order: "01",
        name: "SOKY",
        category: "Prototipo de pedidos para restaurante",
        summary:
          "Un menú web para explorar platos y preparar un mensaje de pedido para WhatsApp.",
        contributionLabel: "Aportación",
        contribution:
          "Diseñé el flujo de pedido y desarrollé la mayor parte del frontend con apoyo de Codex.",
        statusLabel: "Estado del proyecto",
        status:
          "Tienda y panel de administración en prototipo, con datos simulados. Backend en desarrollo.",
        mediaPlacement: "media-first",
        mediaCaption:
          "Carrusel de la portada de SOKY.",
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
          "Migración de la página de cócteles Velvet Pour de Vite a Next.js App Router y TypeScript.",
        contributionLabel: "Aportación",
        contribution:
          "Convertí los componentes de React a TypeScript y adapté las secuencias de GSAP, los enlaces entre secciones y el carrusel de cócteles.",
        statusLabel: "Estado del proyecto",
        status:
          "Proyecto personal de aprendizaje basado en GSAP Cocktails de JavaScript Mastery.",
        mediaPlacement: "copy-first",
        mediaCaption:
          "Vídeo y aparición de imágenes al desplazarse. Concepto y recursos originales de JavaScript Mastery (Adrian Hajdin).",
        media: {
          kind: "image",
          src: "/projects/mojito/mojito-poster.webp",
          preview: { src: "/projects/mojito/mojito-preview.mp4" },
          width: 1280,
          height: 720,
          alt: "Portada oscura de Velvet Pour con una copa, lima y carta de bebidas.",
          unavailable: "No se pudo cargar la vista previa de Mojito.",
        },
      },
    ],
  },
} satisfies Record<Locale, SelectedWorkPreviewCopy>;
