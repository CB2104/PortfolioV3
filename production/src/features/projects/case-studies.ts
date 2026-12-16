import type { Locale } from "@/i18n";
import type { ProjectSlug } from "./project-preview-copy";

type CaseStudyCopy = Readonly<{
  intent: string;
  roleLabel: string;
  context: string;
  contribution: string;
  scope: Readonly<{ built: readonly string[]; notBuilt: readonly string[] }>;
  decisions: readonly Readonly<{ title: string; description: string; tradeoff?: string }>[];
  evidence: string;
  repositoryLabel: string;
  posterCaption: string;
  status: string;
  credits: string;
  creditLink?: Readonly<{ label: string; href: string }>;
}>;

const mojitoOriginal = "https://github.com/adrianhajdin/gsap_cocktails";

export const caseStudies: Readonly<Partial<Record<string, Readonly<Record<Locale, CaseStudyCopy>>>>> = {
  soky: {
    en: {
      intent: "Let customers see and choose dishes before they message the restaurant on WhatsApp.",
      roleLabel: "Order-flow design · Frontend (built with Codex)",
      context: "I order from SOKY regularly. I’d see the dishes on Instagram, then message the restaurant on WhatsApp and get a long menu image with names and prices. A few combos had photos. For most dishes, I had a hard time picturing what I’d get.",
      contribution: "I proposed a web menu so customers could choose before messaging the restaurant. I designed the ordering flow, built most of the React and Next.js frontend with support from Codex, and presented the prototype to the SOKY team.",
      scope: {
        built: [
          "Menu grouped by category",
          "Dish panel over the catalog, with photo and what’s included",
          "Cart with quantity controls, notes and an amount summary",
          "Pickup or delivery choice",
          "Copyable WhatsApp message draft",
          "Admin prototype for editing drafts (test data)",
        ],
        notBuilt: [
          "Sending the WhatsApp message — it stays closed in the demo flow",
          "NestJS business API and PostgreSQL integration — outside the flow shown",
        ],
      },
      decisions: [
        { title: "Browse by category", description: "I grouped the menu so customers looking for rolls, starters, or combos could jump straight to that part of the catalog." },
        { title: "Open a dish without leaving the menu", description: "A name and price left me with questions about what I’d get. I put the photo and a description of what’s included in a panel over the catalog so customers could close it and keep browsing." },
        { title: "Review the order in the cart", description: "I put quantity controls and notes next to each item and collected the amounts in a summary. Customers can also choose pickup or delivery before preparing the message." },
        { title: "Preview the WhatsApp message", description: "I kept WhatsApp as the intended channel and gave customers a chance to check what they’d send. The demo ends with a copyable draft showing the items, quantities, and amounts. WhatsApp stays closed in this flow." },
      ],
      evidence: "The frontend source contains the catalog, cart and checkout preview. In demo mode, the mock API returns the draft with an empty WhatsApp URL, and the cart shows the copy action and confirms that no message was sent.",
      repositoryLabel: "View the SOKY frontend source",
      posterCaption: "Home screen of the SOKY storefront prototype.",
      status: "The storefront uses sample data and a mock API in Next.js. An admin prototype supports draft editing and previews with test data. Integration with a NestJS business API and PostgreSQL is outside the flow shown here.",
      credits: "An independent project by César Bastidas for SOKY Sushi, developed with support from Codex. SOKY is the restaurant’s brand.",
    },
    es: {
      intent: "Que los clientes vean y elijan platos antes de escribir al restaurante por WhatsApp.",
      roleLabel: "Diseño del flujo de pedido · Frontend (con apoyo de Codex)",
      context: "Soy cliente habitual de SOKY. Veía sus platos en Instagram y, cuando quería pedir, les escribía por WhatsApp y recibía una imagen larga con nombres y precios. Algunos combos tenían fotos. Para la mayoría de los platos, me costaba imaginar qué iba a pedir.",
      contribution: "Propuse un menú web para que los clientes pudieran elegir antes de escribir al restaurante. Definí el recorrido de pedido, desarrollé la mayor parte del frontend con React y Next.js con apoyo de Codex y presenté el prototipo al equipo de SOKY.",
      scope: {
        built: [
          "Menú agrupado por categorías",
          "Panel de plato sobre el catálogo, con foto y composición",
          "Carrito con cantidades, notas y resumen de importes",
          "Elección entre retiro y entrega",
          "Borrador del mensaje de WhatsApp que se puede copiar",
          "Prototipo de administración para editar borradores (datos de prueba)",
        ],
        notBuilt: [
          "Envío del mensaje por WhatsApp — permanece cerrado en la demo",
          "Integración con una API de negocio en NestJS y PostgreSQL — fuera del recorrido mostrado",
        ],
      },
      decisions: [
        { title: "Explorar por categorías", description: "Agrupé el menú para que quien busca rolls, entradas o combos pueda ir directamente a esa parte del catálogo." },
        { title: "Abrir un plato sin salir del menú", description: "El nombre y el precio me dejaban dudas sobre qué iba a pedir. Puse una foto y la composición del plato en un panel sobre el catálogo, de modo que se pueda cerrar y seguir explorando." },
        { title: "Revisar el pedido en el carrito", description: "Puse los controles de cantidad y las notas junto a cada producto y reuní los importes en un resumen. Antes de preparar el mensaje también se puede elegir entre retiro y entrega." },
        { title: "Revisar el mensaje para WhatsApp", description: "Mantuve WhatsApp como canal previsto y di al cliente la oportunidad de revisar lo que enviaría. La demo termina con un borrador que se puede copiar y muestra los productos, las cantidades y los importes. En ese recorrido, WhatsApp permanece cerrado." },
      ],
      evidence: "El código del frontend incluye el catálogo, el carrito y la vista previa del pedido. En modo demo, la API simulada devuelve el borrador con la URL de WhatsApp vacía, y el carrito ofrece copiar el texto y confirma que no se envió ningún mensaje.",
      repositoryLabel: "Ver el código del frontend de SOKY",
      posterCaption: "Pantalla de inicio del prototipo de tienda de SOKY.",
      status: "La tienda usa datos de ejemplo y una API simulada en Next.js. Un prototipo de administración permite editar borradores y previsualizar contenido con datos de prueba. La integración con una API de negocio en NestJS y PostgreSQL queda fuera del recorrido mostrado.",
      credits: "Proyecto independiente de César Bastidas para SOKY Sushi, desarrollado con apoyo de Codex. SOKY es la marca del restaurante.",
    },
  },
  mojito: {
    en: {
      intent: "Study what happens to a scroll-driven interface when its React code moves from Vite and JavaScript to Next.js App Router and TypeScript.",
      roleLabel: "Migration · TypeScript · GSAP interactions",
      context: "Mojito is my adaptation of Velvet Pour, the cocktail landing page from JavaScript Mastery’s GSAP Cocktails tutorial. I used the existing design to study what happens to a scroll-driven interface when its React code moves from Vite and JavaScript to Next.js App Router and TypeScript.",
      contribution: "I moved the page to the App Router, converted the React components to TypeScript, and collected GSAP plugin setup in a shared module. In the browser-side components, I adapted the opening video, section links, and cocktail carousel.",
      scope: {
        built: [
          "Page moved to the App Router",
          "React components converted to TypeScript",
          "GSAP plugin setup collected in one shared module",
          "Opening video, section links and cocktail carousel adapted",
        ],
        notBuilt: [
          "Original concept, design and assets — created by JavaScript Mastery",
          "Real content — cocktail copy and contact details are sample data",
        ],
      },
      decisions: [
        { title: "Set different scroll ranges for the opening video", description: "I replaced the React media-query hook with GSAP matchMedia and configured separate ScrollTrigger ranges for narrow and wide screens. On narrow screens, the pinned video releases based on the position of the next content section." },
        { title: "Make room for the fixed navigation", description: "I kept anchor links and measured the navigation bar so each destination would land below it. When the system requests reduced motion, the link jumps straight to the section." },
        { title: "Match each carousel transition to its direction", description: "I set the drink image to enter from the side indicated by the previous or next control. I scoped the animation to the menu and reset it when the selection changes, and used aria-current to mark the active drink." },
      ],
      evidence: "The migration source shows the two video timelines in Hero, the anchor offset in ScrollLink, and the direction-aware transitions in Menu. The opening screen above shows the tutorial’s visual composition in the migrated page.",
      repositoryLabel: "View the Mojito migration source",
      posterCaption: "Opening screen of the migrated Velvet Pour page.",
      status: "This is a personal learning project. It’s a static frontend with sample cocktail copy and contact details. The reduced-motion behavior described here applies to the section links.",
      credits: "JavaScript Mastery (Adrian Hajdin) created the original concept, design and assets for GSAP Cocktails. César Bastidas implemented the Next.js and TypeScript migration and the interaction changes described here.",
      creditLink: { label: "View the original GSAP Cocktails project", href: mojitoOriginal },
    },
    es: {
      intent: "Estudiar cómo se adapta una interfaz animada con el desplazamiento al pasar su código de React, Vite y JavaScript a Next.js App Router y TypeScript.",
      roleLabel: "Migración · TypeScript · Interacciones con GSAP",
      context: "Mojito es mi adaptación de Velvet Pour, la página de cócteles del tutorial GSAP Cocktails de JavaScript Mastery. Partí del diseño existente para estudiar cómo adaptar una interfaz animada con el desplazamiento al pasar su código de React, Vite y JavaScript a Next.js App Router y TypeScript.",
      contribution: "Trasladé la página al App Router, convertí los componentes de React a TypeScript y reuní la configuración de los plugins de GSAP en un módulo compartido. En los componentes que se ejecutan en el navegador, adapté el vídeo de apertura, los enlaces entre secciones y el carrusel de cócteles.",
      scope: {
        built: [
          "Página trasladada al App Router",
          "Componentes de React convertidos a TypeScript",
          "Configuración de plugins de GSAP en un módulo compartido",
          "Vídeo de apertura, enlaces entre secciones y carrusel de cócteles adaptados",
        ],
        notBuilt: [
          "Concepto, diseño y recursos originales — creados por JavaScript Mastery",
          "Contenido real — los textos de cócteles y los datos de contacto son de ejemplo",
        ],
      },
      decisions: [
        { title: "Ajustar el desplazamiento del vídeo de apertura", description: "Reemplacé el hook de media queries de React por GSAP matchMedia y configuré tramos distintos de ScrollTrigger para pantallas estrechas y anchas. En pantallas estrechas, la posición de la siguiente sección determina cuándo se libera el vídeo fijado." },
        { title: "Dejar espacio para la navegación fija", description: "Conservé los enlaces de ancla y medí la altura de la barra para que el destino quede debajo de ella. Si el sistema indica una preferencia por movimiento reducido, el enlace salta directamente a la sección." },
        { title: "Dar dirección a las transiciones del carrusel", description: "Hice que la imagen de la bebida entre desde el lado indicado por el control de anterior o siguiente. Limité la animación al menú, la reinicié al cambiar de selección y usé aria-current para identificar el cóctel activo." },
      ],
      evidence: "El código de la migración muestra las dos secuencias de vídeo en Hero, el ajuste de los enlaces en ScrollLink y las transiciones según la dirección en Menu. La pantalla de apertura que se muestra arriba conserva la composición visual del tutorial.",
      repositoryLabel: "Ver el código de la migración de Mojito",
      posterCaption: "Pantalla de apertura de la versión migrada de Velvet Pour.",
      status: "Es un proyecto personal de aprendizaje. La página es un frontend estático con textos de cócteles y datos de contacto de ejemplo. El comportamiento de movimiento reducido descrito aquí se aplica a los enlaces entre secciones.",
      credits: "JavaScript Mastery (Adrian Hajdin) creó el concepto, el diseño y los recursos originales de GSAP Cocktails. César Bastidas implementó la migración a Next.js y TypeScript y los cambios de interacción que se describen en este caso.",
      creditLink: { label: "Ver el proyecto original GSAP Cocktails", href: mojitoOriginal },
    },
  },
} satisfies Record<ProjectSlug, Record<Locale, CaseStudyCopy>>;
