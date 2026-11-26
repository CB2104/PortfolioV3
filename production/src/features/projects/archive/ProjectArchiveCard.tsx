import Image from "next/image";
import type { Locale } from "../../../i18n/locales";
import { archiveCopy } from "./archive-copy";
import type { ArchiveProjectMock } from "./projects-archive.mock";
import { ProjectMockArtwork } from "./ProjectMockArtwork";
import styles from "./ProjectsArchive.module.css";

type Props = { project: ArchiveProjectMock; locale: Locale; featured?: boolean; selectedTechnologies: readonly string[]; matchCount: number };

export function ProjectArchiveCard({ project, locale, featured = false, selectedTechnologies, matchCount }: Props) {
  const text = archiveCopy[locale];
  const titleId = `archive-card-${project.slug}`;
  return (
    <article className={`${styles.card} ${featured ? styles.featuredCard : ""}`} aria-labelledby={titleId} data-archive-card={project.slug}>
      <div className={styles.mediaColumn}>
        <div className={styles.media} data-archive-media>
          {project.poster ? (
            <Image src={project.poster.src} alt={project.poster.alt[locale]} fill sizes={featured ? "(max-width: 800px) 100vw, 60vw" : "(max-width: 800px) 100vw, 45vw"} />
          ) : <ProjectMockArtwork slug={project.slug} />}
          {!project.poster && <span className={styles.conceptLabel}>{text.concept}</span>}
        </div>
      </div>
      <div className={styles.cardCopy}>
        <div className={styles.cardMeta}>
          <p className={styles.meta}>{project.category[locale]} / {project.publishedAt.slice(0, 4)}</p>
          {selectedTechnologies.length > 0 && <span className={styles.matchCount}>{text.matches(matchCount, selectedTechnologies.length)}</span>}
        </div>
        <h3 id={titleId}>{project.title}</h3>
        <p className={styles.summary}>{project.summary[locale]}</p>
        <ul className={styles.tags} aria-label={text.technology}>
          {project.technologies.map((tech) => <li key={tech} className={selectedTechnologies.includes(tech) ? styles.tagMatch : undefined}>{tech}{selectedTechnologies.includes(tech) && <span aria-hidden="true"> ✓</span>}</li>)}
        </ul>
        <p className={styles.pending}>{text.pending}</p>
      </div>
    </article>
  );
}
