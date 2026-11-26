"use client";

import { useRef, useState } from "react";
import type { Locale } from "../../../i18n/locales";
import { archiveCopy } from "./archive-copy";
import { archiveProjects } from "./projects-archive.mock";
import { filterProjects, getTechnologies, initialFilters, isDefaultArchive, type ArchiveFilters } from "./project-filters";
import { ProjectsToolbar } from "./ProjectsToolbar";
import { ProjectArchiveCard } from "./ProjectArchiveCard";
import styles from "./ProjectsArchive.module.css";

const technologies = getTechnologies(archiveProjects);

export function ProjectsExplorer({ locale }: { locale: Locale }) {
  const searchRef = useRef<HTMLInputElement>(null);
  const [filters, setFilters] = useState<ArchiveFilters>(initialFilters);
  const [expanded, setExpanded] = useState(false);
  const text = archiveCopy[locale];
  const results = filterProjects(archiveProjects, filters, locale);
  const isDefault = isDefaultArchive(filters);
  const featured = isDefault ? results.find(({ project }) => project.featured) : undefined;
  const grid = results.filter(({ project }) => project.slug !== featured?.project.slug);
  function reset() { searchRef.current?.focus(); setFilters(initialFilters); setExpanded(false); }

  return (
    <div className={styles.explorer}>
      <section className={styles.toolbarSection} aria-label={text.search} data-archive-toolbar>
        <ProjectsToolbar searchRef={searchRef} locale={locale} filters={filters} technologies={technologies} expanded={expanded} onExpand={() => setExpanded((value) => !value)} onChange={setFilters} onReset={reset} />
        <p role="status" aria-live="polite" aria-atomic="true" className={styles.resultCount} data-archive-result-count>{text.count(results.length, archiveProjects.length)}</p>
        <span className={styles.editorialRule} data-archive-line aria-hidden="true" />
      </section>
      {featured && <section className={styles.section} aria-labelledby="archive-featured-title">
        <h2 id="archive-featured-title" className={styles.sectionTitle} data-archive-section-title>02 / {text.featured}</h2>
        <ProjectArchiveCard project={featured.project} locale={locale} featured selectedTechnologies={filters.technologies} matchCount={featured.matchCount} />
        <span className={styles.editorialRule} data-archive-line aria-hidden="true" />
      </section>}
      <section id="archive-index" className={styles.section} aria-labelledby="archive-index-title">
        <h2 id="archive-index-title" className={styles.sectionTitle} data-archive-section-title>{featured ? "03" : "02"} / {isDefault ? text.index : text.results}</h2>
        {grid.length > 0 ? <div className={styles.grid} data-archive-grid>{grid.map(({ project, matchCount }) => <ProjectArchiveCard key={project.slug} project={project} locale={locale} selectedTechnologies={filters.technologies} matchCount={matchCount} />)}</div> : <div className={styles.empty}><p className={styles.emptyTitle}>{text.empty}</p><p>{text.emptyHint}</p><button type="button" className={styles.emptyReset} data-archive-filter-action onClick={reset}>{text.clear} <span aria-hidden="true">↺</span></button></div>}
        <span className={styles.editorialRule} data-archive-line aria-hidden="true" />
      </section>
    </div>
  );
}
