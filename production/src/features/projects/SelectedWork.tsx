import Link from "../../components/layout/page-transition/TransitionLink";
import { projectsHref } from "@/i18n";
import type { Locale } from "@/i18n";
import { selectedWorkPreviewCopy } from "./project-preview-copy";
import { getProject } from "./registry";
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
      <SelectedWorkMotion className={styles.projects}>
        {copy.projects.map((project, index) => {
          const assetPath = `/projects/${project.id}/selected-work`;
          const videoFile = project.id === "soky" ? "preview.webm" : "preview.mp4";
          const media = project.media.kind === "image" ? {
            ...project.media,
            src: `${assetPath}/poster.webp`,
            preview: { src: `${assetPath}/${videoFile}` },
          } : project.media;

          return (
            <div className={styles.screen} data-work-screen key={project.id}>
              {index === 0 && (
                <header className={styles.header}>
                  <h2 id="work-title" className={styles.title}>{copy.title}</h2>
                  <Link href={projectsHref(locale)} className={styles.archiveLink}>
                    {locale === "en" ? "All projects" : "Todos los proyectos"} <span aria-hidden="true">↗</span>
                  </Link>
                </header>
              )}
              <ProjectCard
                project={{ ...project, media }}
                locale={locale}
                technologies={getProject(project.id)?.technologies ?? []}
              />
            </div>
          );
        })}
      </SelectedWorkMotion>
    </section>
  );
}
