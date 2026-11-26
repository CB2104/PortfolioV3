"use client";

import { AboutPortrait } from "./AboutPortrait";
import type { EvidenceItem } from "../../content/types";
import type { Locale } from "../../i18n/locales";
import type { AboutCopy } from "./home-preview-copy";
import styles from "./AboutSection.module.css";
export function AboutSection({
  locale,
  copy,
  cv,
}: {
  locale: Locale;
  copy: AboutCopy;
  cv?: EvidenceItem;
}) {
  return (
    <section id="about" aria-labelledby="about-title" className={styles.section}>
      <header className={styles.header}>
        <h2 id="about-title">{copy.title}</h2>
      </header>
      <div className={styles.layout}>
        <div className={styles.intro}>
          <p className={styles.lead}>{copy.lead}</p>
          <p>{copy.paragraphs[0]}</p>
        </div>
        <AboutPortrait locale={locale} />
        <div className={styles.body}>
          {copy.paragraphs.slice(1).map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {cv && (
            <div className={styles.cvRow}>
              <a className={styles.cv} href={cv.href} download>
                {locale === "es" ? "Descargar CV" : "Download CV"}
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
