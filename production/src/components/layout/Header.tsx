import Link from "next/link";
import type { Locale } from "../../i18n/locales";
import { homeHref, projectsHref } from "../../i18n/links";
import styles from "./Header.module.css";
import { EditorialChapterRail } from "./EditorialChapterRail";
import { MobileNavigation } from "./MobileNavigation";
import { MotionPreferenceControl } from "../ui/MotionPreferenceControl";

type HeaderLabels = {
  brand: string;
  navigation: string;
  switchLanguage: string;
  work: string;
  expertise: string;
  about: string;
  contact: string;
  motionPreference: {
    label: string;
    system: string;
    reduce: string;
    full: string;
  };
  menu: string;
  close: string;
};

type HeaderProps = {
  locale: Locale;
  labels: HeaderLabels;
  page?: "home" | "projects";
};

export function Header({ locale, labels, page = "home" }: HeaderProps) {
  const otherLocale: Locale = locale === "en" ? "es" : "en";
  const isArchive = page === "projects";
  const chapters = isArchive ? [
    { id: "archive-intro", label: locale === "en" ? "Archive" : "Archivo" },
    { id: "archive-index", label: locale === "en" ? "Project index" : "Índice" },
  ] : [
    { id: "hero", label: locale === "en" ? "Welcome" : "Bienvenida" },
    { id: "work", label: labels.work },
    { id: "capabilities", label: labels.expertise },
    { id: "about", label: labels.about },
    { id: "contact", label: labels.contact },
  ];

  const links = [
    { href: isArchive ? projectsHref(locale) : "#work", label: labels.work, current: isArchive },
    { href: isArchive ? `${homeHref(locale)}#capabilities` : "#capabilities", label: labels.expertise },
    { href: isArchive ? `${homeHref(locale)}#about` : "#about", label: labels.about },
    { href: isArchive ? `${homeHref(locale)}#contact` : "#contact", label: labels.contact },
  ];

  return (
    <header className={styles.header}>
      <aside className={styles.rail} aria-label={labels.brand}>
        <Link
          className={styles.mark}
          href={homeHref(locale)}
          aria-label={labels.brand}
        >
          CB
        </Link>
      </aside>

      <div className={styles.topbar}>
        <Link
          className={styles.mobileMark}
          href={homeHref(locale)}
          aria-label={labels.brand}
        >
          CB
        </Link>

        <MobileNavigation
          links={links}
          labels={{
            navigation: labels.navigation,
            menu: labels.menu,
            close: labels.close,
            work: labels.work,
            expertise: labels.expertise,
            about: labels.about,
            contact: labels.contact,
            motionPreference: labels.motionPreference,
          }}
        />

        <div className={styles.masthead}>
          <p>{labels.brand}</p>
          <EditorialChapterRail chapters={chapters} />
        </div>

        <nav className={styles.navigation} aria-label={labels.navigation}>
          {links.map(({ href, label, current }) => href.startsWith("#") ? (
            <a key={href} href={href}>{label}</a>
          ) : (
            <Link key={href} href={href} aria-current={current ? "page" : undefined}>{label}</Link>
          ))}
        </nav>

        <MotionPreferenceControl
          id="motion-preference-desktop"
          className={styles.desktopMotionSetting}
          labels={labels.motionPreference}
        />

        <a
          className={styles.language}
          href={isArchive ? projectsHref(otherLocale) : homeHref(otherLocale)}
          hrefLang={otherLocale}
          lang={otherLocale}
          aria-label={labels.switchLanguage}
        >
          {otherLocale.toUpperCase()}
        </a>
      </div>
    </header>
  );
}
