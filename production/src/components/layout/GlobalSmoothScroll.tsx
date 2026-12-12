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
const homeDestinations = new Set(["#hero", "#work", "#capabilities", "#about", "#contact"]);
const pendingHomeAnchor = "portfolioPendingHomeAnchor";

function completeHomeAnchor(hash: string) {
  if (window.history.state?.[pendingHomeAnchor] !== hash) return;
  const state = { ...window.history.state };
  delete state[pendingHomeAnchor];
  window.history.replaceState(state, "");
}

function focusDestination(target: HTMLElement) {
  if (target.tabIndex < 0 && !target.hasAttribute("tabindex")) {
    target.tabIndex = -1;
    target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
  }
  target.focus({ preventScroll: true });
}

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
  const isHome = pathname === "/" || pathname === "/es";

  useEffect(() => {
    if (!isHome) return;
    let frame: number | undefined;
    const restore = () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      const { hash, href } = window.location;
      if (!homeDestinations.has(hash) || window.history.state?.[pendingHomeAnchor] !== hash) return;
      // Run after the browser has restored the entry's saved position.
      frame = requestAnimationFrame(() => {
        frame = undefined;
        if (window.location.href !== href || window.history.state?.[pendingHomeAnchor] !== hash) return;
        document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start", behavior: "instant" });
        completeHomeAnchor(hash);
      });
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => {
      window.removeEventListener("popstate", restore);
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [isHome]);

  useEffect(() => {
    if (reducedMotion || !isEntranceComplete) return;
    gsap.registerPlugin(ScrollTrigger);
    let destination: { target: HTMLElement; onComplete?: () => void } | undefined;

    // Keep the native document dimensions and overflow locks. The optional
    // vendor stylesheet would change the existing html/body height contract.
    const lenis: Lenis = new Lenis({
      autoRaf: false,
      smoothWheel: true,
      syncTouch: false,
      lerp: 0.1,
      infinite: false,
      anchors: false, // Same-page Home links are handled after any native dialog closes.
      autoToggle: false,
      allowNestedScroll: true,
      naiveDimensions: true,
      respectReducedMotion: false, // The portfolio provider resolves System / Full / Reduced.
      prevent: (node) => node.matches("dialog, input, textarea, select, [data-lenis-prevent]"),
      virtualScroll: ({ event }) => {
        if (document.hidden || documentScrollLocked()) return false;
        if (event instanceof WheelEvent && (event.ctrlKey || event.metaKey)) return false;
        if (destination && event instanceof WheelEvent) cancelInertia();
        // An exact native write may have occurred before its scroll event.
        if (event instanceof WheelEvent && lenis.isScrolling !== "smooth" && lenis.animatedScroll !== lenis.actualScroll) {
          lenis.resize();
        }
        return true;
      },
    });

    const cancelInertia = () => {
      destination = undefined;
      if (lenis.isScrolling !== "smooth") return;
      // Public API only. Stop/start synchronously cancels the tween and adopts
      // the actual position, without taking ownership of the native body lock.
      lenis.stop();
      lenis.start();
    };
    const scrollToElement = (target: HTMLElement, onComplete?: () => void) => {
      if (document.hidden || documentScrollLocked()) return false;
      cancelInertia();
      destination = { target, onComplete };
      lenis.resize();
      lenis.scrollTo(target, {
        duration: 0.5,
        lerp: 0,
        easing: (time) => 1 - (1 - time) ** 3,
        onComplete: () => { destination = undefined; onComplete?.(); },
      });
      return true;
    };
    const unregister = registerScrollInertiaController({ cancelInertia, scrollToElement });
    let lastScroll = window.scrollY;
    const unsubscribe = lenis.on("scroll", () => {
      const actual = window.scrollY;
      if (actual === lastScroll) return;
      lastScroll = actual;
      ScrollTrigger.update();
    });
    const tick = (time: number) => {
      if (document.hidden || (lenis.isScrolling === "smooth" && documentScrollLocked()) ||
        (destination?.target instanceof HTMLDetailsElement && !destination.target.open)) {
        cancelInertia();
        return;
      }
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    const beforeRefresh = () => { if (!destination) cancelInertia(); };
    const afterRefresh = () => { if (destination) scrollToElement(destination.target, destination.onComplete); };
    // Opening a disclosure refreshes pins and can change the active destination.
    ScrollTrigger.addEventListener("refreshInit", beforeRefresh);
    ScrollTrigger.addEventListener("refresh", afterRefresh);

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
    if (isHome) {
      // Bubble after React has closed the mobile index and released the document.
      window.addEventListener("click", (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
          event.altKey || event.shiftKey || !(event.target instanceof Element)) return;
        const anchor = event.target.closest<HTMLAnchorElement>("a[href^='#']");
        const hash = anchor?.getAttribute("href");
        if (!anchor || !hash || !homeDestinations.has(hash) || anchor.hasAttribute("download") ||
          (anchor.target && anchor.target !== "_self") || document.hidden || documentScrollLocked()) return;
        const target = document.getElementById(hash.slice(1));
        if (!target) return;

        event.preventDefault();
        if (window.location.hash !== hash) {
          const oldURL = window.location.href;
          window.history.pushState({ [pendingHomeAnchor]: hash }, "", hash);
          // The entrances listen for the destination before the document moves.
          window.dispatchEvent(new HashChangeEvent("hashchange", { oldURL, newURL: window.location.href }));
        }
        focusDestination(target);
        scrollToElement(target, () => completeHomeAnchor(hash));
      }, { signal: events.signal });
    }
    window.addEventListener("popstate", cancelInertia, options);
    window.addEventListener("hashchange", cancelInertia, options);
    window.addEventListener("pagehide", cancelInertia, options);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) cancelInertia();
    }, options);

    return () => {
      events.abort();
      gsap.ticker.remove(tick);
      ScrollTrigger.removeEventListener("refreshInit", beforeRefresh);
      ScrollTrigger.removeEventListener("refresh", afterRefresh);
      unregister();
      unsubscribe();
      lenis.destroy();
    };
  }, [reducedMotion, isEntranceComplete, pathname, isHome]);

  return null;
}
