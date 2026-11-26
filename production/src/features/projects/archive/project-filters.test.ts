import { describe, expect, it } from "vitest";
import { archiveProjects } from "./projects-archive.mock";
import { filterProjects, getTechnologies, initialFilters, isDefaultArchive, normalizeSearch } from "./project-filters";

describe("archive mock filters", () => {
  const selected = ["React", "Tailwind CSS", "Express"];
  it("uses OR inclusion and descending relevance, with dates as tie-breaker", () => {
    const results = filterProjects(archiveProjects, { ...initialFilters, technologies: selected }, "en");
    expect(results.map(({ project, matchCount }) => [project.slug, matchCount])).toEqual([["fitness-tracker",3],["soky",2],["teslo-shop",2],["mojito",1],["portfolio-v3",1]]);
  });
  it("combines textual search with selected technologies", () => {
    expect(filterProjects(archiveProjects, { ...initialFilters, query: "TESLO shop", technologies: selected }, "en").map(({project})=>project.slug)).toEqual(["teslo-shop"]);
    expect(filterProjects(archiveProjects, { ...initialFilters, query: "teslo backend", technologies: ["React"] }, "en")).toEqual([]);
  });
  it("normalizes accents and matches localized text", () => {
    expect(normalizeSearch("  EXPLORACIÓN  ")).toBe("exploracion");
    expect(filterProjects(archiveProjects, { ...initialFilters, query: "comunicacion tiempo real" }, "es").map(({project})=>project.slug)).toEqual(["teslo-wss"]);
  });
  it("includes every project on reset and sorts recent first", () => {
    expect(filterProjects(archiveProjects, initialFilters, "en").map(({project})=>project.slug)).toEqual(archiveProjects.map(p=>p.slug));
  });
  it("allows explicit sorting to override ranking without changing inclusion", () => {
    const results = filterProjects(archiveProjects, { ...initialFilters, technologies: selected, sort: "recent" }, "en");
    expect(results[0]?.project.slug).toBe("soky");
    expect(results).toHaveLength(5);
    expect(filterProjects(archiveProjects, { ...initialFilters, sort: "oldest" }, "en")[0]?.project.slug).toBe("portfolio-v3");
    expect(filterProjects(archiveProjects, { ...initialFilters, sort: "name" }, "en")[0]?.project.slug).toBe("fitness-tracker");
  });
  it("does not double count duplicate selections or tags", () => {
    const fixture = { ...archiveProjects[0], technologies: ["React", "React"] };
    expect(filterProjects([fixture], { ...initialFilters, technologies: ["React", "React"] }, "en")[0]?.matchCount).toBe(1);
  });
  it("returns zero for unknown terms or technologies", () => {
    expect(filterProjects(archiveProjects, { ...initialFilters, query: "zzzz" }, "en")).toEqual([]);
    expect(filterProjects(archiveProjects, { ...initialFilters, technologies: ["Unknown"] }, "en")).toEqual([]);
  });
  it("derives unique technology options sorted by prevalence", () => {
    const technologies = getTechnologies(archiveProjects);
    expect(technologies[0]).toBe("TypeScript");
    expect(new Set(technologies).size).toBe(technologies.length);
    expect(technologies).toContain("Express");
  });
  it("only enables editorial featured layout for default state", () => {
    expect(isDefaultArchive(initialFilters)).toBe(true);
    expect(isDefaultArchive({ ...initialFilters, query: "  " })).toBe(true);
    expect(isDefaultArchive({ ...initialFilters, query: "React" })).toBe(false);
    expect(isDefaultArchive({ ...initialFilters, technologies: ["React"] })).toBe(false);
    expect(isDefaultArchive({ ...initialFilters, sort: "recent" })).toBe(false);
  });
});
