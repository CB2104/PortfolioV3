import { homeHref, projectsHref } from "@/i18n";
import type { Locale } from "@/i18n";

export type SitePage = "home" | "projects";
export type NavigationLabels = {
  work: string;
  expertise: string;
  about: string;
  contact: string;
};

export type NavigationLink = {
  href: string;
  label: string;
  current?: boolean;
};

export type NavigationGroup = {
  id: "global" | "chapters" | "home-shortcuts";
  label: string;
  links: readonly NavigationLink[];
};

const navigationCopy = {
  en: {
    home: "Home", projects: "Projects", welcome: "Welcome",
    archive: "Archive", projectIndex: "Project index", global: "Explore",
    chapters: "On this page", homeShortcuts: "From Home",
  },
  es: {
    home: "Inicio", projects: "Proyectos", welcome: "Bienvenida",
    archive: "Archivo", projectIndex: "Índice", global: "Explorar",
    chapters: "En esta página", homeShortcuts: "En Inicio",
  },
} as const;

export function createSiteNavigation(locale: Locale, page: SitePage, labels: NavigationLabels) {
  const copy = navigationCopy[locale];
  const home = homeHref(locale);
  const projects = projectsHref(locale);
  const sharedHomeChapters = [
    { id: "capabilities", label: labels.expertise },
    { id: "about", label: labels.about },
    { id: "contact", label: labels.contact },
  ] as const;
  const chapters = page === "home" ? [
    { id: "hero", label: copy.welcome },
    { id: "work", label: labels.work },
    ...sharedHomeChapters,
  ] : [
    { id: "archive-intro", label: copy.archive },
    { id: "archive-index", label: copy.projectIndex },
  ];
  const global: NavigationGroup = {
    id: "global", label: copy.global,
    links: [
      { href: home, label: copy.home, current: page === "home" },
      { href: projects, label: copy.projects, current: page === "projects" },
    ],
  };
  const local: NavigationGroup = {
    id: "chapters", label: copy.chapters,
    links: chapters.map(({ id, label }) => ({
      href: `#${id}`,
      // Distinguish the Spanish Home section from the Projects archive.
      label: locale === "es" && id === "work" ? "Destacados" : label,
    })),
  };
  const homeShortcuts: NavigationGroup[] = page === "projects" ? [{
    id: "home-shortcuts", label: copy.homeShortcuts,
    links: sharedHomeChapters.map(({ id, label }) => ({ href: `${home}#${id}`, label })),
  }] : [];

  // The desktop header stays compact; the leading section is available from
  // the mobile index and the page-level link. Keep the rail's labels intact.
  const desktopGroups: readonly NavigationGroup[] = [
    global, { ...local, links: local.links.slice(1) }, ...homeShortcuts,
  ];
  const mobileGroups: readonly NavigationGroup[] = [global, local, ...homeShortcuts];

  return { chapters, desktopGroups, mobileGroups, home, alternateLocaleHref:
    page === "home" ? homeHref(locale === "en" ? "es" : "en") : projectsHref(locale === "en" ? "es" : "en") };
}
