import { useRef, useState, type Ref } from "react";
import type { Locale } from "@/i18n";
import { archiveCopy } from "./archive-copy";
import { isDefaultArchive, type ArchiveFilters, type ArchiveSort } from "./project-filters";
import styles from "./ProjectsArchive.module.css";

type Props = { searchRef: Ref<HTMLInputElement>; locale: Locale; filters: ArchiveFilters; technologies: readonly string[]; expanded: boolean; onExpand: () => void; onChange: (filters: ArchiveFilters) => void; onReset: () => void; };

export function ProjectsToolbar({ searchRef, locale, filters, technologies, expanded, onExpand, onChange, onReset }: Props) {
  const text = archiveCopy[locale];
  const expandRef = useRef<HTMLButtonElement>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const activeOptions = filters.technologies.length + Number(filters.sort !== "auto");
  const visible = expanded ? technologies : technologies.filter((technology, i) => i < 6 || filters.technologies.includes(technology));
  function toggle(technology: string) {
    const next = filters.technologies.includes(technology) ? filters.technologies.filter((item) => item !== technology) : [...filters.technologies, technology];
    if (!expanded && technologies.indexOf(technology) >= 6 && filters.technologies.includes(technology)) expandRef.current?.focus();
    onChange({ ...filters, technologies: next });
  }
  function updateSort(value: string) {
    if (value === "auto" || value === "recent" || value === "oldest" || value === "name") {
      const sort: ArchiveSort = value;
      onChange({ ...filters, sort });
    }
  }
  return (
    <div className={styles.toolbar}>
      <div className={styles.searchField}>
        <label htmlFor="archive-search" className={styles.fieldLabel}>{text.search}</label>
        <div className={styles.searchInput}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>
          <input ref={searchRef} id="archive-search" type="search" value={filters.query} placeholder={text.placeholder} onChange={(event) => onChange({ ...filters, query: event.target.value })} autoComplete="off" />
        </div>
      </div>
      <button
        className={styles.mobileFilterToggle}
        type="button"
        aria-expanded={mobileFiltersOpen}
        aria-controls="archive-filter-options"
        onClick={() => setMobileFiltersOpen((open) => !open)}
      >
        {text.filtersAndSort}{activeOptions > 0 && (" (" + activeOptions + ")")}
        <span aria-hidden="true">{mobileFiltersOpen ? "−" : "+"}</span>
      </button>
      <div id="archive-filter-options" className={styles.filterOptions} data-open={mobileFiltersOpen}>
        <div className={styles.sortField}>
          <label htmlFor="archive-sort" className={styles.fieldLabel}>{text.sort}</label>
          <select id="archive-sort" value={filters.sort} onChange={(event) => updateSort(event.target.value)}>
            <option value="auto">{filters.technologies.length ? text.autoMatch : text.autoRecent}</option>
            <option value="recent">{text.recent}</option><option value="oldest">{text.oldest}</option><option value="name">{text.name}</option>
          </select>
        </div>
        <fieldset className={styles.filterGroup}>
          <legend className={styles.fieldLabel}>{text.technology}</legend>
          <div className={styles.chips}>
            <button type="button" className={styles.chip} data-archive-filter-action aria-pressed={filters.technologies.length === 0} onClick={() => onChange({ ...filters, technologies: [] })}>{text.all}</button>
            {visible.map((technology) => <button key={technology} type="button" className={styles.chip} data-archive-filter-action aria-pressed={filters.technologies.includes(technology)} onClick={() => toggle(technology)}>{technology}{filters.technologies.includes(technology) && <span aria-hidden="true"> ×</span>}</button>)}
            {technologies.length > 6 && <button ref={expandRef} className={styles.expand} type="button" aria-expanded={expanded} onClick={onExpand}>{expanded ? text.less : text.more} <span aria-hidden="true">{expanded ? "−" : "+"}</span></button>}
          </div>
        </fieldset>
      </div>
      <div className={styles.toolbarBottom}><button type="button" className={styles.reset} data-archive-filter-action onClick={onReset} disabled={isDefaultArchive(filters)}>{text.clear} <span aria-hidden="true">↺</span></button></div>
    </div>
  );
}
