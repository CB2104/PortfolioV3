import type { ReactNode } from "react";
import { ArrowUpRight, PanelsTopLeft } from "lucide-react";
import { capabilities, dossierCopy, dossierEditorialNote } from "../../content/capabilities";
import { BrandIcon } from "../../components/ui/BrandIcon";
import { KineticSectionHeadline } from "../../components/ui/KineticSectionHeadline";
import { TechnologyTags } from "../../components/ui/TechnologyTags";
import { DossierMotion } from "./DossierMotion";
import { InterfaceAnatomy } from "./engineering-lab/InterfaceAnatomy";
import { SystemArchitecture } from "./engineering-lab/SystemArchitecture";
import { MotionStudy } from "./engineering-lab/MotionStudy";
import { ConnectedSystems } from "./engineering-lab/ConnectedSystems";
import { connectedSystemsCopy } from "./engineering-lab/connected-systems";
import { QualityGates } from "./engineering-lab/QualityGates";
import { architectureCopy } from "./engineering-lab/system-architecture";
import { anatomyCopy } from "./engineering-lab/interface-anatomy";
import { motionStudyCopy } from "./engineering-lab/motion-study";
import { qualityGatesCopy } from "./engineering-lab/quality-gates";
import type { CapabilityContent, DossierCapabilityEvidence } from "../../content/types";
import type { Locale } from "@/i18n";
import styles from "./CapabilitiesSection.module.css";

function EvidenceLink({ evidence, locale }: { evidence: DossierCapabilityEvidence; locale: Locale }) {
  const { href } = evidence.links[0];
  const github = href.startsWith("https://github.com/");

  return (
    <a className={styles.evidenceLink} href={href}>
      <span className={styles.evidenceIcon}>
        {github ? <BrandIcon name="github" /> : <PanelsTopLeft aria-hidden="true" size={18} />}
      </span>
      <span className={styles.evidenceCopy}>
        <span className={styles.evidenceSource}>{github ? "GitHub" : "The Cesar Times"}</span>
        <span>{evidence.label[locale]}</span>
      </span>
      <ArrowUpRight aria-hidden="true" size={17} />
    </a>
  );
}

function TechnicalFigure({ capability, locale, notes }: { capability: CapabilityContent; locale: Locale; notes: ReactNode }) {
  const { figure, chapter } = capability;
  const figures = {
    "interface-anatomy": { Component: InterfaceAnatomy, copy: anatomyCopy },
    "system-architecture": { Component: SystemArchitecture, copy: architectureCopy },
    "motion-study": { Component: MotionStudy, copy: motionStudyCopy },
    "quality-gates": { Component: QualityGates, copy: qualityGatesCopy },
    "connected-systems": { Component: ConnectedSystems, copy: connectedSystemsCopy },
  } satisfies Record<CapabilityContent["figure"]["kind"], { Component: (props: { locale: Locale }) => ReactNode; copy: { prototype: Record<Locale, string>; caption: Record<Locale, string> } }>;
  const entry = figures[figure.kind];
  return (
    <figure className={styles.figure}>
      <div className={styles.figureHeading}>
        <p className={styles.figureLabel}>FIG. {chapter} — {figure.reference[locale]}</p>
        <h4 className={styles.figureTitle}>{figure.title[locale]}</h4>
        <p className={styles.evidenceStatus}>{entry.copy.prototype[locale]}</p>
      </div>
      <entry.Component locale={locale} />
      <figcaption className={styles.pendingNote}>
        <span className={styles.fullCaption}>{entry.copy.caption[locale]}</span>
        <details className={styles.compactNotes}>
          <summary>{locale === "es" ? "Notas técnicas" : "Technical notes"}</summary>
          <p>{entry.copy.caption[locale]}</p>
          {notes}
        </details>
      </figcaption>
    </figure>
  );
}

function PracticeNotes({ capability, locale }: { capability: CapabilityContent; locale: Locale }) {
  return (
    <dl className={styles.practiceNotes}>
      <div>
        <dt>{dossierCopy.benefitLabel[locale]}</dt>
        <dd>{capability.decision.benefit[locale]}</dd>
      </div>
      <div>
        <dt>{dossierCopy.tradeOffLabel[locale]}</dt>
        <dd>{capability.decision.tradeOff[locale]}</dd>
      </div>
    </dl>
  );
}

export function CapabilitiesSection({ locale }: { locale: Locale }) {
  return (
    <section className={styles.section} id="capabilities" aria-labelledby="capabilities-title">
      <header className={styles.header}>
        <p className={styles.chapterLabel}>03 / {dossierCopy.sectionLabel[locale]}</p>
        <span className={styles.headerRule} data-editorial-rule aria-hidden="true" />
      </header>
      <div className={styles.intro}>
        <KineticSectionHeadline id="capabilities-title" className={styles.sectionTitle} text={dossierCopy.heading[locale]} />
        <div className={styles.introBody}>
          <p className={styles.introCopy}>{dossierCopy.intro[locale]}</p>
        </div>
      </div>
      <DossierMotion className={styles.dossier}>
        {capabilities.map((capability: CapabilityContent) => (
          <details key={capability.id} id={`capability-${capability.id}`} className={styles.capability} name="engineering-dossier">
            <summary className={styles.summary} aria-labelledby={`capability-${capability.id}-title`} aria-describedby={`capability-${capability.id}-summary`}>
              <h3 className={styles.summaryGrid}>
                <span className={styles.number}>{capability.chapter}</span>
                <span id={`capability-${capability.id}-title`} className={styles.capabilityTitle}>{capability.title[locale]}</span>
                <span id={`capability-${capability.id}-summary`} className={styles.description}>{capability.headline[locale]}</span>
                <span className={styles.indicator} aria-hidden="true" />
              </h3>
            </summary>
            <div className={styles.dossierPanel} data-editorial-panel>
              <div className={styles.panelCopy}>
                <p className={styles.evidenceStatus}>{capability.primaryEvidence.status?.[locale]}</p>
                <p className={styles.bodyCopy}>{capability.decision.description[locale]}</p>
                <TechnologyTags technologies={capability.primaryStack} locale={locale} />
                <EvidenceLink evidence={capability.primaryEvidence} locale={locale} />
              </div>
              <div className={styles.practiceColumn}>
                <TechnicalFigure capability={capability} locale={locale} notes={<PracticeNotes capability={capability} locale={locale} />} />
                <PracticeNotes capability={capability} locale={locale} />
              </div>
            </div>
          </details>
        ))}
      </DossierMotion>
      <p className={styles.editorialNote}>{dossierEditorialNote.title[locale].replace("\n", " ")}</p>
    </section>
  );
}
