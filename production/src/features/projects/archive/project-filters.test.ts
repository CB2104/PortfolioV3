import { describe, expect, it } from "vitest";
import { isPublicCaseStudy, projects } from "../registry";
import { filterProjects, getTechnologies, initialFilters, isDefaultArchive, normalizeSearch, parseArchiveFilters, serializeArchiveFilters } from "./project-filters";

describe("project archive filters", () => {
  const selected = ["React", "Tailwind CSS", "Vite"];

  it("round trips shared filters and ignores unknown or duplicate values", () => {
    const technologies = getTechnologies(projects);
    const parsed = parseArchiveFilters(new URLSearchParams("q=API&tech=react&tech=REACT&tech=unknown&tech=typescript&sort=oldest"), technologies);
    expect(parsed).toEqual({ query: "API", technologies: ["React", "TypeScript"], sort: "oldest" });
    expect(parseArchiveFilters(new URLSearchParams(serializeArchiveFilters(parsed)), technologies)).toEqual(parsed);
    expect(parseArchiveFilters(new URLSearchParams("sort=invalid"), technologies)).toEqual(initialFilters);
  });

  it("uses OR inclusion and descending relevance, with repository dates as tie-breakers", () => {
    const results = filterProjects(projects, { ...initialFilters, technologies: selected }, "en");
    expect(results.map(({ project, matchCount }) => [project.slug, matchCount])).toEqual([
      ["soky", 2], ["teslo-shop", 2], ["heroes-explorer", 2],
      ["portfolio-v3", 1], ["teslo-wss", 1], ["mojito", 1],
    ]);
  });

  it("combines textual search with selected technologies", () => {
    expect(filterProjects(projects, { ...initialFilters, query: "TESLO shop", technologies: selected }, "en").map(({ project }) => project.slug)).toEqual(["teslo-shop"]);
    expect(filterProjects(projects, { ...initialFilters, query: "teslo backend", technologies: ["React"] }, "en")).toEqual([]);
  });

  it("normalizes accents and matches localized text", () => {
    expect(normalizeSearch("  EXPLORACIÓN  ")).toBe("exploracion");
    expect(filterProjects(projects, { ...initialFilters, query: "comunicacion tiempo real" }, "es").map(({ project }) => project.slug)).toEqual(["teslo-wss"]);
  });

  it("includes every published archive entry on reset and sorts by newest repository first", () => {
    expect(filterProjects(projects, initialFilters, "en").map(({ project }) => project.slug)).toEqual([
      "portfolio-v3", "teslo-wss", "soky", "teslo-backend", "teslo-shop", "heroes-explorer", "weather-app", "mojito",
    ]);
  });

  it("allows explicit sorting to override ranking without changing inclusion", () => {
    const results = filterProjects(projects, { ...initialFilters, technologies: selected, sort: "recent" }, "en");
    expect(results[0]?.project.slug).toBe("portfolio-v3");
    expect(results).toHaveLength(6);
    const oldestFirst = filterProjects(projects, { ...initialFilters, sort: "oldest" }, "en");
    expect(oldestFirst[0]?.project.slug).toBe("weather-app");
    expect(oldestFirst.at(-1)?.project.slug).toBe("mojito");
    expect(filterProjects(projects, { ...initialFilters, sort: "name" }, "en")[0]?.project.slug).toBe("heroes-explorer");
  });

  it("does not double count duplicate selections or tags", () => {
    const fixture = { ...projects[0]!, technologies: ["React", "React"] };
    expect(filterProjects([fixture], { ...initialFilters, technologies: ["React", "React"] }, "en")[0]?.matchCount).toBe(1);
  });

  it("returns zero for unknown terms or technologies", () => {
    expect(filterProjects(projects, { ...initialFilters, query: "zzzz" }, "en")).toEqual([]);
    expect(filterProjects(projects, { ...initialFilters, technologies: ["Unknown"] }, "en")).toEqual([]);
  });

  it("derives unique technology options sorted by prevalence", () => {
    const technologies = getTechnologies(projects);
    expect(technologies[0]).toBe("TypeScript");
    expect(new Set(technologies).size).toBe(technologies.length);
    expect(technologies).toContain("Socket.IO");
  });

  it("only enables editorial featured layout for default state", () => {
    expect(isDefaultArchive(initialFilters)).toBe(true);
    expect(isDefaultArchive({ ...initialFilters, query: "  " })).toBe(true);
    expect(isDefaultArchive({ ...initialFilters, query: "React" })).toBe(false);
    expect(isDefaultArchive({ ...initialFilters, sort: "recent" })).toBe(false);
  });

  it("only exposes public case studies for SOKY and Mojito", () => {
    expect(projects.filter(({ slug }) => isPublicCaseStudy(slug)).map(({ slug }) => slug)).toEqual(["soky", "mojito"]);
    expect(isPublicCaseStudy("does-not-exist")).toBe(false);
  });
});
