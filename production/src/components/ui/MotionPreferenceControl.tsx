"use client";

import type { MotionPreference } from "./MotionPreferenceProvider";
import { useMotionPreference } from "./MotionPreferenceProvider";
import styles from "./MotionPreferenceControl.module.css";

type MotionPreferenceControlProps = {
  id: string;
  className?: string;
  labels: {
    label: string;
    system: string;
    reduce: string;
    full: string;
  };
};

export function MotionPreferenceControl({
  id,
  className,
  labels,
}: MotionPreferenceControlProps) {
  const { preference, setPreference } = useMotionPreference();

  return (
    <label className={[styles.control, className].filter(Boolean).join(" ")}>
      <span>{labels.label}</span>
      <select
        id={id}
        value={preference}
        onChange={(event) => setPreference(event.currentTarget.value as MotionPreference)}
      >
        <option value="system">{labels.system}</option>
        <option value="reduce">{labels.reduce}</option>
        <option value="full">{labels.full}</option>
      </select>
    </label>
  );
}
