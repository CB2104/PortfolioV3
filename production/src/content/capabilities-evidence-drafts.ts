import type { CapabilityEvidence, LocalizedText } from "./types";

// Historical copy only. Do not render as verified evidence of the new dossier.
type LegacyCapabilityDraft = Readonly<{
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  technologies: readonly string[];
  evidence: readonly CapabilityEvidence[];
}>;

type SokyTransferCopy = Readonly<{
  title: LocalizedText;
  decision: LocalizedText;
  exampleLabel: LocalizedText;
  flowLabel: LocalizedText;
  cartLabel: LocalizedText;
  draftLabel: LocalizedText;
  product: LocalizedText;
  quantity: string;
}>;

export const sokyTransferCopy = {
  title: {
    es: "Del carrito al borrador de WhatsApp",
    en: "From cart to WhatsApp draft",
  },
  decision: {
    es: "Preservé el producto y la cantidad en un borrador que el cliente puede revisar.",
    en: "I preserved the product and quantity in a draft the customer can review.",
  },
  exampleLabel: {
    es: "Ejemplo ilustrativo · sin envío real",
    en: "Illustrative example · no real message is sent",
  },
  flowLabel: {
    es: "Contenido del carrito y del borrador",
    en: "Cart and draft contents",
  },
  cartLabel: { es: "Carrito", en: "Cart" },
  draftLabel: { es: "Borrador de WhatsApp", en: "WhatsApp draft" },
  product: { es: "Roll de salmón", en: "Salmon roll" },
  quantity: "1",
} satisfies SokyTransferCopy;

export const legacyCapabilityDrafts = [
  {
    id: "product-interfaces",
    title: {
      es: "Interfaces y flujos",
      en: "Interfaces and workflows",
    },
    description: {
      es: "Construí el menú adaptable y el carrito de SOKY para preparar una solicitud por WhatsApp.",
      en: "I built SOKY’s responsive menu and cart to prepare a request through WhatsApp.",
    },
    technologies: ["Next.js", "React", "TypeScript", "Zustand"],
    evidence: [
      {
        projectId: "soky",
        label: {
          es: "SOKY",
          en: "SOKY",
        },
        detail: {
          es: "Las interfaces de cliente y administración son prototipos avanzados; la demo usa datos mock y el backend NestJS sigue en desarrollo. La disponibilidad y el pago se confirman por WhatsApp; no se ha verificado una integración con una API de negocio real.",
          en: "The customer and admin interfaces are advanced prototypes; the demo uses mock data and the NestJS backend is in development. Availability and payment are confirmed through WhatsApp; integration with a real business API has not been verified.",
        },
      },
    ],
  },
  {
    id: "motion-migration",
    title: {
      es: "Animación y migración",
      en: "Motion and migration",
    },
    description: {
      es: "Migré a Next.js App Router y TypeScript una landing hecha con Vite, React y JavaScript, adaptando las animaciones GSAP a escritorio y móvil.",
      en: "I migrated a Vite, React and JavaScript landing to Next.js App Router and TypeScript, adapting its GSAP animations for desktop and mobile.",
    },
    technologies: ["Next.js", "React", "TypeScript", "GSAP"],
    evidence: [
      {
        projectId: "mojito",
        label: {
          es: "Mojito",
          en: "Mojito",
        },
        detail: {
          es: "Adaptación de aprendizaje. Concepto visual y recursos originales de JavaScript Mastery (Adrian Hajdin).",
          en: "Learning adaptation. Original visual concept and assets by JavaScript Mastery (Adrian Hajdin).",
        },
      },
    ],
  },
  {
    id: "data-apis",
    title: {
      es: "Datos y APIs",
      en: "Data and APIs",
    },
    description: {
      es: "La demo frontend de SOKY usa datos y API mock. El backend NestJS sigue en desarrollo; no se ha verificado una integración con una API de negocio real.",
      en: "SOKY’s frontend demo uses mock data and APIs. Its NestJS backend is still in development; integration with a real business API has not been verified.",
    },
    technologies: ["Next.js", "API mocks", "NestJS"],
    evidence: [
      {
        projectId: "soky",
        label: {
          es: "SOKY",
          en: "SOKY",
        },
        detail: {
          es: "La evidencia cubre el prototipo frontend y una base inicial de NestJS; no acredita un backend completo ni una integración con una API de negocio real.",
          en: "Evidence covers the frontend prototype and an early NestJS foundation; it does not demonstrate a complete backend or a real business API integration.",
        },
      },
    ],
  },
] satisfies readonly LegacyCapabilityDraft[];
