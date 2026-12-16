"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import type { Locale } from "@/i18n";
import { useMotionPreference } from "../../../components/ui/MotionPreferenceProvider";
import { contacts, durationMs, getMotionPhase, motionStudyCopy as copy, pointCount, returnStartMs, sampleMotionStudy } from "./motion-study";
import styles from "./MotionStudy.module.css";

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function MotionStudy({ locale }: { locale: Locale }) {
  const { reducedMotion } = useMotionPreference();
  // A preference change stops the study and resets its local preview.
  return <Study key={reducedMotion ? "reduce" : "full"} locale={locale} reducedMotion={reducedMotion} />;
}

function Study({ locale, reducedMotion }: { locale: Locale; reducedMotion: boolean }) {
  const [time, setTime] = useState(0);
  const [intensity, setIntensity] = useState(100);
  const [playing, setPlaying] = useState(false);
  const interactive = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const stageRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const positions = sampleMotionStudy(time, intensity);
  const phase = getMotionPhase(time);

  useEffect(() => {
    if (!playing || reducedMotion) return;
    const stage = stageRef.current;
    if (!stage) return;
    const disclosure = stage.closest("details");
    let frame = 0;
    let stopped = false;
    const start = performance.now();
    const stop = () => {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(frame);
      setPlaying(false);
    };
    const inViewport = () => {
      const rect = stage.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
    };
    const hidden = () => document.hidden || disclosure?.open === false || !stage.isConnected;
    const observer = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(entries => {
      if (entries.some(entry => !entry.isIntersecting)) stop();
    }) : undefined;
    observer?.observe(stage);
    const handleVisibility = () => { if (hidden()) stop(); };
    document.addEventListener("visibilitychange", handleVisibility);
    disclosure?.addEventListener("toggle", handleVisibility);
    const tick = (now: number) => {
      if (stopped) return;
      if (hidden() || (!observer && !inViewport())) { stop(); return; }
      const elapsed = Math.min(durationMs, Math.max(0, now - start));
      setTime(elapsed);
      if (elapsed >= durationMs) stop();
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(now => {
      if (hidden() || !inViewport()) stop();
      else tick(now);
    });
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      disclosure?.removeEventListener("toggle", handleVisibility);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [playing, reducedMotion]);

  return (
    <div className={styles.study}>
      <div className={styles.stage} ref={stageRef}>
        <div className={styles.stageHeader}><span>{copy.label[locale]}</span><span>{pointCount} {copy.points[locale]}</span></div>
        <svg className={styles.geometry} viewBox="0 0 320 220" aria-hidden="true" focusable="false">
          <path d="M160 12V208 M62 110H258" fill="none" stroke="#b9b9b9" strokeDasharray="3 5" />
          {Array.from({ length: pointCount }, (_, index) => (
            <circle key={index} cx={160 + (positions[index * 3] - 0.5) * 280} cy={110 + (positions[index * 3 + 1] - 0.5) * 280} r="1.85" fill="currentColor" />
          ))}
          {contacts.map((contact, index) => (
            <circle key={index} cx={160 + (contact.x - 0.5) * 280} cy={110 + (contact.y - 0.5) * 280} r="5" fill="none" stroke="#777" strokeWidth="0.75" />
          ))}
        </svg>
        <div className={styles.stageHeader}><span>{copy[phase][locale]}</span><span>{Math.round(time)} / {durationMs} ms</span></div>
      </div>
      <div className={styles.controls}>
        <button type="button" disabled={!interactive || reducedMotion} onClick={() => { if (playing) setPlaying(false); else { setTime(0); setPlaying(true); } }}>
          {copy[playing ? "stop" : "play"][locale]}
        </button>
        <button type="button" disabled={!interactive} onClick={() => { setPlaying(false); setTime(0); setIntensity(100); }}>{copy.reset[locale]}</button>
      </div>
      <div className={styles.rangeGroup}>
        <div className={styles.rangeField}>
          <label htmlFor={`${id}-intensity`}>{copy.intensity[locale]} <span>{intensity}%</span></label>
          <input id={`${id}-intensity`} type="range" min={0} max={100} step={5} value={intensity} disabled={!interactive} onChange={event => { setPlaying(false); setIntensity(event.currentTarget.valueAsNumber); }} />
        </div>
        <div className={styles.rangeField}>
          <label htmlFor={`${id}-time`}>{copy.time[locale]} <span>{Math.round(time)} ms</span></label>
          <input id={`${id}-time`} type="range" min={0} max={durationMs} step={1} value={Math.round(time)} disabled={!interactive} onChange={event => { setPlaying(false); setTime(event.currentTarget.valueAsNumber); }} />
        </div>
        <div className={styles.timing}><span>0 ms</span><span>{returnStartMs} ms · {copy.recovery[locale]}</span><span>{durationMs} ms</span></div>
      </div>
      {reducedMotion && <p className={styles.note}>{copy.reduced[locale]}</p>}
      <p className={styles.note}>{copy.principle[locale]}</p>
      <noscript><p className={styles.note}>{copy.noScript[locale]}</p></noscript>
    </div>
  );
}
