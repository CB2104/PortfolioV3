"use client";

import { useMotionPreference } from "../../components/ui/MotionPreferenceProvider";
import styles from "./HeroMotion.module.css";

export function HeroCtaArrow() {
  const { reducedMotion } = useMotionPreference();

  return (
    <span
      className={styles.ctaArrow}
      aria-hidden="true"
      data-reduced-motion={reducedMotion}
    >
      ↗
    </span>
  );
}
