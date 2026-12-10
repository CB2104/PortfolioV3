import type { Locale } from "@/i18n";

type AboutStoryChapter = {
  id: "origin" | "intention" | "practice";
  label: string;
  title: string;
  description: string;
};

export type AboutCopy = {
  title: string;
  lead: string;
  story: {
    title: string;
    eyebrow: string;
    figure: string;
    resumeLabel: string;
    viewResume: string;
    downloadResume: string;
    newTab: string;
    chapter: string;
    scrollHint: string;

    continueToContact: string;
    chapters: readonly [AboutStoryChapter, AboutStoryChapter, AboutStoryChapter];
  };
};

type HomePreviewCopy = {
  notice: string;
  navigation: {
    work: string;
    about: string;
    contact: string;
  };
  hero: {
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
      lead: "I'm a full-stack developer with a frontend focus and a curiosity for how people experience technology.",
      story: {
        title: "Human by design.", eyebrow: "Interactive profile", figure: "Dot-matrix portrait",
        resumeLabel: "Professional profile", viewResume: "View résumé", downloadResume: "Download résumé (PDF)", newTab: "opens in a new tab",
        chapter: "Chapter", scrollHint: "Scroll to explore", continueToContact: "Next — Contact",

        chapters: [
          { id: "origin", label: "Origin", title: "Curiosity came first.", description: "While studying medicine, I built interactive flashcards to review procedures and medications. Solving a need of my own showed me what software could do." },
          { id: "intention", label: "Intention", title: "Understand before building.", description: "Before writing code, I try to understand what people need to accomplish. I build interfaces that make complex tasks clearer without adding unnecessary friction." },
          { id: "practice", label: "Practice", title: "Build. Learn. Refine.", description: "I turn ideas into working software, share early versions and learn through feedback. When I get stuck, I communicate what I've tried and use what I learn to improve." },
        ],
      },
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
      title: "Sobre mí",
      lead: "Soy desarrollador fullstack con foco en frontend y curiosidad por cómo las personas interactúan con la tecnología.",
      story: {
        title: "Humano por diseño.", eyebrow: "Perfil interactivo", figure: "Retrato dot-matrix",
        resumeLabel: "Perfil profesional", viewResume: "Ver currículum", downloadResume: "Descargar CV (PDF)", newTab: "abre en una pestaña nueva",
        chapter: "Capítulo", scrollHint: "Desplázate para explorar", continueToContact: "Siguiente — Contacto",

        chapters: [
          { id: "origin", label: "Origen", title: "La curiosidad fue el comienzo.", description: "Mientras estudiaba Medicina, creé tarjetas interactivas para repasar procedimientos y medicamentos. Resolver una necesidad propia me mostró el potencial del software." },
          { id: "intention", label: "Intención", title: "Entender antes de construir.", description: "Antes de escribir código, busco comprender qué necesitan hacer las personas. Construyo interfaces que simplifican tareas complejas sin añadir fricción innecesaria." },
          { id: "practice", label: "Práctica", title: "Construir. Aprender. Mejorar.", description: "Transformo ideas en software funcional, comparto versiones tempranas y aprendo del feedback. Cuando encuentro dificultades, comunico lo que he intentado y aprovecho lo aprendido para mejorar." },
        ],
      },
    },
    motionPreference: {
      label: "Movimiento",
      system: "Sistema",
      reduce: "Reducido",
      full: "Completo",
    },
  },
} satisfies Record<Locale, HomePreviewCopy>;
