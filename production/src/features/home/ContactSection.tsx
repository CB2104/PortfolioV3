import { ContactCurtain } from "./ContactCurtain";
import type { Locale } from "@/i18n";
import { contactCopy } from "./contact-copy";
import { getContactEmailConfig } from "./contact-email-config.server";
import { DirectCorrespondence } from "./DirectCorrespondence";
import { ContactMessageForm } from "./ContactMessageForm";
import { ContactPanel } from "./ContactPanel";
import styles from "./ContactSection.module.css";

export function ContactSection({ locale }: { locale: Locale }) {
  const text = contactCopy[locale];
  const canSendMessage = getContactEmailConfig() !== null;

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
      <div className={styles.layout} data-direct-only={!canSendMessage}>
        <div className={styles.intro}>
          <h3 className={styles.headline}>{text.heading}</h3>
          <p className={styles.description}>{text.intro}</p>
          <DirectCorrespondence locale={locale} />
        </div>
        <ContactPanel>
          {canSendMessage && <ContactMessageForm locale={locale} />}
        </ContactPanel>
      </div>
      <ContactCurtain />
    </section>
  );
}
