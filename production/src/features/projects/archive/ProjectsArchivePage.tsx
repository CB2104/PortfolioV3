import type { Locale } from "@/i18n";
import { Header } from "../../../components/layout/Header";
import { SiteFooter } from "../../home/SiteFooter";
import { homePreviewCopy } from "../../home/home-preview-copy";
import { archiveCopy } from "./archive-copy";
import { ProjectsExplorer } from "./ProjectsExplorer";
import { ProjectsArchiveMotion } from "./ProjectsArchiveMotion";
import kineticStyles from "../../../components/ui/KineticReveal.module.css";
import styles from "./ProjectsArchive.module.css";

export function ProjectsArchivePage({ locale }: { locale: Locale }) {
  const text = archiveCopy[locale];
  const home = homePreviewCopy[locale];

  return (
    <ProjectsArchiveMotion className={styles.page}>
      <Header locale={locale} page="projects" labels={{
        brand: "The Cesar Times",
        navigation: locale === "en" ? "Main navigation" : "Navegación principal",
        switchLanguage: locale === "en" ? "Leer en español" : "Read in English",
        work: text.work,
        expertise: home.capabilities.title,
        about: home.navigation.about,
        contact: home.navigation.contact,
        motionPreference: home.motionPreference,
        menu: locale === "en" ? "Menu" : "Menú",
        close: locale === "en" ? "Close navigation" : "Cerrar navegación",
      }} />
      <main id="main-content" tabIndex={-1} className={styles.main}>
        <section id="archive-intro" className={styles.intro} aria-labelledby="archive-title" data-archive-intro>
          <p className={styles.meta} data-archive-intro-copy>01 / {text.projects}</p>
          <h1 id="archive-title" className={kineticStyles.root} data-archive-headline>
            <span className={styles.headlineInk} data-kinetic-item="1">{text.title}</span>
            <span className={kineticStyles.caret} data-kinetic-caret aria-hidden="true" hidden />
          </h1>
          <p className={styles.description} data-archive-intro-copy>{text.intro}</p>
          <p className={styles.notice} data-archive-intro-copy>{text.notice}</p>
          <span className={styles.editorialRule} data-archive-line aria-hidden="true" />
        </section>
        <ProjectsExplorer locale={locale} />
      </main>
      <SiteFooter locale={locale} page="projects" />
    </ProjectsArchiveMotion>
  );
}
