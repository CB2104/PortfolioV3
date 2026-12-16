import { KineticSectionHeadline } from "../../components/ui/KineticSectionHeadline";
import { TechnologyTags } from "../../components/ui/TechnologyTags";
import Link from "../../components/layout/page-transition/TransitionLink";
import { projectsHref, type Locale } from "@/i18n";
import type { ProjectPreview } from "./project-preview-copy";
import { ProjectMedia } from "./ProjectMedia";
import styles from "./ProjectCard.module.css";

export function ProjectCard({
  project,
  locale,
  technologies,
}: {
  project: ProjectPreview;
  locale: Locale;
  technologies: readonly string[];
}) {
  const titleId = `project-${project.id}-title`;
  const details = (
    <dl className={styles.details}>
      <div className={styles.detailRow}>
        <dt data-project-lines="">{project.contributionLabel}</dt>
        <dd data-project-lines="">{project.contribution}</dd>
      </div>
      <div className={styles.detailRow}>
        <dt data-project-lines="">{project.statusLabel}</dt>
        <dd data-project-lines="">{project.status}</dd>
      </div>
    </dl>
  );

  return (
    <article
      className={styles.card}
      data-layout={project.mediaPlacement}
      data-project-card=""
      aria-labelledby={titleId}
    >
      <figure className={styles.figure} data-project-media="">
        <ProjectMedia media={project.media} name={project.name} locale={locale} caption={project.mediaCaption} />
      </figure>

      <div className={styles.content}>
        <p className={styles.category} data-project-lines="">
          {project.order} / {project.category}
        </p>
        <KineticSectionHeadline as="h3" id={titleId} className={styles.title} text={project.name} projectTitle />
        <p className={styles.summary} data-project-summary="">
          {project.summary}
        </p>
        <TechnologyTags technologies={technologies} locale={locale} />

        {details}
        <details className={styles.compactDetails}>
          <summary>{locale === "es" ? "Aportación y estado" : "Contribution and status"}</summary>
          {details}
        </details>

        <p data-project-lines="">
          <Link className={styles.caseLink} href={`${projectsHref(locale)}/${project.id}`}>
            {locale === "en" ? `View ${project.name} case study` : `Ver caso de ${project.name}`} <span aria-hidden="true">↗</span>
          </Link>
        </p>
      </div>
    </article>
  );
}
