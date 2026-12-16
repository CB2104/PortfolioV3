import { profile } from "../../content/profile";
import type { Locale } from "@/i18n";
import { homePreviewCopy } from "./home-preview-copy";
import { Header } from "../../components/layout/Header";
import { Scene01Preview } from "../hero-scene/Scene01Preview";
import { SelectedWork } from "@/features/projects";
import { CapabilitiesSection } from "./CapabilitiesSection";
import { AboutSection } from "./AboutSection";
import { SiteFooter } from "./SiteFooter";
import { ContactSection } from "./ContactSection";
import styles from "./HomePage.module.css";
import motionStyles from "./HeroMotion.module.css";
import kineticStyles from "../../components/ui/KineticReveal.module.css";
import viewportStyles from "./HeroViewport.module.css";
import { HeroCtaArrow } from "./HeroCtaArrow";
import { EditionNotice } from "./EditionNotice";

export function HomePage({ locale }: { locale: Locale }) {
  const copy = homePreviewCopy[locale];
  const cv = profile.evidence.find(
    (item) => item.kind === "document" && item.locale === locale,
  );

  return (
    <div className={`${styles.page} ${viewportStyles.page}`}>
      <Header
        locale={locale}
        labels={{
          menu: locale === "en" ? "Menu" : "Menú",
          close: locale === "en" ? "Close navigation" : "Cerrar navegación",
          brand: "The Cesar Times",
          navigation:
            locale === "en" ? "Main navigation" : "Navegación principal",
          switchLanguage:
            locale === "en" ? "Leer en español" : "Read in English",
          work: copy.navigation.work,
          expertise: copy.capabilities.title,
          about: copy.navigation.about,
          contact: copy.navigation.contact,
          motionPreference: copy.motionPreference,
        }}
      />
      <main id="main-content" tabIndex={-1} className={styles.main}>
        <EditionNotice locale={locale} label={copy.notice} className={styles.draftNotice} />

        <section
          id="hero"
          className={`${styles.hero} ${viewportStyles.hero}`}
          aria-labelledby="hero-title"
          data-scene-experience=""
        >
          <div className={`${styles.heroCopy} ${viewportStyles.copy}`}>
            <p className={`${styles.heroIdentity} ${viewportStyles.identity}`}>
              {profile.name[locale]} / {profile.role[locale]}
            </p>

            <h1
              id="hero-title"
              className={`${styles.heroTitle} ${viewportStyles.title} ${kineticStyles.root}`}
              data-kinetic-reveal=""
            >
              <span data-scene-copy="01" data-kinetic-item="1">{copy.hero.title}</span>
              <span data-scene-copy="02" data-kinetic-item="2" aria-hidden="true">
                {copy.hero.scene02.title}
              </span>
              <span data-scene-copy="03" data-kinetic-item="3" aria-hidden="true">
                {copy.hero.scene03.title}
              </span>
              <span
                className={kineticStyles.caret}
                data-kinetic-caret=""
                aria-hidden="true"
                hidden
              />
            </h1>

            <div className={`${styles.heroDescriptions} ${viewportStyles.descriptions}`}>
              <p data-scene-copy="01" className={styles.heroDescription}>
                {copy.hero.description}
              </p>
              <p
                data-scene-copy="02"
                className={styles.heroDescription}
                aria-hidden="true"
              >
                {copy.hero.scene02.description}
              </p>
              <p
                data-scene-copy="03"
                className={styles.heroDescription}
                aria-hidden="true"
              >
                {copy.hero.scene03.description}
              </p>
            </div>

            <div className={`${styles.heroActions} ${viewportStyles.actions}`}>
              <a className={`${styles.heroPrimary} ${motionStyles.ctaPrimary}`} href="#work">
                {copy.hero.workCta}
                <HeroCtaArrow />
              </a>
              <a className={styles.heroSecondary} href="#contact">
                {copy.hero.contactCta}
              </a>
            </div>
          </div>

          <Scene01Preview
            className={`${styles.heroMedia} ${viewportStyles.media}`}
            captionClassName={`${styles.heroCaption} ${viewportStyles.caption}`}
            fitViewport
            imageAlt={
              locale === "en"
                ? "Blender poster: flat frontal portrait made of dots"
                : "Poster de Blender: retrato frontal plano formado por puntos"
            }
            experience={{
              sceneOne: {
                title: copy.hero.title,
                description: copy.hero.description,
                posterAlt:
                  locale === "en"
                    ? "Scene 01: flat frontal portrait made of dots"
                    : "Escena 01: retrato frontal plano formado por puntos",
              },
              sceneTwo: {
                title: copy.hero.scene02.title,
                description: copy.hero.scene02.description,
                posterAlt:
                  locale === "en"
                    ? "Scene 02: side portrait working at a desk, made of dots"
                    : "Escena 02: retrato de perfil trabajando en un escritorio, formado por puntos",
              },
              sceneThree: {
                title: copy.hero.scene03.title,
                description: copy.hero.scene03.description,
                posterAlt:
                  locale === "en"
                    ? "Scene 03: portrait working at a dashboard monitor, made of dots"
                    : "Escena 03: retrato trabajando ante un monitor con paneles, formado por puntos",
              },
              controls: copy.hero.controls,
            }}
            caption
          />
        </section>

        <SelectedWork locale={locale} />

        <CapabilitiesSection locale={locale} />

        <AboutSection locale={locale} copy={copy.about} cv={cv} />

        <ContactSection locale={locale} />
      </main>

      <SiteFooter locale={locale} />
      <div id="contact-notifications" />
    </div>
  );
}
