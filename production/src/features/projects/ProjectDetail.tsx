import Image from "next/image";
import { notFound } from "next/navigation";
import Link from "../../components/layout/page-transition/TransitionLink";
import { projectsHref, type Locale } from "@/i18n";
import { caseStudies } from "./case-studies";
import { getProject, isPublicCaseStudy, projects } from "./registry";
import styles from "./ProjectDetail.module.css";
import { TechnologyTags } from "../../components/ui/TechnologyTags";

const labels = {
  en: {
    caseStudy: "Case study",
    context: "Context",
    contribution: "My contribution",
    decisions: "Design and implementation decisions",
    evidence: "Evidence",
    status: "Status and limits",
    credits: "Credits",
    technologies: "Technologies",
    preview: "Project preview",
    showcase: "Project showcase",
    fullCase: "Open full case study",
    projectNavigation: "Project navigation",
    archive: "All projects",
    next: "Next case",
  },
  es: {
    caseStudy: "Caso de estudio",
    context: "Contexto",
    contribution: "Mi aportación",
    decisions: "Decisiones de diseño e implementación",
    evidence: "Evidencia",
    status: "Estado y límites",
    credits: "Créditos",
    technologies: "Tecnologías",
    preview: "Vista previa del proyecto",
    showcase: "Presentación del proyecto",
    fullCase: "Abrir caso completo",
    projectNavigation: "Navegación de proyectos",
    archive: "Todos los proyectos",
    next: "Siguiente caso",
  },
} satisfies Record<Locale, Record<string, string>>;

export function ProjectDetail({ slug, locale, overlay = false }: { slug: string; locale: Locale; overlay?: boolean }) {
  const project = getProject(slug);
  const study = caseStudies[slug]?.[locale];
  if (!project || !isPublicCaseStudy(slug) || !study) notFound();

  const text = labels[locale];
  const alternateLocale = locale === "en" ? "es" : "en";
  const videoSource = overlay ? project.preview : project.showcase ?? project.preview;
  const href = `${projectsHref(locale)}/${slug}`;
  const next = projects.find(({ slug: candidate }) => candidate !== slug && isPublicCaseStudy(candidate));
  const repository = project.repositories[0];

  const detail = (
    <article className={styles.root}>
      <header className={styles.header}>
        <p className={styles.meta}>THE CESAR TIMES / {text.caseStudy}</p>
        <h1 id="project-detail-title">{project.title}</h1>
        <p className={styles.lead}>{project.summary[locale]}</p>
        <p className={styles.meta}>{project.category[locale]}</p>
        {overlay && <a className={styles.action} href={href}>{text.fullCase} <span aria-hidden="true">↗</span></a>}
      </header>

      {(videoSource || project.poster) && (
        <figure className={styles.showcase}>
          {videoSource ? (
            <video controls playsInline preload="none" poster={project.poster?.src} aria-label={overlay ? text.preview : text.showcase}>
              <source src={videoSource} type="video/mp4" />
            </video>
          ) : project.poster ? (
            <div className={styles.frame}>
              <Image src={project.poster.src} alt={project.poster.alt[locale]} fill sizes="(max-width: 800px) 100vw, 85vw" />
            </div>
          ) : null}
          {project.poster && <figcaption>{study.posterCaption}</figcaption>}
        </figure>
      )}

      <div className={styles.body}>
        <section>
          <h2>{text.context}</h2>
          <p>{study.context}</p>
        </section>
        <section>
          <h2>{text.contribution}</h2>
          <p>{study.contribution}</p>
        </section>
        <section className={styles.decisions}>
          <h2>{text.decisions}</h2>
          <ul role="list">
            {study.decisions.map(({ title, description }) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2>{text.evidence}</h2>
          <p>{study.evidence}</p>
          {repository && <a className={styles.action} href={repository}>{study.repositoryLabel}</a>}
        </section>
        <section>
          <h2>{text.status}</h2>
          <p>{study.status}</p>
        </section>
        <section>
          <h2>{text.credits}</h2>
          <p>{study.credits}</p>
          {study.creditLink && <a className={styles.action} href={study.creditLink.href}>{study.creditLink.label}</a>}
        </section>
        <section>
          <h2>{text.technologies}</h2>
          <TechnologyTags technologies={project.technologies} locale={locale} />
        </section>
      </div>

      {!overlay && (
        <nav className={styles.nav} aria-label={text.projectNavigation}>
          <Link href={projectsHref(locale)}><span aria-hidden="true">← </span>{text.archive}</Link>
          {next && <Link href={`${projectsHref(locale)}/${next.slug}`}>{text.next} · {next.title} <span aria-hidden="true">→</span></Link>}
          <a href={`${projectsHref(alternateLocale)}/${slug}`} hrefLang={alternateLocale} lang={alternateLocale}>
            {alternateLocale === "es" ? "Español" : "English"}
          </a>
        </nav>
      )}
    </article>
  );

  return overlay ? detail : <main id="main-content" tabIndex={-1}>{detail}</main>;
}
