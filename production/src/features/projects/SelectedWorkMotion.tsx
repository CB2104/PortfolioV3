"use client";

import { createContext, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useMotionPreference } from "../../components/ui/MotionPreferenceProvider";
import { createPreviewCoordinator, type PreviewCoordinator } from "./media/preview-coordinator";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export const SelectedWorkPreviewContext = createContext<PreviewCoordinator | null>(null);

export function SelectedWorkMotion({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  const scope = useRef<HTMLDivElement>(null);
  const revealedCards = useRef(new WeakSet<HTMLElement>());
  const { reducedMotion } = useMotionPreference();
  const [previewCoordinator] = useState(createPreviewCoordinator);

  useGSAP(
    () => {
      if (reducedMotion) return;
      const running = new Set<() => void>();

      const cards = scope.current?.querySelectorAll<HTMLElement>(
        "[data-project-card]",
      );

      cards?.forEach((card) => {
        const title = card.querySelector<HTMLElement>("[data-project-title]");
        const revealCard = (trigger: ScrollTrigger) => {
          if (!trigger.isActive || revealedCards.current.has(card)) return;
          revealedCards.current.add(card);

          const timeline = gsap.timeline({ paused: true });
          const media = card.querySelector("[data-project-media]");

          if (media) {
            timeline.fromTo(
              media,
              { y: 14, scale: 0.99, opacity: 0.78 },
              { y: 0, scale: 1, opacity: 1, duration: 0.56, ease: "power3.out" },
              0,
            );
          }

          const cleanup = () => {
            timeline.revert();
            running.delete(cleanup);
          };
          running.add(cleanup);
          timeline.eventCallback("onComplete", cleanup).play(0);
        };

        ScrollTrigger.create({
          trigger: title ?? card,
          start: "top 84%",
          end: "bottom 12%",
          onEnter: revealCard,
          onEnterBack: revealCard,
        });
      });

      return () => running.forEach((cleanup) => cleanup());
    },
    { scope, dependencies: [reducedMotion], revertOnUpdate: true },
  );

  return (
    <SelectedWorkPreviewContext.Provider value={previewCoordinator}>
      <div ref={scope} className={className}>
        {children}
      </div>
    </SelectedWorkPreviewContext.Provider>
  );
}
