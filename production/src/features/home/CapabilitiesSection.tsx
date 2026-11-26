import type { ReactNode } from "react";
import { capabilities, dossierCopy, dossierEditorialNote } from "../../content/capabilities";
import { KineticSectionHeadline } from "../../components/ui/KineticSectionHeadline";
import { DossierMotion } from "./DossierMotion";
import { InterfaceAnatomy } from "./engineering-lab/InterfaceAnatomy";
import { SystemArchitecture } from "./engineering-lab/SystemArchitecture";
import { MotionStudy } from "./engineering-lab/MotionStudy";
import { ConnectedSystems } from "./engineering-lab/ConnectedSystems";
import { connectedSystemsCopy } from "./engineering-lab/connected-systems";
import { TechnicalRecords } from "./TechnicalRecords";
import { QualityGates } from "./engineering-lab/QualityGates";
import { architectureCopy } from "./engineering-lab/system-architecture";
import { anatomyCopy } from "./engineering-lab/interface-anatomy";
import { motionStudyCopy } from "./engineering-lab/motion-study";
import { qualityGatesCopy } from "./engineering-lab/quality-gates";
import type { CapabilityContent, DossierCapabilityEvidence } from "../../content/types";
import type { Locale } from "../../i18n/locales";
import styles from "./CapabilitiesSection.module.css";

function Evidence({ evidence, locale, primary = false }: { evidence: DossierCapabilityEvidence; locale: Locale; primary?: boolean }) {
  return (
    <div className={primary ? styles.primaryEvidence : styles.relatedEvidence}>
      {evidence.status && <p className={styles.evidenceStatus}>{evidence.status[locale]}</p>}
      <p className={styles.evidenceTitle}><strong>{evidence.label[locale]}</strong></p>
      <p className={styles.bodyCopy}>{evidence.detail[locale]}</p>
      {evidence.attribution && <p className={styles.pendingNote}>{evidence.attribution[locale]}</p>}
      {evidence.links.length > 0 && (
        <ul className={styles.evidenceLinks}>
          {evidence.links.map(link => <li key={link.href}><a href={link.href}>{link.label[locale]} <span aria-hidden="true">↗</span></a></li>)}
        </ul>
      )}
    </div>
  );
}

function TechnicalFigure({ capability, locale }: { capability: CapabilityContent; locale: Locale }) {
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
      <div className={styles.figurePlaceholder}>
        <p className={styles.figureLabel}>FIG. {chapter} — {figure.reference[locale]}</p>
        <h5 className={styles.figureTitle}>{figure.title[locale]}</h5>
        <p className={styles.evidenceStatus}>{entry.copy.prototype[locale]}</p>
      </div>
      <entry.Component locale={locale} />
      <figcaption className={styles.pendingNote}>{entry.copy.caption[locale]}</figcaption>
    </figure>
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
          <p className={styles.editorialMeta}>{dossierCopy.metadata[locale]}</p>
        </div>
      </div>
      <DossierMotion className={styles.dossier}>
        {capabilities.map((capability: CapabilityContent) => (
          <details key={capability.id} id={`capability-${capability.id}`} className={styles.capability} name="engineering-dossier" open={capability.chapter === "01"}>
            <summary className={styles.summary} aria-labelledby={`capability-${capability.id}-title`} aria-describedby={`capability-${capability.id}-summary capability-${capability.id}-technologies`}>
              <h3 className={styles.summaryGrid}>
                <span className={styles.number}>{capability.chapter}</span>
                <span id={`capability-${capability.id}-title`} className={styles.capabilityTitle}>{capability.title[locale]}</span>
                <span id={`capability-${capability.id}-summary`} className={styles.description}>{capability.headline[locale]}</span>
                <span id={`capability-${capability.id}-technologies`} className={styles.technologies}>
                  {capability.primaryStack.map((technology, index) => (
                    <span className={styles.technology} key={technology}>
                      {index > 0 && <span className={styles.techSeparator}> / </span>}{technology}
                    </span>
                  ))}
                </span>
                <span className={styles.indicator} aria-hidden="true" />
              </h3>
            </summary>
            <div className={styles.dossierPanel} data-editorial-panel>
              <div className={styles.knowledgeColumn}>
                <h4 className={styles.panelHeading}>{dossierCopy.knowledgeLabel[locale]}</h4>
                <div className={styles.contentBlock}>
                  <h5 className={styles.panelSubheading}>{dossierCopy.perspectiveLabel[locale]}</h5>
                  <p className={styles.perspective}>{capability.perspective[locale]}</p>
                </div>
                <div className={styles.contentBlock}>
                  <h5 className={styles.panelSubheading}>{dossierCopy.competenciesLabel[locale]}</h5>
                  <dl className={styles.competencies}>
                    {capability.competencies.map(item => (
                      <div key={item.title.en}>
                        <dt>{item.title[locale]}</dt>
                        <dd>{item.detail[locale]}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <div className={styles.contentBlock}>
                  <h5 className={styles.panelSubheading}>{dossierCopy.technologiesLabel[locale]}</h5>
                  <ul className={styles.panelTechnologies}>
                    {capability.technologies.map(technology => <li key={technology}>{technology}</li>)}
                  </ul>
                </div>
                <div className={styles.contentBlock}>
                  <h5 className={styles.panelSubheading}>{dossierCopy.focusLabel[locale]}</h5>
                  <p className={styles.bodyCopy}>{capability.focus[locale]}</p>
                </div>
              </div>
              <div className={styles.appliedColumn}>
                <h4 className={styles.panelHeading}>{dossierCopy.appliedLabel[locale]}</h4>
                <h5 className={styles.panelSubheading}>{dossierCopy.evidenceLabel[locale]}</h5>
                <Evidence evidence={capability.primaryEvidence} locale={locale} primary />
                <div className={styles.contentBlock}>
                  <h5 className={styles.panelSubheading}>{dossierCopy.decisionLabel[locale]}</h5>
                  <p className={styles.decisionTitle}><strong>{capability.decision.title[locale]}</strong></p>
                  <p className={styles.bodyCopy}>{capability.decision.description[locale]}</p>
                  <dl className={styles.decisionTerms}>
                    <div><dt>{dossierCopy.benefitLabel[locale]}</dt><dd>{capability.decision.benefit[locale]}</dd></div>
                    <div><dt>{dossierCopy.tradeOffLabel[locale]}</dt><dd>{capability.decision.tradeOff[locale]}</dd></div>
                  </dl>
                  {capability.decision.source && <a className={styles.decisionSource} href={capability.decision.source.href}>{capability.decision.source.label[locale]} <span aria-hidden="true">↗</span></a>}
                </div>
              </div>
              <div className={styles.lowerBlocks}>
                <TechnicalFigure capability={capability} locale={locale} />
                <TechnicalRecords kind={capability.figure.kind} locale={locale} />
                {capability.relatedWork.length > 0 && (
                  <div className={styles.contentBlock}>
                    <h5 className={styles.panelSubheading}>{dossierCopy.relatedLabel[locale]}</h5>
                    {capability.relatedWork.map(evidence => <Evidence key={evidence.projectId} evidence={evidence} locale={locale} />)}
                  </div>
                )}
              </div>
            </div>
          </details>
        ))}
      </DossierMotion>
      <aside className={styles.editorialNote} aria-labelledby="dossier-editorial-note">
        <div className={styles.noteHeading}>
          <p className={styles.editorialMeta}>{dossierEditorialNote.eyebrow[locale]}</p>
          <h3 id="dossier-editorial-note" className={styles.noteTitle}>{dossierEditorialNote.title[locale]}</h3>
        </div>
        <div className={styles.noteBody}>
          <p>{dossierEditorialNote.description[locale]}</p>
          <p><strong>{dossierEditorialNote.closing[locale]}</strong></p>
          <p className={styles.editorialMeta}>{dossierEditorialNote.metadata[locale]}</p>
        </div>
      </aside>
    </section>
  );
}
