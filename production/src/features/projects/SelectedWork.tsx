import Link from "../../components/layout/page-transition/TransitionLink";
import { projectsHref } from "@/i18n";
import type { Locale } from "@/i18n";
import { selectedWorkPreviewCopy } from "./project-preview-copy";
import { ProjectCard } from "./ProjectCard";
import { SelectedWorkMotion } from "./SelectedWorkMotion";
import styles from "./SelectedWork.module.css";

export function SelectedWork({ locale }: { locale: Locale }) {
  const copy = selectedWorkPreviewCopy[locale];

  return (
    <section
      className={styles.section}
      id="work"
      aria-labelledby="work-title"
    >
      <header className={styles.header}>
        <h2 id="work-title" className={styles.title}>{copy.title}</h2>
        <Link href={projectsHref(locale)} className={styles.archiveLink}>
          {locale === "en" ? "All projects" : "Todos los proyectos"} <span aria-hidden="true">↗</span>
        </Link>
      </header>

      <SelectedWorkMotion className={styles.projects}>
        {copy.projects.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            locale={locale}
          />
        ))}
      </SelectedWorkMotion>
    </section>
  );
}
