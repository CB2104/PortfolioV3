import type { CapabilityFigureKind } from "../../content/types";
import type { Locale } from "../../i18n/locales";
import { cartRecord, dossierRecordsCopy as copy, particleRecord, verificationRecord } from "../../content/dossier-records";
import styles from "./TechnicalRecords.module.css";

export function TechnicalRecords({ kind, locale }: { kind: CapabilityFigureKind; locale: Locale }) {
  if (kind !== "interface-anatomy" && kind !== "motion-study" && kind !== "quality-gates") return null;
  const record = kind === "interface-anatomy" ? cartRecord : kind === "motion-study" ? particleRecord : verificationRecord;
  return (
    <div className={styles.section}>
      <h5 className={styles.label}>{copy.heading[locale]}</h5>
      <details className={styles.record}>
        <summary className={styles.summary}>
          <span>{record.title[locale]}</span><span className={styles.indicator} aria-hidden="true" />
        </summary>
        <div className={styles.body}>
          <p className={styles.label}>{record.status[locale]}</p>
          {kind === "interface-anatomy" && <>
            <p>{cartRecord.description[locale]}</p>
            <p className={styles.path}>{cartRecord.path}</p>
            <pre className={styles.code}><code>{cartRecord.excerpt}</code></pre>
            <ul className={styles.annotations}>{cartRecord.annotations.map(note => <li key={note.en}>{note[locale]}</li>)}</ul>
            <a className={styles.link} href={cartRecord.href}>{copy.source[locale]} <span aria-hidden="true">↗</span></a>
          </>}
          {kind === "motion-study" && <>
            <p>{particleRecord.description[locale]}</p>
            <div className={styles.architecture}>
              <p className={styles.model}><code>{particleRecord.model}</code></p>
              <ul className={styles.consumers}>{particleRecord.consumers.map(consumer => <li key={consumer.name}><strong>{consumer.name}</strong><span>{consumer.detail[locale]}</span></li>)}</ul>
            </div>
            <h6 className={styles.label}>{copy.architectureContext[locale]}</h6>
            <p>{particleRecord.boundaries[locale]}</p>
            <dl className={styles.terms}>
              <div><dt>{copy.benefit[locale]}</dt><dd>{particleRecord.benefit[locale]}</dd></div>
              <div><dt>{copy.tradeOff[locale]}</dt><dd>{particleRecord.tradeOff[locale]}</dd></div>
            </dl>
            <h6 className={styles.label}>{particleRecord.caseStudy.title[locale]}</h6>
            <time className={styles.label} dateTime={particleRecord.caseStudy.date}>{copy.date[locale]}</time>
            <dl className={styles.terms}>
              <div><dt>{copy.caseFinding[locale]}</dt><dd>{particleRecord.caseStudy.finding[locale]}</dd></div>
              <div><dt>{copy.caseCorrection[locale]}</dt><dd>{particleRecord.caseStudy.correction[locale]}</dd></div>
              <div><dt>{copy.caseVerification[locale]}</dt><dd>{particleRecord.caseStudy.verification[locale]}</dd></div>
            </dl>
          </>}
          {kind === "quality-gates" && <>
            <time className={styles.label} dateTime={verificationRecord.date}>{copy.date[locale]}</time>
            <p className={styles.total}>{verificationRecord.suites.reduce((sum,suite)=>sum+suite.passed,0)} / {verificationRecord.suites.reduce((sum,suite)=>sum+suite.total,0)} <span>{copy.testCount[locale]}</span></p>
            <dl className={styles.suites}>{verificationRecord.suites.map(suite => <div key={suite.name}><dt>{suite.name}</dt><dd>{suite.passed}/{suite.total}</dd></div>)}</dl>
            <h6 className={styles.label}>{copy.checks[locale]}</h6>
            <dl className={styles.checks}>{verificationRecord.checks.map(check => <div key={check.command}><dt><code>{check.command}</code></dt><dd>{check.detail[locale]}</dd></div>)}</dl>
          </>}
          <p className={styles.limit}>{record.limitation[locale]}</p>
        </div>
      </details>
    </div>
  );
}
