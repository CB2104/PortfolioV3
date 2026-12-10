import { KineticSectionHeadline } from "../../components/ui/KineticSectionHeadline";
import Link from "../../components/layout/page-transition/TransitionLink";
import { projectsHref, type Locale } from "@/i18n";
import type { ProjectPreview } from "./project-preview-copy";
import { ProjectMedia } from "./ProjectMedia";
import styles from "./ProjectCard.module.css";

export function ProjectCard({
  project,
  locale,
}: {
  project: ProjectPreview;
  locale: Locale;
}) {
  const titleId = `project-${project.id}-title`;

  return (
    <article
      className={styles.card}
      data-layout={project.mediaPlacement}
      data-project-card=""
      aria-labelledby={titleId}
    >
      <figure className={styles.figure} data-project-media="">
        <div className={styles.mediaFrame}>
          <ProjectMedia media={project.media} />
        </div>
        <figcaption className={styles.caption}>
          {project.mediaCaption}
        </figcaption>
      </figure>

      <div className={styles.content}>
        <p className={styles.category} data-project-lines="">
          {project.order} / {project.category}
        </p>
        <KineticSectionHeadline as="h3" id={titleId} className={styles.title} text={project.name} projectTitle />
        <p className={styles.summary} data-project-summary="">
          {project.summary}
        </p>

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

        <p className={styles.casePending} data-project-lines="">
          <Link href={`${projectsHref(locale)}/${project.id}`}>{locale === "en" ? "View case study" : "Ver caso de estudio"} ↗</Link>
        </p>
      </div>
    </article>
  );
}
