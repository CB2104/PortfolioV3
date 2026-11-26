import { KineticSectionHeadline } from "../../components/ui/KineticSectionHeadline";
import type { Locale } from "../../i18n/locales";
import { contactCopy } from "./contact-copy";
import { DirectCorrespondence } from "./DirectCorrespondence";
import { ContactMessageForm } from "./ContactMessageForm";
import styles from "./ContactSection.module.css";

export function ContactSection({ locale }: { locale: Locale }) {
  const text = contactCopy[locale];

  return (
    <section id="contact" aria-labelledby="contact-title" className={styles.section}>
      <header className={styles.header}>
        <h2 id="contact-title" className={styles.chapterTitle}>
          <span aria-hidden="true">05 / </span>{text.title}
        </h2>
        <span className={styles.headerRule} aria-hidden="true" />
        <p className={styles.availability}>
          <span className={styles.availabilityDot} aria-hidden="true" />
          {text.availability}
        </p>
      </header>
      <div className={styles.layout}>
        <div className={styles.intro}>
          <KineticSectionHeadline as="h3" text={text.heading} className={styles.headline} />
          <p className={styles.description}>{text.intro}</p>
          <DirectCorrespondence locale={locale} />
        </div>
        <ContactMessageForm locale={locale} />
      </div>
    </section>
  );
}
