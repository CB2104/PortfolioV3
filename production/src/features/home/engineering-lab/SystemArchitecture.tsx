"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Locale } from "@/i18n";
import { architectureCopy as copy, architectureStages, changeRequestStep, getRequestStatus, lastRequestStep, requestPayload, type RequestScenario, type RequestStep } from "./system-architecture";
import styles from "./SystemArchitecture.module.css";

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function SystemArchitecture({ locale }: { locale: Locale }) {
  const [scenario, setScenario] = useState<RequestScenario>("valid");
  const [step, setStep] = useState<RequestStep>(0);
  const stages = useRef<HTMLOListElement>(null);
  const interactive = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const status = getRequestStatus(step, scenario);
  const selectScenario = (next: RequestScenario) => {
    setScenario(next);
    setStep(0);
  };
  const result = status === "rejected" ? copy.rejected[locale] : architectureStages[step].result[locale];

  useEffect(() => {
    const list = stages.current;
    const current = list?.children.item(step);
    if (!list || !current || list.scrollWidth <= list.clientWidth) return;
    const viewport = list.getBoundingClientRect();
    const stage = current.getBoundingClientRect();
    if (stage.left < viewport.left) list.scrollLeft += stage.left - viewport.left;
    else if (stage.right > viewport.right) list.scrollLeft += stage.right - viewport.right;
  }, [step]);
  return (
    <div className={styles.archLab}>
      <div className={styles.archRequest}>
        <div className={styles.archRequestTop}>
          <span className={styles.archLabel}>{copy.request[locale]}</span>
          <code>POST /notes</code>
        </div>
        <code className={styles.archPayload}>{JSON.stringify(requestPayload(scenario))}</code>
        <fieldset className={styles.archScenario} disabled={!interactive}>
          <legend className={styles.archLabel}>{copy.scenario[locale]}</legend>
          <div className={styles.archChoices}>
            {(["valid", "invalid"] as const).map((option) => (
              <label key={option} className={styles.archChoice}>
                <input type="radio" name="architecture-payload" value={option} checked={scenario === option} onChange={() => selectScenario(option)} />
                <span>{copy[option][locale]}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div className={styles.archResult} role="status" aria-atomic="true">
        <span className={styles.archLabel}>{copy.outcome[locale]} · {step + 1} / {architectureStages.length}</span>
        <strong>{architectureStages[step].title[locale]}</strong>
        <p>{result}</p>
      </div>
      <div className={styles.archControls}>
        <button type="button" disabled={!interactive} aria-disabled={step === 0} onClick={() => setStep(s => changeRequestStep(s, -1, scenario))}>← {copy.previous[locale]}</button>
        <button type="button" disabled={!interactive} onClick={() => setStep(0)}>{copy.reset[locale]}</button>
        <button type="button" disabled={!interactive} aria-disabled={step === lastRequestStep(scenario)} onClick={() => setStep(s => changeRequestStep(s, 1, scenario))}>{copy.next[locale]} →</button>
      </div>
      <ol ref={stages} className={styles.archStages} aria-label={copy.pipeline[locale]} tabIndex={0}>
        {architectureStages.map((stage, index) => {
          const state = index === step ? "current" : status === "rejected" && index > step ? "skipped" : index < step ? "visited" : "waiting";
          return (
            <li key={stage.id} className={styles.archStage} data-state={state} aria-current={state === "current" ? "step" : undefined}>
              <span className={styles.archNumber}>{String(index + 1).padStart(2, "0")}</span>
              <div className={styles.archStageBody}>
                <strong>{stage.title[locale]}</strong>
                <p>{stage.responsibility[locale]}</p>
              </div>
              <span className={styles.archState}>{copy[state][locale]}</span>
            </li>
          );
        })}
      </ol>
      <p className={styles.archPrinciple}>{copy.principle[locale]}</p>
      <noscript><p className={styles.archPrinciple}>{copy.noScript[locale]}</p></noscript>
    </div>
  );
}
