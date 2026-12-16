import { describe, expect, it } from "vitest";
import { createSiteNavigation, type SitePage } from "./site-navigation";
import type { Locale } from "@/i18n";

const labels = {
  en: { work: "Selected work", expertise: "Capabilities", about: "About", contact: "Contact" },
  es: { work: "Proyectos", expertise: "Capacidades", about: "Sobre mí", contact: "Contacto" },
};
const cases = [
  ["en", "home", "/", "/projects", "/es"],
  ["es", "home", "/es", "/es/projects", "/"],
  ["en", "projects", "/", "/projects", "/es/projects"],
  ["es", "projects", "/es", "/es/projects", "/projects"],
] as const satisfies readonly (readonly [Locale, SitePage, string, string, string])[];

describe("site navigation", () => {
  for (const [locale, page, home, projects, alternate] of cases) {
    it(`keeps route, chapter and locale contracts consistent: ${locale}/${page}`, () => {
      const model = createSiteNavigation(locale, page, labels[locale]);
      expect(model.home).toBe(home);
      expect(model.alternateLocaleHref).toBe(alternate);
      const ids = page === "home"
        ? ["hero", "work", "capabilities", "about", "contact"]
        : ["archive-intro", "archive-index"];
      expect(model.chapters.map(({ id }) => id)).toEqual(ids);
      for (const groups of [model.desktopGroups, model.mobileGroups]) {
        const routes = groups.find(({ id }) => id === "global")?.links;
        expect(routes?.map(({ href }) => href)).toEqual([home, projects]);
        expect(routes?.filter(({ current }) => current).map(({ href }) => href))
          .toEqual([page === "home" ? home : projects]);
        const links = groups.flatMap(({ links }) => links);
        expect(new Set(links.map(({ href }) => href)).size).toBe(links.length);
        expect(links.some(({ href }) => href === "/contact" || href === "/es/contact")).toBe(false);
        const shortcuts = groups.find(({ id }) => id === "home-shortcuts")?.links;
        expect(shortcuts?.map(({ href }) => href) ?? []).toEqual(page === "projects"
          ? ["capabilities", "about", "contact"].map((id) => `${home}#${id}`) : []);
      }
      expect(model.desktopGroups.find(({ id }) => id === "chapters")?.links.map(({ href }) => href))
        .toEqual(ids.slice(1).map((id) => `#${id}`));
      expect(model.mobileGroups.find(({ id }) => id === "chapters")?.links.map(({ href }) => href))
        .toEqual(ids.map((id) => `#${id}`));
    });
  }
  it("distinguishes Spanish projects archive from selected work without changing rail copy", () => {
    const model = createSiteNavigation("es", "home", labels.es);
    expect(model.desktopGroups[0]?.links[1]?.label).toBe("Proyectos");
    expect(model.desktopGroups[1]?.links[0]?.label).toBe("Destacados");
    expect(model.chapters[1]?.label).toBe("Proyectos");
  });
});

describe("case study navigation", () => {
  const caseStudy = (label: string) => ({
    slug: "soky",
    chapters: [
      { id: "case-overview", label },
      { id: "context", label: "Context" },
      { id: "evidence", label: "Evidence" },
    ],
  });
  const expectations = [
    ["en", "/", "/projects", "/es/projects/soky"],
    ["es", "/es", "/es/projects", "/projects/soky"],
  ] as const satisfies readonly (readonly [Locale, string, string, string])[];

  for (const [locale, home, projects, alternate] of expectations) {
    it(`keeps the slug on the language switch and exposes case chapters: ${locale}`, () => {
      const model = createSiteNavigation(locale, "case", labels[locale], caseStudy("Overview"));
      expect(model.home).toBe(home);
      expect(model.alternateLocaleHref).toBe(alternate);
      expect(model.chapters.map(({ id }) => id)).toEqual(["case-overview", "context", "evidence"]);
      const routes = model.mobileGroups.find(({ id }) => id === "global")?.links;
      expect(routes?.map(({ href }) => href)).toEqual([home, projects]);
      expect(routes?.filter(({ current }) => current).map(({ href }) => href)).toEqual([projects]);
      expect(model.desktopGroups.find(({ id }) => id === "chapters")?.links.map(({ href }) => href))
        .toEqual(["#context", "#evidence"]);
      expect(model.mobileGroups.find(({ id }) => id === "home-shortcuts")?.links.map(({ href }) => href))
        .toEqual(["capabilities", "about", "contact"].map((id) => `${home}#${id}`));
    });
  }

  it("fails loudly when the case study model is missing", () => {
    expect(() => createSiteNavigation("en", "case", labels.en)).toThrow(/requires caseStudy/);
  });
});
