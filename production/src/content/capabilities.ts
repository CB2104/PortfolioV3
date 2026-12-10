import type { CapabilityContent, LocalizedText } from "./types";

// Content Lock V1.0 — Engineering as a Discipline. EN is the editorial source.
export const dossierCopy = {
  sectionLabel: {
    en: "The Engineering Dossier",
    es: "El dossier de ingeniería"
  },
  heading: {
    en: "Engineering in practice.",
    es: "Ingeniería en la práctica."
  },
  intro: {
    en: "The principles, technical capabilities, and practical decisions behind the software I build.",
    es: "Los principios, las capacidades técnicas y las decisiones prácticas detrás del software que desarrollo."
  },
  metadata: {
    en: "PRINCIPLES / APPLICATION / EVOLUTION",
    es: "PRINCIPIOS / APLICACIÓN / EVOLUCIÓN"
  },
  knowledgeLabel: {
    en: "Technical Knowledge",
    es: "Conocimientos técnicos"
  },
  perspectiveLabel: {
    en: "Engineering Perspective",
    es: "Perspectiva de ingeniería"
  },
  competenciesLabel: {
    en: "Core Competencies",
    es: "Competencias clave"
  },
  technologiesLabel: {
    en: "Technologies & Tools",
    es: "Tecnologías y herramientas"
  },
  appliedLabel: {
    en: "Applied Engineering",
    es: "Ingeniería aplicada"
  },
  evidenceLabel: {
    en: "Primary Project Evidence",
    es: "Evidencia principal"
  },
  decisionLabel: {
    en: "Engineering Decision",
    es: "Decisión de ingeniería"
  },
  benefitLabel: {
    en: "Benefit",
    es: "Beneficio"
  },
  tradeOffLabel: {
    en: "Trade-off",
    es: "Contrapartida"
  },
  relatedLabel: {
    en: "Related Work",
    es: "Proyectos relacionados"
  },
  focusLabel: {
    en: "Engineering Focus",
    es: "Áreas de profundización"
  },
  figurePending: {
    en: "Interactive figure pending integration. Project evidence is available above.",
    es: "Figura interactiva pendiente de integración. La evidencia del proyecto está disponible arriba."
  },
  plannedLabel: {
    en: "Integration pending",
    es: "Integración pendiente"
  }
} satisfies Record<string, LocalizedText>;

export const dossierEditorialNote = {
  eyebrow: {
    en: "EDITORIAL NOTE / CONTINUOUS DEVELOPMENT",
    es: "NOTA EDITORIAL / DESARROLLO CONTINUO"
  },
  title: {
    en: "Understand more.\nBuild better.",
    es: "Comprender más.\nConstruir mejor."
  },
  description: {
    en: "I treat software engineering as a continuous discipline. Every project is an opportunity to question assumptions, deepen my understanding, and make better technical decisions.",
    es: "Entiendo la ingeniería de software como una disciplina en constante evolución. Cada proyecto es una oportunidad para cuestionar supuestos, profundizar mis conocimientos y tomar mejores decisiones técnicas."
  },
  closing: {
    en: "The goal is not to know more tools, but to know when, why, and how to use them.",
    es: "El objetivo no es conocer más herramientas, sino saber cuándo, por qué y cómo utilizarlas."
  },
  metadata: {
    en: "CURIOSITY / UNDERSTANDING / APPLICATION / REFINEMENT",
    es: "CURIOSIDAD / COMPRENSIÓN / APLICACIÓN / REFINAMIENTO"
  }
} satisfies Record<string, LocalizedText>;

export const capabilities = [
  {
    id: "product-interfaces",
    chapter: "01",
    title: {
      en: "Frontend & Product Engineering",
      es: "Frontend e ingeniería de producto"
    },
    headline: {
      en: "Complex logic. Simple experiences.",
      es: "Lógica compleja. Experiencias simples."
    },
    primaryStack: [
      "React",
      "Next.js",
      "TypeScript"
    ],
    figure: {
      kind: "interface-anatomy",
      reference: {
        en: "APPLICATION ANATOMY",
        es: "ANATOMÍA DE LA APLICACIÓN"
      },
      title: {
        en: "Interface Anatomy",
        es: "Anatomía de la interfaz"
      }
    },
    perspective: {
      en: "A good interface makes complex systems feel intuitive. I build around user needs, application behavior, and clear state ownership to turn product requirements into usable features.",
      es: "Una buena interfaz hace que los sistemas complejos resulten intuitivos. Desarrollo pensando en las necesidades del usuario, el comportamiento de la aplicación y una responsabilidad clara sobre el estado para transformar requisitos de producto en funcionalidades utilizables."
    },
    competencies: [
      {
        title: {
          en: "Interface Architecture",
          es: "Arquitectura de interfaces"
        },
        detail: {
          en: "Component composition, reusable hooks, typed interfaces, and server/client boundaries.",
          es: "Composición de componentes, hooks reutilizables, interfaces tipadas y límites entre servidor y cliente."
        }
      },
      {
        title: {
          en: "State & Data",
          es: "Estado y datos"
        },
        detail: {
          en: "State management, derived state, persistence, asynchronous queries, and caching.",
          es: "Gestión de estado, estado derivado, persistencia, consultas asíncronas y caché."
        }
      },
      {
        title: {
          en: "Product Experience",
          es: "Experiencia de producto"
        },
        detail: {
          en: "Responsive layouts, accessible interactions, forms, navigation, and feedback states.",
          es: "Diseños adaptables, interacciones accesibles, formularios, navegación y estados de respuesta."
        }
      }
    ],
    technologies: [
      "React",
      "Next.js",
      "TypeScript",
      "Zustand",
      "TanStack Query",
      "Tailwind CSS",
      "CSS Modules",
      "JavaScript",
      "HTML",
      "App Router"
    ],
    primaryEvidence: {
      projectId: "soky",
      label: {
        en: "SOKY — Product state and consistency",
        es: "SOKY — Estado y consistencia del producto"
      },
      detail: {
        en: "A restaurant web prototype that connects catalog data, persistent cart state, and order preparation through typed application boundaries.",
        es: "Prototipo web para un restaurante que conecta los datos del catálogo, el estado persistente del carrito y la preparación de pedidos mediante límites de aplicación tipados."
      },
      links: [
        {
          label: {
            en: "Inspect implementation",
            es: "Inspeccionar implementación"
          },
          href: "https://github.com/CB2104/soky-frontend-prototype/blob/main/src/contracts/api.ts"
        },
        {
          label: {
            en: "Source repository",
            es: "Repositorio de código"
          },
          href: "https://github.com/CB2104/soky-frontend-prototype"
        }
      ],
      status: {
        en: "FRONTEND PROTOTYPE / MOCK API",
        es: "PROTOTIPO FRONTEND / API MOCK"
      }
    },
    decision: {
      title: {
        en: "Decouple the frontend from backend availability.",
        es: "Desacoplar el frontend de la disponibilidad del backend."
      },
      description: {
      en: "In SOKY, I used a configurable API to build the catalog, persistent cart, and order preview before the backend was ready. The demo uses mock data, so its behavior needs to stay aligned with the API contract.",
      es: "En SOKY usé una API configurable para construir el catálogo, el carrito persistente y la vista previa del pedido mientras avanzaba el backend. La demo usa datos simulados, así que su comportamiento debe seguir el contrato de la API."
      },
      benefit: {
        en: "Independent development and predictable test scenarios.",
        es: "Desarrollo independiente y escenarios de prueba predecibles."
      },
      tradeOff: {
        en: "Mock behavior must remain aligned with the real API contract.",
        es: "El comportamiento de los mocks debe mantenerse alineado con el contrato de la API real."
      }
    },
    relatedWork: [
      {
        projectId: "teslo-shop",
        label: {
          en: "Teslo Shop",
          es: "Teslo Shop"
        },
        detail: {
          en: "URL-driven filtering and asynchronous state management.",
          es: "Filtrado mediante parámetros de URL y gestión de estado asíncrono."
        },
        links: [
          {
            label: {
              en: "Source repository",
              es: "Repositorio de código"
            },
            href: "https://github.com/CB2104/tesloShop"
          }
        ]
      }
    ],
    focus: {
      en: "Rendering strategies, state ownership, accessibility, and frontend performance.",
      es: "Estrategias de renderizado, responsabilidad sobre el estado, accesibilidad y rendimiento frontend."
    }
  },
  {
    id: "backend-data-systems",
    chapter: "02",
    title: {
      en: "Backend & Data Systems",
      es: "Backend y sistemas de datos"
    },
    headline: {
      en: "Complexity must earn its place.",
      es: "La complejidad debe justificar su lugar."
    },
    primaryStack: [
      "Node.js",
      "NestJS",
      "PostgreSQL"
    ],
    figure: {
      kind: "system-architecture",
      reference: {
        en: "REQUEST LIFECYCLE",
        es: "CICLO DE LA PETICIÓN"
      },
      title: {
        en: "System Architecture",
        es: "Arquitectura de sistemas"
      }
    },
    perspective: {
      en: "I favor architectures with clear responsibilities, explicit boundaries, and predictable behavior. Technical complexity should solve a real problem, not anticipate every possible one.",
      es: "Prefiero arquitecturas con responsabilidades claras, límites explícitos y comportamiento predecible. La complejidad técnica debe resolver un problema real, no anticipar todos los posibles."
    },
    competencies: [
      {
        title: {
          en: "Application Architecture",
          es: "Arquitectura de aplicaciones"
        },
        detail: {
          en: "Modular design, controllers, services, dependency injection, and separation of concerns.",
          es: "Diseño modular, controladores, servicios, inyección de dependencias y separación de responsabilidades."
        }
      },
      {
        title: {
          en: "Data Systems",
          es: "Sistemas de datos"
        },
        detail: {
          en: "Relational modeling, persistence, entity relationships, queries, and transactions.",
          es: "Modelado relacional, persistencia, relaciones entre entidades, consultas y transacciones."
        }
      },
      {
        title: {
          en: "Security & Validation",
          es: "Seguridad y validación"
        },
        detail: {
          en: "Authentication, role-based authorization, request validation, and error handling.",
          es: "Autenticación, autorización por roles, validación de peticiones y manejo de errores."
        }
      }
    ],
    technologies: [
      "Node.js",
      "NestJS",
      "PostgreSQL",
      "TypeORM",
      "JWT",
      "Docker",
      "SQL"
    ],
    primaryEvidence: {
      projectId: "teslo-backend",
      label: {
        en: "Teslo Backend — Transactional product management",
        es: "Teslo Backend — Gestión transaccional de productos"
      },
      detail: {
        en: "A modular NestJS practice project implementing product services, relational persistence, JWT authentication, and transactional updates.",
        es: "Proyecto de práctica modular con NestJS que implementa servicios de productos, persistencia relacional, autenticación JWT y actualizaciones transaccionales."
      },
      links: [
        {
          label: {
            en: "Inspect implementation",
            es: "Inspeccionar implementación"
          },
          href: "https://github.com/CB2104/teslobackend/blob/main/src/products/products.service.ts"
        },
        {
          label: {
            en: "Source repository",
            es: "Repositorio de código"
          },
          href: "https://github.com/CB2104/teslobackend"
        }
      ],
      status: {
        en: "BACKEND PRACTICE PROJECT",
        es: "PROYECTO DE PRÁCTICA BACKEND"
      }
    },
    decision: {
      title: {
        en: "Group related data changes into transactions.",
        es: "Agrupar cambios de datos relacionados en transacciones."
      },
      description: {
      en: "In Teslo Backend, a database transaction groups changes to a product and its images. If any write fails, the update rolls back as a unit. The service is responsible for closing the transaction on success and failure.",
      es: "En Teslo Backend, una transacción agrupa los cambios de un producto y sus imágenes. Si falla una escritura, se revierte toda la actualización. El servicio se encarga de cerrar la transacción tanto al completarla como al fallar."
      },
      benefit: {
        en: "Related database changes can be committed or rolled back together.",
        es: "Los cambios relacionados en la base de datos pueden confirmarse o revertirse juntos."
      },
      tradeOff: {
        en: "Transactions introduce additional lifecycle and error-handling responsibilities.",
        es: "Las transacciones introducen responsabilidades adicionales de ciclo de vida y manejo de errores."
      }
    },
    relatedWork: [
      {
        projectId: "fitness-tracker",
        label: {
          en: "Fitness Tracker",
          es: "Fitness Tracker"
        },
        detail: {
          en: "Content modeling and application services with Strapi.",
          es: "Modelado de contenido y servicios de aplicación con Strapi."
        },
        links: [
          {
            label: {
              en: "Source repository",
              es: "Repositorio de código"
            },
            href: "https://github.com/CB2104/FitnessTrackerPrototype"
          }
        ]
      }
    ],
    focus: {
      en: "Architectural boundaries, data consistency, application security, and production readiness.",
      es: "Límites arquitectónicos, consistencia de datos, seguridad de aplicaciones y preparación para producción."
    }
  },
  {
    id: "data-apis",
    chapter: "03",
    title: {
      en: "API & System Integration",
      es: "APIs e integración de sistemas"
    },
    headline: {
      en: "Connections need contracts.",
      es: "Las conexiones necesitan contratos."
    },
    primaryStack: [
      "REST",
      "Socket.IO",
      "Gemini API"
    ],
    figure: {
      kind: "connected-systems",
      reference: {
        en: "SERVICE INTEGRATION",
        es: "INTEGRACIÓN DE SERVICIOS"
      },
      title: {
        en: "Connected Systems",
        es: "Sistemas conectados"
      }
    },
    perspective: {
      en: "An integration is more than a successful request. Clear contracts, validated data, and predictable failure handling are essential to making independent systems work together.",
      es: "Una integración es más que una petición exitosa. Los contratos claros, los datos validados y el manejo predecible de fallos son esenciales para que sistemas independientes trabajen juntos."
    },
    competencies: [
      {
        title: {
          en: "API Communication",
          es: "Comunicación mediante APIs"
        },
        detail: {
          en: "REST APIs, asynchronous requests, typed responses, data mapping, and error handling.",
          es: "APIs REST, peticiones asíncronas, respuestas tipadas, transformación de datos y manejo de errores."
        }
      },
      {
        title: {
          en: "Event-Driven Communication",
          es: "Comunicación mediante eventos"
        },
        detail: {
          en: "WebSockets, event emission, connection lifecycle, and authenticated communication.",
          es: "WebSockets, emisión de eventos, ciclo de vida de conexiones y comunicación autenticada."
        }
      },
      {
        title: {
          en: "External Services",
          es: "Servicios externos"
        },
        detail: {
          en: "Third-party APIs, server-side credentials, structured responses, and data transformation.",
          es: "APIs de terceros, credenciales del lado del servidor, respuestas estructuradas y transformación de datos."
        }
      }
    ],
    technologies: [
      "REST",
      "Axios",
      "Fetch API",
      "OpenAPI",
      "Socket.IO",
      "Gemini API"
    ],
    primaryEvidence: {
      projectId: "fitness-tracker",
      label: {
        en: "Fitness Tracker — External AI integration",
        es: "Fitness Tracker — Integración de IA externa"
      },
      detail: {
        en: "A server-side Gemini integration that transforms food images into structured meal information and calorie estimates for a nutrition tracking workflow.",
        es: "Integración de Gemini en el servidor que transforma imágenes de alimentos en información estructurada y estimaciones de calorías para un flujo de seguimiento nutricional."
      },
      links: [
        {
          label: {
            en: "Inspect Gemini integration",
            es: "Inspeccionar integración de Gemini"
          },
          href: "https://github.com/CB2104/FitnessTrackerPrototype/blob/main/server/src/api/image-analysis/services/gemini.ts"
        },
        {
          label: {
            en: "Source repository",
            es: "Repositorio de código"
          },
          href: "https://github.com/CB2104/FitnessTrackerPrototype"
        }
      ],
      status: {
        en: "FULL-STACK PROTOTYPE",
        es: "PROTOTIPO FULL-STACK"
      }
    },
    decision: {
      title: {
        en: "Keep external service credentials on the server.",
        es: "Mantener las credenciales de servicios externos en el servidor."
      },
      description: {
      en: "The Fitness Tracker prototype sends food images to Gemini from the backend to produce calorie estimates. The API key stays on the server, where the service can handle provider failures and process the response before returning it to the interface.",
      es: "El prototipo Fitness Tracker envía imágenes de alimentos a Gemini desde el backend para obtener estimaciones de calorías. La clave queda en el servidor, donde el servicio puede gestionar fallos del proveedor y procesar la respuesta antes de enviarla a la interfaz."
      },
      benefit: {
        en: "Centralized integration logic and reduced exposure of service credentials.",
        es: "Lógica de integración centralizada y menor exposición de las credenciales del servicio."
      },
      tradeOff: {
        en: "The backend assumes responsibility for external API failures, response validation, and service availability.",
        es: "El backend asume la responsabilidad de gestionar fallos de la API externa, validar respuestas y afrontar la disponibilidad del servicio."
      }
    },
    relatedWork: [
      {
        projectId: "teslo-wss",
        label: {
          en: "Teslo WSS",
          es: "Teslo WSS"
        },
        detail: {
          en: "Event-driven messaging and connection management using Socket.IO.",
          es: "Mensajería mediante eventos y gestión de conexiones con Socket.IO."
        },
        links: [
          {
            label: {
              en: "Client",
              es: "Cliente"
            },
            href: "https://github.com/CB2104/teslowss"
          },
          {
            label: {
              en: "Backend gateway",
              es: "Gateway del backend"
            },
            href: "https://github.com/CB2104/teslobackend/blob/main/src/messages-ws/messages-ws.gateway.ts"
          }
        ]
      },
      {
        projectId: "soky",
        label: {
          en: "SOKY",
          es: "SOKY"
        },
        detail: {
          en: "Typed API contracts and configurable transport boundaries.",
          es: "Contratos de API tipados y fronteras de transporte configurables."
        },
        links: [
          {
            label: {
              en: "Source repository",
              es: "Repositorio de código"
            },
            href: "https://github.com/CB2104/soky-frontend-prototype"
          }
        ]
      }
    ],
    focus: {
      en: "Runtime validation, idempotency, failure recovery, and integration reliability.",
      es: "Validación en tiempo de ejecución, idempotencia, recuperación ante fallos y confiabilidad de las integraciones."
    }
  },
  {
    id: "motion-migration",
    chapter: "04",
    title: {
      en: "Motion & Creative Engineering",
      es: "Motion e ingeniería creativa"
    },
    headline: {
      en: "Expression through computation.",
      es: "Expresión a través del código."
    },
    primaryStack: [
      "GSAP",
      "Motion",
      "Creative coding"
    ],
    figure: {
      kind: "motion-study",
      reference: {
        en: "COMPUTATIONAL INTERACTION",
        es: "INTERACCIÓN COMPUTACIONAL"
      },
      title: {
        en: "Motion Study",
        es: "Estudio de movimiento"
      }
    },
    perspective: {
      en: "Motion is a functional layer of interface design. It communicates change, reinforces hierarchy, and gives digital experiences character without losing sight of usability or performance.",
      es: "El movimiento es una capa funcional del diseño de interfaces. Comunica cambios, refuerza la jerarquía y aporta carácter a las experiencias digitales sin perder de vista la usabilidad ni el rendimiento."
    },
    competencies: [
      {
        title: {
          en: "Motion Systems",
          es: "Sistemas de animación"
        },
        detail: {
          en: "Animation sequencing, typography, easing, scroll-driven transitions, and video synchronization.",
          es: "Secuencias de animación, tipografía, easing, transiciones guiadas por scroll y sincronización de vídeo."
        }
      },
      {
        title: {
          en: "Computational Interaction",
          es: "Interacción computacional"
        },
        detail: {
          en: "Particle behavior, interpolation, geometric transformations, and pointer-driven feedback.",
          es: "Comportamiento de partículas, interpolación, transformaciones geométricas y respuesta al puntero."
        }
      },
      {
        title: {
          en: "Responsible Motion",
          es: "Movimiento responsable"
        },
        detail: {
          en: "Animation lifecycle, responsive behavior, resource management, and reduced-motion alternatives.",
          es: "Ciclo de vida de animaciones, comportamiento adaptable, gestión de recursos y alternativas de movimiento reducido."
        }
      }
    ],
    technologies: [
      "GSAP",
      "Motion",
      "CSS",
      "SVG",
      "Web Workers",
      "Three.js",
      "WebGL"
    ],
    primaryEvidence: {
      projectId: "portfolio-v3",
      label: {
        en: "The Cesar Times — Computational interaction",
        es: "The Cesar Times — Interacción computacional"
      },
      detail: {
        en: "An interactive visual system exploring particle behavior, scene transitions, and real-time feedback within a web interface.",
        es: "Sistema visual interactivo que explora el comportamiento de partículas, las transiciones entre escenas y la respuesta en tiempo real dentro de una interfaz web."
      },
      links: [
        {
          label: {
            en: "Explore implementation",
            es: "Explorar implementación"
          },
          href: "#hero"
        }
      ],
      status: {
        en: "PORTFOLIO IMPLEMENTATION",
        es: "IMPLEMENTACIÓN DEL PORTAFOLIO"
      }
    },
    decision: {
      title: {
      en: "Keep the portrait legible through particle motion.",
      es: "Mantener legible el retrato durante el movimiento de las partículas."
      },
      description: {
      en: "I built the portfolio's Hero as three particle scenes. Interaction disperses the dots locally so the portrait remains recognizable. A static poster keeps the scene readable when motion is reduced or WebGL is unavailable.",
      es: "Construí el Hero del portafolio con tres escenas de partículas. La interacción dispersa los puntos de forma localizada para mantener reconocible el retrato. Una imagen estática conserva la escena con movimiento reducido o cuando WebGL no está disponible."
      },
      benefit: {
      en: "Visitors can interact without losing the subject of the scene.",
      es: "Se puede interactuar sin perder de vista la figura de la escena."
      },
      tradeOff: {
      en: "The particle behavior and the poster framing need to agree across screen sizes.",
      es: "El movimiento de las partículas y el encuadre de la imagen deben coincidir en distintos tamaños de pantalla."
      },
    },
    relatedWork: [
      {
        projectId: "mojito",
        label: {
          en: "Mojito — Motion & Migration",
          es: "Mojito — Motion y migración"
        },
        detail: {
          en: "A technical adaptation of a GSAP-driven experience to Next.js and TypeScript.",
          es: "Adaptación técnica de una experiencia animada con GSAP a Next.js y TypeScript."
        },
        links: [
          {
            label: {
              en: "Source repository",
              es: "Repositorio de código"
            },
            href: "https://github.com/CB2104/gsap-lading-migration"
          },
          {
            label: {
              en: "Technical reference",
              es: "Referencia técnica"
            },
            href: "https://github.com/CB2104/gsap-lading-migration/blob/main/src/app/components/Hero.tsx"
          }
        ],
        attribution: {
          en: "Original Mojito concept by JavaScript Mastery.",
          es: "Concepto original de Mojito por JavaScript Mastery."
        }
      }
    ],
    focus: {
      en: "Creative coding, computational graphics, rendering efficiency, and real-time interaction.",
      es: "Programación creativa, gráficos computacionales, eficiencia de renderizado e interacción en tiempo real."
    }
  },
  {
    id: "quality-delivery",
    chapter: "05",
    title: {
      en: "Quality & Software Delivery",
      es: "Calidad y entrega de software"
    },
    headline: {
      en: "Trust through verification.",
      es: "Confianza a través de la verificación."
    },
    primaryStack: [
      "Vitest",
      "Playwright",
      "Git"
    ],
    figure: {
      kind: "quality-gates",
      reference: {
        en: "QUALITY GATES",
        es: "CONTROLES DE CALIDAD"
      },
      title: {
        en: "Quality Gates",
        es: "Controles de calidad"
      }
    },
    perspective: {
      en: "Working software is only part of the equation. I bring a QA mindset to development by questioning assumptions, identifying failure conditions, and verifying behavior against explicit requirements.",
      es: "Que el software funcione es solo parte de la ecuación. Incorporo una mentalidad de QA al desarrollo: cuestiono supuestos, identifico condiciones de fallo y verifico el comportamiento frente a requisitos explícitos."
    },
    competencies: [
      {
        title: {
          en: "Software Verification",
          es: "Verificación de software"
        },
        detail: {
          en: "Unit testing, component testing, asynchronous behavior, edge cases, and regression checks.",
          es: "Pruebas unitarias y de componentes, comportamiento asíncrono, casos límite y comprobaciones de regresión."
        }
      },
      {
        title: {
          en: "Browser Quality",
          es: "Calidad en navegador"
        },
        detail: {
          en: "Responsive validation, accessibility checks, debugging, interaction testing, and performance analysis.",
          es: "Validación responsive, comprobaciones de accesibilidad, depuración, pruebas de interacción y análisis de rendimiento."
        }
      },
      {
        title: {
          en: "Engineering Workflows",
          es: "Flujos de ingeniería"
        },
        detail: {
          en: "Technical specifications, version control, incremental development, dependency management, and AI-assisted development with human oversight.",
          es: "Especificaciones técnicas, control de versiones, desarrollo incremental, gestión de dependencias y desarrollo asistido por IA con supervisión humana."
        }
      }
    ],
    technologies: [
      "Vitest",
      "Jest",
      "Playwright",
      "Lighthouse",
      "Git",
      "Docker",
      "Codex",
      "ESLint"
    ],
    primaryEvidence: {
      projectId: "soky",
      label: {
        en: "SOKY — Functional verification",
        es: "SOKY — Verificación funcional"
      },
      detail: {
        en: "A project-level verification suite covering application behavior, checkout flows, administrative functionality, and browser interactions.",
        es: "Conjunto de verificaciones del proyecto que abarca el comportamiento de la aplicación, los flujos de pedido, las funcionalidades administrativas y las interacciones en navegador."
      },
      links: [
        {
          label: {
            en: "Inspect test sources",
            es: "Inspeccionar código de pruebas"
          },
          href: "https://github.com/CB2104/soky-frontend-prototype/tree/main/tests"
        },
        {
          label: {
            en: "Verification scripts",
            es: "Scripts de verificación"
          },
          href: "https://github.com/CB2104/soky-frontend-prototype/blob/main/package.json"
        }
      ],
      status: {
        en: "AUTOMATED TEST IMPLEMENTATION",
        es: "IMPLEMENTACIÓN DE PRUEBAS AUTOMATIZADAS"
      }
    },
    decision: {
      title: {
        en: "Separate verification into explicit quality gates.",
        es: "Separar la verificación en controles de calidad explícitos."
      },
      description: {
      en: "In SOKY, I use focused checks for types, code style, application behavior, and browser flows. Keeping them separate helps me tell whether a failed checkout check points to state logic or to the interaction a customer sees.",
      es: "En SOKY uso comprobaciones específicas para tipos, estilo de código, comportamiento y flujos en navegador. Ejecutarlas por separado me ayuda a distinguir si un fallo al preparar un pedido viene de la lógica de estado o de la interacción que ve el cliente."
      },
      benefit: {
        en: "Different categories of problems can be identified through focused verification steps.",
        es: "Distintas categorías de problemas pueden identificarse mediante comprobaciones específicas."
      },
      tradeOff: {
        en: "Maintaining multiple verification layers requires additional configuration, execution time, and test maintenance.",
        es: "Mantener varias capas de verificación requiere configuración adicional, tiempo de ejecución y mantenimiento de pruebas."
      }
    },
    relatedWork: [
      {
        projectId: "portfolio-v3",
        label: {
          en: "The Cesar Times — Incremental engineering",
          es: "The Cesar Times — Ingeniería incremental"
        },
        detail: {
          en: "A development workflow guided by technical documentation, scoped changes, and explicit acceptance criteria.",
          es: "Flujo de desarrollo guiado por documentación técnica, cambios acotados y criterios explícitos de aceptación."
        },
        links: []
      }
    ],
    focus: {
      en: "Test strategy, continuous integration, performance regression detection, and reliable software delivery.",
      es: "Estrategia de pruebas, integración continua, detección de regresiones de rendimiento y entrega confiable de software."
    }
  }
] as const satisfies readonly CapabilityContent[];
