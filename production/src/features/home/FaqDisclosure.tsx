"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { useMotionPreference } from "../../components/ui/MotionPreferenceProvider";
import styles from "./FaqSection.module.css";

export function FaqDisclosure({ children }: { children: ReactNode }) {
  const { reducedMotion } = useMotionPreference();
  const finishAnimation = useRef<(() => void) | null>(null);
  const animation = useRef<Animation | null>(null);
  const targetOpen = useRef(false);

  useEffect(() => {
    if (reducedMotion) finishAnimation.current?.();
    return () => finishAnimation.current?.();
  }, [reducedMotion]);

  function toggle(event: MouseEvent<HTMLDetailsElement>) {
    const detail = event.currentTarget;
    const summary = detail.firstElementChild;
    if (!(summary instanceof HTMLElement) || !(event.target instanceof Node) || !summary.contains(event.target)) return;
    if (reducedMotion || typeof detail.animate !== "function") return;

    event.preventDefault();
    const expanded = animation.current ? !targetOpen.current : !detail.open;
    const from = detail.getBoundingClientRect().height;
    animation.current?.cancel();
    targetOpen.current = expanded;
    if (!expanded && detail.contains(document.activeElement)) summary.focus({ preventScroll: true });

    // Keep the real answer in layout during the closing animation.
    detail.open = true;
    const to = expanded
      ? detail.getBoundingClientRect().height
      : summary.getBoundingClientRect().height + detail.offsetHeight - detail.clientHeight;
    detail.dataset.faqAnimating = expanded ? "open" : "closed";

    const current = detail.animate({ height: [`${from}px`, `${to}px`] }, {
      duration: 240,
      easing: "cubic-bezier(0.2, 0, 0, 1)",
    });
    animation.current = current;
    const finish = () => {
      detail.open = expanded;
      current.cancel();
      delete detail.dataset.faqAnimating;
      finishAnimation.current = null;
      animation.current = null;
    };
    finishAnimation.current = finish;
    current.onfinish = finish;
  }

  return <details className={styles.item} onClick={toggle}>{children}</details>;
}
