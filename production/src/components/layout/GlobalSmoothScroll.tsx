"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useMotionPreference } from "../ui/MotionPreferenceProvider";
import { useSiteEntrance } from "./preloader/SiteEntranceProvider";
import { registerScrollInertiaController } from "./document-scroll";

const nativeScrollKeys = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);

function documentScrollLocked() {
  // Both existing dialog controllers own their native overflow locks. Lenis
  // must not write document scroll while either is open.
  return Boolean(document.querySelector("dialog[open]")) ||
    [document.documentElement, document.body].some((element) =>
      ["hidden", "clip"].includes(element.style.overflowY) ||
      ["hidden", "clip"].includes(element.style.overflow),
    );
}

/** One instance per active locale layout; no wrapper or extra scroll container. */
export function GlobalSmoothScroll() {
  const { reducedMotion } = useMotionPreference();
  const { isEntranceComplete } = useSiteEntrance();
  const pathname = usePathname();

  useEffect(() => {
    if (reducedMotion || !isEntranceComplete) return;
    gsap.registerPlugin(ScrollTrigger);

    // Keep the native document dimensions and overflow locks. The optional
    // vendor stylesheet would change the existing html/body height contract.
    const lenis: Lenis = new Lenis({
      autoRaf: false,
      smoothWheel: true,
      syncTouch: false,
      lerp: 0.1,
      infinite: false,
      anchors: false, // Next Link / browser retain hash, history and focus behavior.
      autoToggle: false,
      allowNestedScroll: true,
      naiveDimensions: true,
      respectReducedMotion: false, // The portfolio provider resolves System / Full / Reduced.
      prevent: (node) => node.matches("dialog, input, textarea, select, [data-lenis-prevent]"),
      virtualScroll: ({ event }) => {
        if (document.hidden || documentScrollLocked()) return false;
        if (event instanceof WheelEvent && (event.ctrlKey || event.metaKey)) return false;
        // An exact native write may have occurred before its scroll event.
        if (event instanceof WheelEvent && lenis.isScrolling !== "smooth" && lenis.animatedScroll !== lenis.actualScroll) {
          lenis.resize();
        }
        return true;
      },
    });

    const cancelInertia = () => {
      if (lenis.isScrolling !== "smooth") return;
      // Public API only. Stop/start synchronously cancels the tween and adopts
      // the actual position, without taking ownership of the native body lock.
      lenis.stop();
      lenis.start();
    };
    const unregister = registerScrollInertiaController({ cancelInertia });
    let lastScroll = window.scrollY;
    const unsubscribe = lenis.on("scroll", () => {
      const actual = window.scrollY;
      if (actual === lastScroll) return;
      lastScroll = actual;
      ScrollTrigger.update();
    });
    const tick = (time: number) => {
      if (document.hidden || (lenis.isScrolling === "smooth" && documentScrollLocked())) {
        cancelInertia();
        return;
      }
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    ScrollTrigger.addEventListener("refreshInit", cancelInertia);

    const events = new AbortController();
    const options = { capture: true, passive: true, signal: events.signal } as const;
    // Do not let pending wheel inertia fight native scrollbar drag, touch,
    // keyboard focus/scroll, history navigation or a new link destination.
    window.addEventListener("pointerdown", cancelInertia, options);
    window.addEventListener("touchstart", cancelInertia, options);
    window.addEventListener("keydown", (event) => {
      if (nativeScrollKeys.has(event.key) || event.key === "Tab" || event.key === "Enter") cancelInertia();
    }, options);
    window.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest("a[href]")) cancelInertia();
    }, options);
    window.addEventListener("popstate", cancelInertia, options);
    window.addEventListener("hashchange", cancelInertia, options);
    window.addEventListener("pagehide", cancelInertia, options);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) cancelInertia();
    }, options);

    return () => {
      events.abort();
      gsap.ticker.remove(tick);
      ScrollTrigger.removeEventListener("refreshInit", cancelInertia);
      unregister();
      unsubscribe();
      lenis.destroy();
    };
  }, [reducedMotion, isEntranceComplete, pathname]);

  return null;
}
