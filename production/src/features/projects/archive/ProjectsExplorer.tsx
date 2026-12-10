"use client";

import { useEffect, useRef, useState } from "react";
import { createPreviewCoordinator } from "@/features/projects/media";
import type { Locale } from "@/i18n";
import { archiveCopy } from "./archive-copy";
import { projects as archiveProjects } from "../registry";
import { filterProjects, getTechnologies, initialFilters, isDefaultArchive, parseArchiveFilters, serializeArchiveFilters, type ArchiveFilters } from "./project-filters";
import { ProjectsToolbar } from "./ProjectsToolbar";
import { ProjectArchiveCard } from "./ProjectArchiveCard";
import styles from "./ProjectsArchive.module.css";

const technologies = getTechnologies(archiveProjects);

export function ProjectsExplorer({ locale }: { locale: Locale }) {
  const searchRef = useRef<HTMLInputElement>(null);
  const [coordinator] = useState(createPreviewCoordinator);
  const [filters, setFilters] = useState<ArchiveFilters>(initialFilters);
  const [expanded, setExpanded] = useState(false);
  const urlTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingUrl = useRef<(() => void) | null>(null);
  useEffect(() => {
    const restore = () => {
      if (urlTimer.current) clearTimeout(urlTimer.current);
      urlTimer.current = null;
      pendingUrl.current = null;
      setFilters(parseArchiveFilters(new URLSearchParams(window.location.search), technologies));
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => { window.removeEventListener("popstate", restore); if (urlTimer.current) clearTimeout(urlTimer.current); pendingUrl.current = null; };
  }, []);
  useEffect(() => {
    const update = () => coordinator.setSuspended(Boolean(document.querySelector("dialog[data-project-dialog][open]")));
    const observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["open"] });
    update();
    return () => { observer.disconnect(); coordinator.setSuspended(false); };
  }, [coordinator]);
  function changeFilters(next: ArchiveFilters, explicit = false) {
    const queryChanged = !explicit && next.query !== filters.query && next.sort === filters.sort && next.technologies === filters.technologies;
    setFilters(next);
    if (urlTimer.current) clearTimeout(urlTimer.current);
    pendingUrl.current = null;
    const update = () => {
      const query = serializeArchiveFilters(next);
      const url = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
      if (queryChanged) window.history.replaceState(null, "", url);
      else window.history.pushState(null, "", url);
      urlTimer.current = null;
      pendingUrl.current = null;
    };
    if (queryChanged) { pendingUrl.current = update; urlTimer.current = setTimeout(update, 250); } else update();
  }
  const text = archiveCopy[locale];
  const results = filterProjects(archiveProjects, filters, locale);
  const isDefault = isDefaultArchive(filters);
  const featured = isDefault ? results.find(({ project }) => project.featured) : undefined;
  const grid = results.filter(({ project }) => project.slug !== featured?.project.slug);
  function reset() { searchRef.current?.focus(); changeFilters(initialFilters, true); setExpanded(false); }

  return (
    <div className={styles.explorer} onClickCapture={(event) => { if (event.target instanceof Element && event.target.closest("a[href]")) { if (urlTimer.current) clearTimeout(urlTimer.current); pendingUrl.current?.(); } }}>
      <section className={styles.toolbarSection} aria-label={text.search} data-archive-toolbar>
        <ProjectsToolbar searchRef={searchRef} locale={locale} filters={filters} technologies={technologies} expanded={expanded} onExpand={() => setExpanded((value) => !value)} onChange={changeFilters} onReset={reset} />
        <p role="status" aria-live="polite" aria-atomic="true" className={styles.resultCount} data-archive-result-count>{text.count(results.length, archiveProjects.length)}</p>
        <span className={styles.editorialRule} data-archive-line aria-hidden="true" />
      </section>
      {featured && <section className={styles.section} aria-labelledby="archive-featured-title">
        <h2 id="archive-featured-title" className={styles.sectionTitle} data-archive-section-title>02 / {text.featured}</h2>
        <ProjectArchiveCard coordinator={coordinator} project={featured.project} locale={locale} featured selectedTechnologies={filters.technologies} matchCount={featured.matchCount} />
        <span className={styles.editorialRule} data-archive-line aria-hidden="true" />
      </section>}
      <section id="archive-index" className={styles.section} aria-labelledby="archive-index-title">
        <h2 id="archive-index-title" className={styles.sectionTitle} data-archive-section-title>{featured ? "03" : "02"} / {isDefault ? text.index : text.results}</h2>
        {grid.length > 0 ? <div className={styles.grid} data-archive-grid>{grid.map(({ project, matchCount }) => <ProjectArchiveCard coordinator={coordinator} key={project.slug} project={project} locale={locale} selectedTechnologies={filters.technologies} matchCount={matchCount} />)}</div> : <div className={styles.empty}><p className={styles.emptyTitle}>{text.empty}</p><p>{text.emptyHint}</p><button type="button" className={styles.emptyReset} data-archive-filter-action onClick={reset}>{text.clear} <span aria-hidden="true">↺</span></button></div>}
        <span className={styles.editorialRule} data-archive-line aria-hidden="true" />
      </section>
    </div>
  );
}
