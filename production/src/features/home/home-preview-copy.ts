import type { Locale } from "../../i18n/locales";

export type AboutCopy = {
  title: string;
  lead: string;
  paragraphs: readonly [string, string, string];
};

type HomePreviewCopy = {
  notice: string;
  navigation: {
    work: string;
    about: string;
    contact: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    description: string;
    scene02: {
      title: string;
      description: string;
    };
    scene03: {
      title: string;
      description: string;
    };
    controls: {
      fallback: string;
      reducedMotion: string;
      previousScene: string;
      nextScene: string;
      navigation: string;
      sceneNames: readonly [string, string, string];
    };
    workCta: string;
    contactCta: string;
  };
  capabilities: {
    title: string;
  };
  about: AboutCopy;
  faq: {
    title: string;
    items: { id: string; question: string; answer: string }[];
  };
  contact: {
    title: string;
    description: string;
  };
  motionPreference: {
    label: string;
    system: string;
    reduce: string;
    full: string;
  };
};

export const homePreviewCopy = {
  en: {
    notice: "PortfolioV3",
    navigation: {
      work: "Selected work",
      about: "About",
      contact: "Contact",
    },
    hero: {
      eyebrow: "Lorem ipsum",
      title: "Beyond the interface.",
      description:
        "I'm a full-stack developer building web applications with TypeScript, React, and Node.js, with a product mindset.",
      scene02: {
        title: "From problem to product.",
        description:
          "I focus on understanding problems, building functional solutions, and refining the experience through iteration.",
      },
      scene03: {
        title: "The decisions behind the product.",
        description:
          "Explore SOKY and Mojito to see the decisions behind each project.",
      },
      controls: {
        fallback: "Animation unavailable. The static poster is shown.",
        reducedMotion: "Static scene shown because reduced motion is enabled.",
        previousScene: "Previous scene",
        nextScene: "Next scene",
        navigation: "Hero scene controls",
        sceneNames: ["Perspective", "Engineering", "Product"],
      },
      workCta: "Explore projects",
      contactCta: "Contact",
    },
    capabilities: {
      title: "Capabilities",
    },
    about: {
      title: "About",
      // English translation is a draft awaiting César's review.
      lead: "I’m a full-stack developer with a focus on frontend development.",
      paragraphs: [
        "I work with React, Next.js, and TypeScript. In my NestJS projects, I’ve built APIs with data validation, authentication, and permissions, and used TypeORM to model relationships in PostgreSQL.",
        "When I was studying medicine, I made interactive flashcards to review procedures and medications. I liked being able to adapt them to the way I studied. That idea still guides how I design interfaces. I start by understanding what the person using them needs to do.",
        "On a remote team, I like to share an early version that others can try. When I get stuck, I explain what’s going wrong and what I’ve tried so we can decide together how to move forward.",
      ],
    },
    faq: {
      title: "FAQ",
      items: [
        {
          id: "faq-1",
          question: "Lorem ipsum dolor sit amet?",
          answer: "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
        },
        {
          id: "faq-2",
          question: "Lorem ipsum consectetur?",
          answer: "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
        },
      ],
    },
    contact: {
      title: "Contact",
      description: "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
    },
    motionPreference: {
      label: "Motion",
      system: "System",
      reduce: "Reduced",
      full: "Full",
    },
  },
  es: {
    notice: "PortfolioV3",
    navigation: {
      work: "Proyectos",
      about: "Sobre mí",
      contact: "Contacto",
    },
    hero: {
      eyebrow: "Lorem ipsum",
      title: "Más allá de la interfaz.",
      description:
        "Soy desarrollador fullstack y construyo aplicaciones web con TypeScript, React y Node.js, con un enfoque de producto.",
      scene02: {
        title: "Del problema al producto.",
        description:
          "Me enfoco en entender problemas, construir soluciones funcionales y refinar la experiencia mediante la iteración.",
      },
      scene03: {
        title: "Las decisiones detrás del producto.",
        description:
          "Explora SOKY y Mojito para conocer las decisiones detrás de cada proyecto.",
      },
      controls: {
        fallback: "Animación no disponible. Se muestra el póster estático.",
        reducedMotion: "Escena estática porque está activada la reducción de movimiento.",
        previousScene: "Escena anterior",
        nextScene: "Escena siguiente",
        navigation: "Controles de escenas del Hero",
        sceneNames: ["Perspectiva", "Ingeniería", "Producto"],
      },
      workCta: "Ver proyectos",
      contactCta: "Contacto",
    },
    capabilities: {
      title: "CAPACIDADES",
    },
    about: {
      title: "SOBRE Mí",
      lead: "Soy desarrollador fullstack con foco en frontend.",
      paragraphs: [
        "Trabajo con React, Next.js y TypeScript. En mis proyectos con NestJS he construido APIs con validación de datos, autenticación y permisos, y he modelado relaciones en PostgreSQL con TypeORM.",
        "Cuando estudiaba Medicina, hacía tarjetas interactivas para repasar procedimientos y medicamentos. Me gustaba adaptarlas a mi forma de estudiar. Esa idea sigue guiando cómo diseño interfaces: empiezo por entender qué necesita hacer quien las va a usar.",
        "En un equipo remoto, me gusta compartir pronto una versión que los demás puedan probar. Si algo se traba, explico qué falla y qué he probado para que podamos decidir juntos cómo seguir.",
      ],
    },
    faq: {
      title: "Preguntas frecuentes",
      items: [
        {
          id: "faq-1",
          question: "Lorem ipsum dolor sit amet?",
          answer: "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
        },
        {
          id: "faq-2",
          question: "Lorem ipsum consectetur?",
          answer: "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
        },
      ],
    },
    contact: {
      title: "Contacto",
      description: "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
    },
    motionPreference: {
      label: "Movimiento",
      system: "Sistema",
      reduce: "Reducido",
      full: "Completo",
    },
  },
} satisfies Record<Locale, HomePreviewCopy>;
