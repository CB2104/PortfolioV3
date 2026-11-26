import type gsap from "gsap";
import SplitText from "gsap/SplitText";

const ease = "power3.out";

export function addEditorialTextReveal(
  timeline: gsap.core.Timeline,
  title: HTMLElement | null,
  paragraphs: Iterable<HTMLElement>,
) {
  const splits: SplitText[] = [];

  if (title) {
    const split = SplitText.create(title, {
      type: "words,chars",
      tag: "span",
      aria: "auto",
    });
    splits.push(split);
    timeline.fromTo(
      split.chars,
      { y: 9, opacity: 0, filter: "blur(1px)" },
      {
        y: 0,
        opacity: 1,
        filter: "blur(0px)",
        duration: 0.3,
        stagger: { amount: 0.16 },
        ease,
      },
      0,
    );
  }

  const lines = Array.from(paragraphs).flatMap((paragraph) => {
    if (paragraph.getClientRects().length === 0) return [];

    const split = SplitText.create(paragraph, {
      type: "lines",
      tag: "span",
      aria: "none",
    });
    splits.push(split);
    return split.lines;
  });

  if (lines.length) {
    timeline.fromTo(
      lines,
      { y: 7, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.28, stagger: { amount: 0.13 }, ease },
      0.07,
    );
  }

  return () => {
    splits.splice(0).forEach((split) => split.revert());
  };
}
