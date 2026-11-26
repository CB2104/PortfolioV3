"use client";

import { useEffect, useSyncExternalStore, useRef, useState } from "react";
import type { ReactNode, KeyboardEvent } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { createKineticReveal, EDITORIAL_REVEAL_TIMING } from "../../components/ui/kinetic-reveal";
import { useMotionPreference } from "../../components/ui/MotionPreferenceProvider";
import { useSiteEntrance } from "../../components/layout/preloader/SiteEntranceProvider";
import styles from "./CapabilitiesSection.module.css";

gsap.registerPlugin(useGSAP);

const HORIZONTAL_TABS_QUERY = "(max-width: 850px)";
const ROTATION_SECONDS = 5;

function mediaStore(query: string, serverMatches: boolean) {
  return {
    subscribe(onChange: () => void) {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    getSnapshot: () => window.matchMedia(query).matches,
    getServerSnapshot: () => serverMatches,
  };
}

const viewport = mediaStore(HORIZONTAL_TABS_QUERY, false);

function subscribeToPageVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

const isPageVisible = () => document.visibilityState === "visible";
const isPageVisibleOnServer = () => false;

export type CapabilityTabItem = Readonly<{
  id: string;
  number: string;
  title: string;
  description: string;
  panel: ReactNode;
}>;

type CapabilitiesTabsProps = {
  items: readonly CapabilityTabItem[];
  initialSelectedId: string;
  tabListLabel: string;
};

export function CapabilitiesTabs({
  items,
  initialSelectedId,
  tabListLabel,
}: CapabilitiesTabsProps) {
  const [{ activeIndex, outgoingIndex }, setSelection] = useState(() => ({
    activeIndex: Math.max(0, items.findIndex((item) => item.id === initialSelectedId)),
    outgoingIndex: null as number | null,
  }));
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const [touching, setTouching] = useState(false);
  const isHorizontal = useSyncExternalStore(
    viewport.subscribe,
    viewport.getSnapshot,
    viewport.getServerSnapshot,
  );
  const { reducedMotion: reduceMotion } = useMotionPreference();
  const { isEntranceComplete } = useSiteEntrance();
  const revealedTitles = useRef(new WeakSet<HTMLElement>());
  const pageVisible = useSyncExternalStore(
    subscribeToPageVisibility,
    isPageVisible,
    isPageVisibleOnServer,
  );
  const orientation = isHorizontal ? "horizontal" : "vertical";
  const layoutRef = useRef<HTMLDivElement>(null);
  const tabListRef = useRef<HTMLDivElement>(null);
  const panelsRef = useRef<HTMLDivElement>(null);
  const tabNodes = useRef<(HTMLButtonElement | null)[]>([]);
  const panelNodes = useRef<(HTMLDivElement | null)[]>([]);
  const canRotate =
    items.length > 1 && inView && pageVisible && !reduceMotion &&
    !hovered && !pinned && !keyboardFocus && !touching;

  useEffect(() => {
    const layout = layoutRef.current;
    if (!layout) return;

    const section = layout.closest("section") ?? layout;
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
    });
    observer.observe(layout);

    const releaseTouch = () => setTouching(false);
    const updatePin = (event: MouseEvent) => {
      if (!(event.target instanceof Node)) return;
      if (!section.contains(event.target)) setPinned(false);
      else if (event.detail > 0) setPinned(true);
    };

    document.addEventListener("click", updatePin, true);
    document.addEventListener("pointerup", releaseTouch, true);
    document.addEventListener("pointercancel", releaseTouch, true);

    return () => {
      observer.disconnect();
      document.removeEventListener("click", updatePin, true);
      document.removeEventListener("pointerup", releaseTouch, true);
      document.removeEventListener("pointercancel", releaseTouch, true);
    };
  }, []);

  useGSAP(
    () => {
      const tabList = tabListRef.current;
      const tab = tabNodes.current[activeIndex];
      if (!tabList || !tab) return;

      const listBounds = tabList.getBoundingClientRect();
      const tabBounds = tab.getBoundingClientRect();
      const start = isHorizontal ? tabBounds.left - listBounds.left : tabBounds.top - listBounds.top;
      const end = isHorizontal ? tabBounds.right - listBounds.right : tabBounds.bottom - listBounds.bottom;
      const distance = start < 0 ? start : Math.max(0, end);
      if (distance) {
        tabList.scrollBy(isHorizontal ? { left: distance } : { top: distance });
      }
    },
    { scope: layoutRef, dependencies: [activeIndex, isHorizontal] },
  );

  useGSAP(
    () => {
      const fill = tabNodes.current[activeIndex]?.querySelector("[data-clock-fill]");
      if (!canRotate || !fill) return;

      const axis = isHorizontal ? "scaleX" : "scaleY";
      gsap.fromTo(fill, { [axis]: 0 }, {
        [axis]: 1,
        duration: ROTATION_SECONDS,
        ease: "none",
        onComplete: () => setSelection((current) => ({
          activeIndex: (current.activeIndex + 1) % items.length,
          outgoingIndex: current.activeIndex,
        })),
      });
    },
    {
      scope: layoutRef,
      dependencies: [activeIndex, canRotate, isHorizontal, items.length],
      revertOnUpdate: true,
    },
  );

  useGSAP(
    () => {
      const incoming = panelNodes.current[activeIndex];
      const outgoing = outgoingIndex === null ? null : panelNodes.current[outgoingIndex];
      const frame = panelsRef.current;
      if (!incoming || !outgoing || !frame) return;
      if (reduceMotion) {
        setSelection((current) => ({ ...current, outgoingIndex: null }));
        return;
      }

      const timeline = gsap.timeline({
        paused: true,
        onComplete: () => setSelection((current) => (
          current.activeIndex === activeIndex && current.outgoingIndex === outgoingIndex
            ? { ...current, outgoingIndex: null }
            : current
        )),
      });
      gsap.set(outgoing, { visibility: "visible", zIndex: 1 });
      gsap.set(incoming, { zIndex: 2 });
      timeline
        .to(outgoing, { y: -12, opacity: 0, duration: 0.14, ease: "power2.in" }, 0)
        .fromTo(incoming, { y: 18, opacity: 0 }, {
          y: 0, opacity: 1, duration: 0.38, ease: "power3.out",
        }, 0.04);

      if (isHorizontal) {
        timeline.fromTo(frame, { height: outgoing.offsetHeight }, {
          height: incoming.offsetHeight,
          duration: 0.28,
          ease: "power2.inOut",
        }, 0);
      }

      timeline.play(0);
    },
    {
      scope: layoutRef,
      dependencies: [activeIndex, outgoingIndex, isHorizontal, reduceMotion],
      revertOnUpdate: true,
    },
  );

  // The incoming panel only translates (no scale): local glyph coordinates
  // remain valid. Start with the panel entrance to avoid showing the full
  // title before the OVR reveal.
  useEffect(() => {
    const title = panelNodes.current[activeIndex]?.querySelector<HTMLElement>("[data-capability-title]");
    if (!isEntranceComplete || !title || revealedTitles.current.has(title)) return;
    if (typeof IntersectionObserver === "undefined") return;
    let disposed = false;
    let reveal: ReturnType<typeof createKineticReveal> | undefined;
    const observer = new IntersectionObserver((entries) => {
      if (disposed || revealedTitles.current.has(title) || !entries.some((entry) => entry.isIntersecting)) return;
      revealedTitles.current.add(title);
      observer.disconnect();
      if (reduceMotion || document.hidden) return;
      reveal = createKineticReveal(title, false, { timing: EDITORIAL_REVEAL_TIMING });
      reveal.onFrame({ from: 1, to: 1, progress: 1 });
    });
    observer.observe(title);
    return () => {
      disposed = true;
      observer.disconnect();
      reveal?.dispose();
    };
  }, [activeIndex, isEntranceComplete, reduceMotion]);

  const activateTab = (index: number, moveFocus = false) => {
    if (!items[index]) return;
    if (moveFocus) tabNodes.current[index]?.focus({ preventScroll: true });
    setSelection((current) => index === current.activeIndex ? current : {
      activeIndex: index,
      outgoingIndex: reduceMotion ? null : current.activeIndex,
    });
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    let nextIndex: number | undefined;

    if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = items.length - 1;
    } else if (orientation === "vertical" && event.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % items.length;
    } else if (orientation === "vertical" && event.key === "ArrowUp") {
      nextIndex = (currentIndex - 1 + items.length) % items.length;
    } else if (orientation === "horizontal" && event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % items.length;
    } else if (orientation === "horizontal" && event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + items.length) % items.length;
    }

    if (nextIndex === undefined) return;

    event.preventDefault();
    activateTab(nextIndex, true);
  };

  return (
    <div
      className={styles.layout}
      ref={layoutRef}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setHovered(false);
      }}
      onPointerDownCapture={(event) => {
        if (event.pointerType === "touch") setTouching(true);
      }}
      onFocusCapture={(event) => {
        if (event.target.matches(":focus-visible")) setKeyboardFocus(true);
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setKeyboardFocus(false);
      }}
    >
      <div
        className={styles.tabList}
        ref={tabListRef}
        role="tablist"
        aria-label={tabListLabel}
        aria-orientation={orientation}
      >
        {items.map((item, index) => {
          const isSelected = index === activeIndex;

          return (
            <button
              className={styles.tab}
              ref={(node) => { tabNodes.current[index] = node; }}
              id={`capability-tab-${item.id}`}
              key={item.id}
              type="button"
              role="tab"
              aria-label={`${item.number}. ${item.title}`}
              aria-describedby={isSelected && !isHorizontal ? `capability-description-${item.id}` : undefined}
              aria-selected={isSelected}
              aria-controls={`capability-panel-${item.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => activateTab(index)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              <span className={styles.tabHeading}>
                <span className={styles.indexNumber} aria-hidden="true">
                  {item.number}
                </span>
                <span className={styles.tabTitle}>{item.title}</span>
              </span>
              <span className={styles.tabDisclosure} aria-hidden="true">
                <span className={styles.tabDescriptionClip}>
                  <span className={styles.tabDescription} id={`capability-description-${item.id}`}>
                    {item.description}
                  </span>
                </span>
              </span>
              <span className={styles.tabClock} aria-hidden="true">
                <span className={styles.tabClockFill} data-clock-fill="" />
              </span>
            </button>
          );
        })}
      </div>

      <div className={styles.panels} ref={panelsRef}>
        {items.map((item, index) => (
          <div
            className={styles.panel}
            ref={(node) => { panelNodes.current[index] = node; }}
            id={`capability-panel-${item.id}`}
            key={item.id}
            role="tabpanel"
            aria-labelledby={`capability-tab-${item.id}`}
            tabIndex={index === activeIndex ? 0 : -1}
            data-active={index === activeIndex}
            aria-hidden={index !== activeIndex || undefined}
            inert={index !== activeIndex}
          >
            {item.panel}
          </div>
        ))}
      </div>
    </div>
  );
}
