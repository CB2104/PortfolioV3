import Image from "next/image";
import Link from "next/link";
import { projectsHref } from "@/i18n";
import type { Locale } from "@/i18n";
import { isPublicCaseStudy, type ProjectRecord } from "../registry";
import { archiveCopy } from "./archive-copy";
import type { PreviewCoordinator } from "@/features/projects/media";
import { ArchiveProjectPreview } from "./ArchiveProjectPreview";
import styles from "./ProjectsArchive.module.css";

type Props = {
  project: ProjectRecord;
  locale: Locale;
  featured?: boolean;
  selectedTechnologies: readonly string[];
  matchCount: number;
  coordinator: PreviewCoordinator;
};

export function ProjectArchiveCard({ project, locale, featured = false, selectedTechnologies, matchCount, coordinator }: Props) {
  const text = archiveCopy[locale];
  const titleId = `archive-card-${project.slug}`;
  const hasCaseStudy = isPublicCaseStudy(project.slug);
  const poster = project.poster ? { src: project.poster.src, alt: project.poster.alt[locale] } : undefined;

  return (
    <article className={`${styles.card} ${featured ? styles.featuredCard : ""}`} aria-labelledby={titleId} data-archive-card={project.slug}>
      {poster && (
        <div className={styles.mediaColumn}>
          {project.preview ? (
            <ArchiveProjectPreview poster={poster} src={project.preview} title={project.title} locale={locale} featured={featured} coordinator={coordinator} />
          ) : (
            <div className={styles.media} data-archive-media>
              <Image src={poster.src} alt={poster.alt} fill sizes={featured ? "(max-width: 800px) 100vw, 60vw" : "(max-width: 800px) 100vw, 45vw"} />
            </div>
          )}
        </div>
      )}
      <div className={styles.cardCopy}>
        <div className={styles.cardMeta}>
          <p className={styles.meta}>{project.category[locale]}</p>
          {selectedTechnologies.length > 0 && <span className={styles.matchCount}>{text.matches(matchCount, selectedTechnologies.length)}</span>}
        </div>
        <h3 id={titleId}>
          {hasCaseStudy ? (
            <Link href={`${projectsHref(locale)}/${project.slug}`} scroll={false}>{project.title} <span aria-hidden="true">↗</span></Link>
          ) : project.title}
        </h3>
        <p className={styles.summary}>{project.summary[locale]}</p>
        <ul className={styles.tags} aria-label={text.technology}>
          {project.technologies.map((tech) => <li key={tech} className={selectedTechnologies.includes(tech) ? styles.tagMatch : undefined}>{tech}{selectedTechnologies.includes(tech) && <span aria-hidden="true"> ✓</span>}</li>)}
        </ul>
        <p className={styles.entryType}>{hasCaseStudy ? text.caseStudy : text.archiveEntry}</p>
      </div>
    </article>
  );
}
