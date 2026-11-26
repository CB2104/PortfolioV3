import type { Locale } from "../../../i18n/locales";
import { qualityGates, qualityGatesCopy as copy } from "./quality-gates";
import styles from "./QualityGates.module.css";

/** Static server-rendered report; native disclosures reveal additional review criteria. */
export function QualityGates({ locale }: { locale: Locale }) {
  return (
    <div className={styles.report}>
      <div className={styles.reportHeader}>
        <span>{copy.heading[locale]}</span>
        <span>{copy.noRun[locale]}</span>
      </div>
      <ol className={styles.pipeline} aria-label={copy.heading[locale]}>
        {qualityGates.map((gate, index) => (
          <li className={styles.gate} key={gate.id}>
            <div className={styles.gateMain}>
              <span className={styles.index}>{String(index + 1).padStart(2, "0")}</span>
              <div className={styles.gateBody}>
                <h5 className={styles.gateTitle}>{gate.title[locale]}</h5>
                <p>{gate.purpose[locale]}</p>
                <code className={styles.command}>{gate.example}</code>
              </div>
            </div>
            <details className={styles.criteria}>
              <summary className={styles.inspect} aria-label={`${copy.inspect[locale]}: ${gate.title[locale]}`}>
                <span>{copy.inspect[locale]}</span>
                <span className={styles.sign} aria-hidden="true" />
              </summary>
              <div className={styles.criteriaBody}>
                <ul>{gate.checks.map(check => <li key={check.en}>{check[locale]}</li>)}</ul>
                <p className={styles.limit}><strong>{copy.limitation[locale]}</strong><span>{gate.limitation[locale]}</span></p>
              </div>
            </details>
          </li>
        ))}
      </ol>
      <p className={styles.principle}>{copy.principle[locale]}</p>
    </div>
  );
}
