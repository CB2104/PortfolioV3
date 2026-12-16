import Link from "./page-transition/TransitionLink";
import type { Locale } from "@/i18n";
import { createSiteNavigation, type CaseNavigation, type SitePage } from "./site-navigation";
import styles from "./Header.module.css";
import { EditorialChapterRail } from "./EditorialChapterRail";
import { MobileNavigation } from "./MobileNavigation";
import { DesktopNavigation } from "./DesktopNavigation";
import { MotionPreferenceControl } from "../ui/MotionPreferenceControl";

export type HeaderLabels = {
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
  page?: SitePage;
  caseStudy?: CaseNavigation;
};

export function Header({ locale, labels, page = "home", caseStudy }: HeaderProps) {
  const otherLocale: Locale = locale === "en" ? "es" : "en";
  // Both menus use the complete directory (including the first local chapter).
  const { chapters, mobileGroups: navigationGroups, home, alternateLocaleHref } =
    createSiteNavigation(locale, page, labels, caseStudy);

  return (
    <header className={styles.header}>
      <aside className={styles.rail} aria-label={labels.brand}>
        <Link
          className={styles.mark}
          href={home}
          aria-label={labels.brand}
        >
          CB
        </Link>
      </aside>

      <div className={styles.topbar}>
        <Link
          className={styles.mobileMark}
          href={home}
          aria-label={labels.brand}
        >
          CB
        </Link>

        <MobileNavigation
          groups={navigationGroups}
          alternateLanguage={{ href: alternateLocaleHref, locale: otherLocale, label: labels.switchLanguage }}
          labels={{
            navigation: labels.navigation,
            menu: labels.menu,
            close: labels.close,
            motionPreference: labels.motionPreference,
          }}
        />

        <div className={styles.masthead}>
          <p>{labels.brand}</p>
          <EditorialChapterRail chapters={chapters} locale={locale} />
        </div>

        <DesktopNavigation locale={locale} label={labels.navigation} groups={navigationGroups} />

        <MotionPreferenceControl
          id="motion-preference-desktop"
          className={styles.desktopMotionSetting}
          labels={labels.motionPreference}
        />

        <a
          className={styles.language}
          href={alternateLocaleHref}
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
