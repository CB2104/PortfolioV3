import Link from "../../components/layout/page-transition/TransitionLink";
import { homeHref, projectsHref } from "@/i18n";
import type { Locale } from "@/i18n";
import { FaqSection } from "./FaqSection";
import styles from "./SiteFooter.module.css";

const content = {
  en: {
    navigation: "Footer navigation",
    links: [
      ["Selected work", "#work"],
      ["Capabilities", "#capabilities"],
      ["About", "#about"],
      ["FAQ", "#faq"],
      ["Contact", "#contact"],
    ],
    top: "Back to top",
  },
  es: {
    navigation: "Navegación del pie de página",
    links: [
      ["Proyectos", "#work"],
      ["Capacidades", "#capabilities"],
      ["Sobre mí", "#about"],
      ["Preguntas frecuentes", "#faq"],
      ["Contacto", "#contact"],
    ],
    top: "Volver arriba",
  },
} as const;

export function SiteFooter({ locale, page = "home" }: { locale: Locale; page?: "home" | "projects" }) {
  const copy = content[locale];
  const isArchive = page === "projects";
  const links = isArchive ? [
    [locale === "en" ? "Home" : "Inicio", homeHref(locale)],
    [locale === "en" ? "Projects" : "Proyectos", projectsHref(locale)],
    ...copy.links.filter(([, href]) => href !== "#work").map(([label, href]) => [label, `${homeHref(locale)}${href}`]),
  ] : copy.links;

  return (
    <footer className={styles.footer}>
      {!isArchive && <FaqSection locale={locale} />}
      <div className={styles.masthead}>The Cesar Times</div>
      <div className={styles.bottom}>
        <nav aria-label={copy.navigation}>
          <ul className={styles.links}>
            {links.map(([label, href]) => (
              <li key={href}>{isArchive ? <Link href={href}>{label}</Link> : <a href={href}>{label}</a>}</li>
            ))}
          </ul>
        </nav>
        <a className={styles.top} href={isArchive ? "#archive-intro" : "#hero"}>{copy.top} ↑</a>
      </div>
    </footer>
  );
}
