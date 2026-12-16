import type { Locale } from "@/i18n";
import type { ProjectRecord } from "../registry";

export type ArchiveSort = "auto" | "recent" | "oldest" | "name";
export type ArchiveFilters = Readonly<{ query: string; technologies: readonly string[]; sort: ArchiveSort }>;
export const initialFilters: ArchiveFilters = { query: "", technologies: [], sort: "auto" };

/** Resolve a shared URL against the technologies actually present in the catalogue. */
export function parseArchiveFilters(params: URLSearchParams, technologies: readonly string[]): ArchiveFilters {
  const byName = new Map(technologies.map((technology) => [normalizeSearch(technology), technology]));
  const selected = [...new Set(params.getAll("tech").map((value) => byName.get(normalizeSearch(value))).filter((value): value is string => Boolean(value)))];
  const sort = params.get("sort");
  return { query: params.get("q")?.slice(0, 200) ?? "", technologies: selected, sort: sort === "recent" || sort === "oldest" || sort === "name" ? sort : "auto" };
}

export function serializeArchiveFilters(filters: ArchiveFilters): string {
  const params = new URLSearchParams();
  if (filters.query.trim()) params.set("q", filters.query.trim());
  for (const technology of filters.technologies) params.append("tech", technology.toLowerCase());
  if (filters.sort !== "auto") params.set("sort", filters.sort);
  return params.toString();
}

export function normalizeSearch(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function getTechnologies(projects: readonly ProjectRecord[]): string[] {
  const counts = new Map<string, number>();
  for (const project of projects) {
    for (const technology of new Set(project.technologies)) {
      counts.set(technology, (counts.get(technology) ?? 0) + 1);
    }
  }
  return [...counts.keys()].sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b, "en"));
}

export function isDefaultArchive(filters: ArchiveFilters): boolean {
  return !filters.query.trim() && filters.technologies.length === 0 && filters.sort === "auto";
}

export function filterProjects(projects: readonly ProjectRecord[], filters: ArchiveFilters, locale: Locale) {
  const selected = new Set(filters.technologies);
  const terms = normalizeSearch(filters.query).split(/\s+/).filter(Boolean);
  return projects.map((project) => {
    const technologies = new Set(project.technologies);
    const matchCount = [...selected].filter((technology) => technologies.has(technology)).length;
    const haystack = normalizeSearch([project.title, project.summary[locale], project.category[locale], ...project.technologies].join(" "));
    return { project, matchCount, matchesQuery: terms.every((term) => haystack.includes(term)) };
  }).filter(({ matchCount, matchesQuery }) => matchesQuery && (selected.size === 0 || matchCount > 0))
    .sort((a, b) => {
      if (filters.sort === "auto" && selected.size > 0 && a.matchCount !== b.matchCount) return b.matchCount - a.matchCount;
      const aDate = a.project.publishedAt ?? "";
      const bDate = b.project.publishedAt ?? "";
      const undatedLast = Number(!aDate) - Number(!bDate);
      const byDate = undatedLast || (filters.sort === "oldest" ? aDate.localeCompare(bDate) : bDate.localeCompare(aDate));
      const byName = a.project.title.localeCompare(b.project.title, locale);
      const primary = filters.sort === "name" ? byName : byDate;
      return primary || (filters.sort === "name" ? byDate : 0) || a.project.slug.localeCompare(b.project.slug, "en");
    });
}
