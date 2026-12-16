"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { AboutPortrait, type AboutPortraitHandle } from "./AboutPortrait";
import { useMotionPreference } from "../../components/ui/MotionPreferenceProvider";
import { jumpToDocumentScroll, cancelScrollInertia } from "../../components/layout/document-scroll";
import { useSiteEntrance } from "../../components/layout/preloader/SiteEntranceProvider";
import type { EvidenceItem } from "../../content/types";
import type { Locale } from "@/i18n";
import type { AboutCopy } from "./home-preview-copy";
import { getAboutBustPreviewMode } from "./about-bust-preview";
import {
  ABOUT_CHAPTER_TARGETS,
  ABOUT_STACKED_GAZES,
  createAboutHaptics,
  getAboutStoryFrame,
  measureAboutGazes,
  type AboutChapterIndex,
} from "./about-story-motion";
import { getAboutNavigationPlan, getAboutNavigationProgress, getAboutScrollPosition } from "./about-chapter-navigation";
import { getAboutAnnotationFrame, getAboutAnnotationGeometry } from "./about-annotation-motion";
import { AboutResumeLink } from "./AboutResumeLink";
import { mountAboutEntrance } from "./about-entrance-motion";
import styles from "./AboutSection.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const compactLandscapeQuery = "(orientation: landscape) and (568px <= width < 1000px) and (max-height: 500px)";
const scrollKeys = new Set([
  "ArrowDown",
  "ArrowUp",
  "PageDown",
  "PageUp",
  "Home",
  "End",
  " ",
]);

export function AboutSection({
  locale,
  copy,
  cv,
}: {
  locale: Locale;
  copy: AboutCopy;
  cv?: EvidenceItem;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const entranceVisitedRef = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const portraitRef = useRef<AboutPortraitHandle>(null);
  const navigateRef =
    useRef<(index: AboutChapterIndex, trustedTouch: boolean) => void>(null);
  const chapterRef = useRef<AboutChapterIndex>(0);
  const progressRef = useRef(0);
  const { reducedMotion } = useMotionPreference();
  const { isEntranceComplete } = useSiteEntrance();
  const [chapter, setChapter] = useState<AboutChapterIndex>(0);
  const story = copy.story;

  useGSAP(
    () => {
      const root = rootRef.current;
      const panel = panelRef.current;
      const stage = stageRef.current;
      if (!root || !panel || !stage) return;

      const header = root
        .closest("main")
        ?.parentElement?.querySelector<HTMLElement>(":scope > header");
      const contact =
        root.parentElement?.querySelector<HTMLElement>("#contact");
      const masthead = panel.querySelector<HTMLElement>(":scope > header");
      const footer = panel.querySelector<HTMLElement>(":scope > footer");
      const portrait = stage.querySelector<HTMLElement>(
        "[data-about-portrait]",
      );
      const items = Array.from(
        stage.querySelectorAll<HTMLElement>("[data-about-chapter]"),
      );
      const bodies = items.map((item) =>
        item.querySelector<HTMLElement>("[data-about-body]"),
      );
      if (!masthead || !footer || !portrait || items.length !== 3) return;
      const annotationGraphic = stage.querySelector<SVGSVGElement>("[data-about-connectors]");
      const connectors = Array.from(stage.querySelectorAll<SVGGElement>("[data-about-connector]"));
      const rules = items.map((item) => item.querySelector<HTMLElement>("[data-about-rule]"));

      const orientation = window.matchMedia("(orientation: landscape)");
      const compactLandscape = window.matchMedia(compactLandscapeQuery);
      let previousOrientation = orientation.matches;
      const isRotating = () => orientation.matches !== previousOrientation;
      let aboutWasVisible = false;
      // A resize can move About offscreen before ScrollTrigger measures the new document.
      const visibility = new IntersectionObserver(([entry]) => {
        if (!isRotating()) aboutWasVisible = entry.isIntersecting;
      });
      visibility.observe(panel);
      const previewMode = getAboutBustPreviewMode();
      const [originHeading, intentionHeading, practiceHeading] = items.map((item) => item.querySelector("h3"));
      const measureGazes = () => {
        if (!previewMode || !originHeading || !intentionHeading || !practiceHeading) return;
        if (!compactLandscape.matches && !window.matchMedia("(min-width: 1000px)").matches) {
          portraitRef.current?.setGazeTargets(ABOUT_STACKED_GAZES);
          return;
        }

        const rect = portrait.getBoundingClientRect();
        const center = (heading: HTMLElement) => {
          const bounds = heading.getBoundingClientRect();
          return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
        };
        portraitRef.current?.setGazeTargets(measureAboutGazes(
          { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, width: rect.width, height: rect.height },
          [center(originHeading), center(intentionHeading), center(practiceHeading)],
        ));
      };

      const haptics = createAboutHaptics(navigator);

      let pin: ScrollTrigger | null = null;
      let measureFrame = 0;
      let upstreamRefreshFrame = 0;
      let disposed = false;
      let resuming = false;
      let previousSize = "";
      let navigation: gsap.core.Tween | null = null;
      let navigationTarget: AboutChapterIndex | null = null;
      let expectedScroll: number | null = null;
      let refreshInProgress = false;
      let scrollPulseFrame = 0;
      let annotationMeasureFrame = 0;
      const measureAnnotations = () => {
        annotationMeasureFrame = 0;
        if (disposed || !annotationGraphic) return;
        const bounds = annotationGraphic.getBoundingClientRect();
        const portraitBounds = portrait.getBoundingClientRect();
        const anatomical = window.matchMedia("(min-width: 1000px)").matches || compactLandscape.matches;
        connectors.forEach((connector, index) => {
          const rule = rules[index];
          const geometry = rule && getAboutAnnotationGeometry(
            index as AboutChapterIndex, bounds, portraitBounds, rule.getBoundingClientRect(), anatomical,
          );
          connector.toggleAttribute("data-geometry-ready", Boolean(geometry));
          if (!geometry) return;
          const { start, elbow, anchor } = geometry;
          connector.querySelector("path")?.setAttribute("d", `M ${start.x} ${start.y} H ${elbow.x} L ${anchor.x} ${anchor.y}`);
          connector.querySelector("[data-about-anchor]")?.setAttribute("transform", `translate(${anchor.x} ${anchor.y})`);
        });
      };
      const scheduleAnnotations = () => {
        if (!disposed && !annotationMeasureFrame) annotationMeasureFrame = requestAnimationFrame(measureAnnotations);
      };

      const activation = () => navigator.userActivation?.hasBeenActive === true;
      const clearIntent = () => {
        haptics.clearScrollIntent();
        if (scrollPulseFrame) cancelAnimationFrame(scrollPulseFrame);
        scrollPulseFrame = 0;
      };
      const paint = (progress: number, fromScroll = false) => {
        const frame = getAboutStoryFrame(progress);
        const previousChapter = chapterRef.current;
        progressRef.current = progress;
        panel.style.setProperty(
          "--about-progress",
          String(Math.max(0, Math.min(1, progress))),
        );
        items.forEach((item, index) => {
          const amount = frame.reveals[index] ?? 0;
          const annotation = getAboutAnnotationFrame(amount);
          item.style.setProperty("--chapter-reveal", String(annotation.text));
          item.style.setProperty("--chapter-mask", (1 - annotation.text) * 100 + "%");
          item.style.setProperty("--annotation-rule", String(annotation.rule));
          const connector = connectors[index];
          connector?.style.setProperty("--annotation-line", String(annotation.line));
          connector?.style.setProperty("--annotation-anchor", String(annotation.anchor));
          if (item.hasAttribute("data-revealing") !== (amount > 0)) scheduleAnnotations();
          item.toggleAttribute("data-revealing", amount > 0);
          bodies[index]?.setAttribute(
            "aria-hidden",
            String(index !== frame.chapter),
          );
        });
        portraitRef.current?.setStoryProgress(reducedMotion ? null : progress);
        if (previousChapter === frame.chapter) return;
        chapterRef.current = frame.chapter;
        setChapter(frame.chapter);
        scheduleAnnotations();
        if (fromScroll && !reducedMotion && !refreshInProgress && !scrollPulseFrame) {
          // Let the browser deliver passive input when compositor scrolling wins the race.
          scrollPulseFrame = requestAnimationFrame(() => {
            scrollPulseFrame = 0;
            haptics.pulse(
              "scroll",
              performance.now(),
              !reducedMotion,
              activation(),
            );
          });
        }
      };

      const cancelNavigation = () => {
        navigation?.kill();
        navigation = null;
        navigationTarget = null;
        expectedScroll = null;
        clearIntent();
      };
      const syncPin = () => {
        if (pin && pin.isActive) paint(pin.progress);
      };
      const interruptPinnedNavigation = () => {
        if (navigationTarget === null || !pin) return;
        cancelNavigation();
        syncPin();
      };
      const settleFlowNavigation = () => {
        if (navigationTarget === null || pin) return;
        cancelNavigation();
        paint(ABOUT_CHAPTER_TARGETS[chapterRef.current]);
      };
      const detectExternalScroll = () => {
        // Scrollbar dragging, anchor navigation, and other native scroll input
        // can move the page without a wheel or touchmove event.
        if (!isRotating() && navigationTarget !== null && pin && expectedScroll !== null &&
            Math.abs(window.scrollY - expectedScroll) > 2) {
          interruptPinnedNavigation();
        }
      };
      const markScroll = (event: Event) => {
        const target = event.target;
        if (!pin || !event.isTrusted) return;
        const bounds = root.getBoundingClientRect();
        if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) return;
        if (
          event instanceof KeyboardEvent &&
          (!scrollKeys.has(event.key) ||
            (target instanceof Element &&
              target.closest(
                "input, textarea, select, button, [contenteditable]",
              )))
        )
          return;
        interruptPinnedNavigation();
        // Only a trusted touch scroll can arm a chapter vibration. Mouse/keyboard
        // still keep the existing navigation cancellation behavior.
        if (!reducedMotion && event.type === "touchmove") {
          haptics.noteScrollIntent(performance.now());
        } else {
          clearIntent();
        }
      };
      const beginRefresh = () => {
        refreshInProgress = true;
        if (pin && navigationTarget !== null && !isRotating()) cancelNavigation();
        clearIntent();
      };
      const finishRefresh = () => {
        refreshInProgress = false;
        measureGazes();
        scheduleAnnotations();
        if (navigationTarget === null && !resuming && !measureFrame && !isRotating()) syncPin();
      };

      const removePin = () => {
        pin?.kill(true);
        pin = null;
        delete panel.dataset.storyPinned;
      };
      const stickyHeight = () => {
        if (!header || getComputedStyle(header).position !== "sticky") return 0;
        return Math.ceil(header.getBoundingClientRect().height);
      };
      const scrollerHeight = () =>
        Math.floor(
          Math.min(
            window.innerHeight,
            window.visualViewport?.height ?? window.innerHeight,
          ),
        );
      const measure = () => {
        measureFrame = 0;
        if (disposed) return;
        scheduleAnnotations();
        const headerHeight = stickyHeight();
        const usable = scrollerHeight() - headerHeight - 1;
        const scale = window.visualViewport?.scale ?? 1;
        const rotated = isRotating();
        const signature = [
          root.clientWidth,
          usable,
          scale,
          orientation.matches,
          compactLandscape.matches,
          masthead.offsetHeight,
          footer.offsetHeight,
        ].join("/");
        if (signature === previousSize) {
          measureGazes();
          return;
        }
        previousSize = signature;
        const rotatedSelection = rotated ? navigationTarget : null;
        previousOrientation = orientation.matches;
        clearIntent();
        // Rotation invalidates the tween's offsets but preserves the selected chapter.
        if (rotatedSelection !== null) {
          cancelNavigation();
        } else if (navigationTarget !== null) {
          if (pin) interruptPinnedNavigation();
          else settleFlowNavigation();
        }
        const previousProgress = rotatedSelection === null ? progressRef.current : ABOUT_CHAPTER_TARGETS[rotatedSelection];
        const bounds = panel.getBoundingClientRect();
        const keepAbout = rotatedSelection !== null || pin?.isActive === true || (rotated && (
          aboutWasVisible || (bounds.bottom > headerHeight && bounds.top < scrollerHeight())
        ));
        const contactTop = contact?.getBoundingClientRect().top;
        const atContactAnchor =
          location.hash === "#contact" &&
          contactTop !== undefined &&
          Math.abs(contactTop - headerHeight) <= 40;
        const restoreContact = () => {
          if (!atContactAnchor || !contact) return;
          const offset = contact.getBoundingClientRect().top - contactTop;
          if (Math.abs(offset) > 1)
            jumpToDocumentScroll(window.scrollY + offset);
        };
        root.style.setProperty("--about-header-height", headerHeight + "px");
        panel.style.setProperty("--about-usable", usable + "px");

        // Measure the real grid with all three translations reserving space.
        // A short panel or enlarged text can reject pinning without changing composition.
        panel.toggleAttribute(
          "data-viewport-fit",
          !reducedMotion && isEntranceComplete && usable > 0 && scale <= 1.01,
        );
        const minPortrait = Number.parseFloat(
          getComputedStyle(stage).getPropertyValue("--about-min-portrait"),
        );
        const hasSpace = () =>
          panel.scrollHeight <= panel.clientHeight + 1 &&
          stage.scrollHeight <= stage.clientHeight + 1 &&
          Math.min(portrait.clientWidth, portrait.clientHeight) >= minPortrait;
        let fits = panel.hasAttribute("data-viewport-fit");
        if (fits && compactLandscape.matches) {
          // The short layout displays one body at a time. Test each body before pinning.
          panel.setAttribute("data-about-measuring", "");
          fits = items.every((item, index) => {
            item.setAttribute("data-about-fit-active", "");
            const body = bodies[index]?.getBoundingClientRect();
            const stageBottom = stage.getBoundingClientRect().bottom;
            const result = hasSpace() && Boolean(body && body.height && body.bottom <= stageBottom + 1);
            item.removeAttribute("data-about-fit-active");
            return result;
          });
          panel.removeAttribute("data-about-measuring");
        } else if (fits) {
          fits = hasSpace();
        }
        if (!fits) {
          const hadPin = Boolean(pin);
          removePin();
          panel.removeAttribute("data-viewport-fit");
          if (hadPin) {
            ScrollTrigger.refresh();
            restoreContact();
          }
          if (keepAbout && !atContactAnchor) {
            jumpToDocumentScroll(window.scrollY + panel.getBoundingClientRect().top - headerHeight);
          }
          // A non-pinned layout must never be left with a partially clipped
          // paragraph when a resize interrupted the scroll timeline.
          if (rotatedSelection !== null) {
            paint(previousProgress);
          } else if (hadPin || getAboutStoryFrame(previousProgress).reveals[chapterRef.current] < 1) {
            paint(ABOUT_CHAPTER_TARGETS[chapterRef.current]);
          }
          measureGazes();
          return;
        }

        resuming = true;
        try {
          if (!pin) {
            pin = ScrollTrigger.create({
              id: "about-story",
              trigger: panel,
              pin: panel,
              pinSpacing: true,
              start: () => "top " + stickyHeight() + "px",
              end: () => "+=" + Math.round(scrollerHeight() * 1.65),
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                if (resuming || refreshInProgress || isRotating()) return;
                // Programmatic navigation follows the same scroll-driven story,
                // but only genuine touch scrolling is eligible for scroll haptics.
                paint(self.progress, navigationTarget === null);
              },
            });
            panel.dataset.storyPinned = "true";
          }
          ScrollTrigger.refresh();
          restoreContact();
          if (keepAbout && !atContactAnchor) {
            const top = pin.start + Math.round((pin.end - pin.start) * previousProgress);
            jumpToDocumentScroll(top);
          }
          ScrollTrigger.update();
          if (navigationTarget === null && keepAbout && !atContactAnchor) paint(previousProgress);
          else if (navigationTarget === null && pin.isActive) paint(pin.progress);
        } finally {
          resuming = false;
        }
      };
      const schedule = () => {
        if (!disposed && !measureFrame)
          measureFrame = requestAnimationFrame(measure);
      };

      navigateRef.current = (index, trustedTouch) => {
        const plan = getAboutNavigationPlan(progressRef.current, index, navigationTarget);
        if (!plan) return;
        cancelNavigation();
        navigationTarget = index;
        haptics.pulse(
          "selection",
          performance.now(),
          !reducedMotion,
          trustedTouch && activation(),
        );

        // Cancel residual wheel inertia before the existing GSAP clock owns scroll.
        cancelScrollInertia();
        const startScroll = window.scrollY;
        const activePin = pin;
        const startStoryScroll = activePin ? getAboutScrollPosition(activePin, plan.start) : startScroll;
        const updateNavigation = (fraction: number) => {
          if (navigationTarget !== index || disposed || isRotating()) return;
          if (document.querySelector("dialog[open]")) {
            if (activePin) interruptPinnedNavigation();
            else settleFlowNavigation();
            return;
          }
          if (activePin && expectedScroll !== null && Math.abs(window.scrollY - expectedScroll) > 2) {
            interruptPinnedNavigation();
            return;
          }
          const progress = getAboutNavigationProgress(plan, fraction);
          if (activePin && pin === activePin) {
            // One scroll writer: GSAP animates a scalar, native scroll drives
            // ScrollTrigger. No ScrollToPlugin or competing video timeline.
            const storyScroll = getAboutScrollPosition(activePin, progress);
            // In case the user clicked a partially visible panel before its pin
            // starts, blend the initial offset away rather than jumping to it.
            const top = storyScroll + (startScroll - startStoryScroll) * (1 - fraction);
            expectedScroll = top;
            jumpToDocumentScroll(top);
            expectedScroll = window.scrollY;
            ScrollTrigger.update();
            // Use actual pin progress, including native pixel rounding.
            if (!refreshInProgress && navigationTarget === index && progressRef.current !== activePin.progress) {
              paint(activePin.progress);
            }
          } else {
            // No pin (including compact portrait): the same story is driven
            // directly by the tween, without moving the document.
            paint(progress);
          }
        };

        if (reducedMotion) {
          updateNavigation(1);
          cancelNavigation();
          return;
        }

        const clock = { fraction: 0 };
        navigation = gsap.to(clock, {
          fraction: 1,
          duration: plan.duration,
          ease: "power2.inOut",
          onUpdate: () => updateNavigation(clock.fraction),
          onComplete: () => {
            if (navigationTarget !== index || isRotating()) return;
            navigation = null;
            navigationTarget = null;
            expectedScroll = null;
            clearIntent();
          },
        });
      };

      panel.dataset.storyReady = "true";
      if (reducedMotion) paint(ABOUT_CHAPTER_TARGETS[chapterRef.current]);
      else paint(progressRef.current);
      const events = new AbortController();
      const signal = events.signal;
      // Dossier disclosures change the document geometry above this pinned panel.
      // Recalculate ScrollTrigger after the native toggle has updated layout.
      const capabilities = document.getElementById("capabilities");
      capabilities?.addEventListener("toggle", (event) => {
        if (!(event.target instanceof HTMLDetailsElement) || !pin) return;
        if (upstreamRefreshFrame) cancelAnimationFrame(upstreamRefreshFrame);
        upstreamRefreshFrame = requestAnimationFrame(() => {
          upstreamRefreshFrame = 0;
          if (!disposed && pin) ScrollTrigger.refresh();
        });
      }, { capture: true, signal });
      window.addEventListener("resize", schedule, { signal });
      orientation.addEventListener("change", schedule, { signal });
      window.addEventListener("pageshow", schedule, { signal });
      const onLocationChange = () => {
        interruptPinnedNavigation();
        settleFlowNavigation();
        clearIntent();
      };
      window.addEventListener("hashchange", onLocationChange, { signal });
      window.addEventListener("popstate", onLocationChange, { signal });
      window.addEventListener("scroll", detectExternalScroll, { passive: true, signal });
      window.addEventListener("click", (event) => {
        if (!(event.target instanceof Element)) return;
        const link = event.target.closest<HTMLAnchorElement>("a[href]");
        if (!link) return;
        clearIntent();
        if (link.getAttribute("href")?.startsWith("#")) onLocationChange();
      }, { capture: true, signal });
      window.addEventListener("wheel", markScroll, {
        passive: true,
        capture: true,
        signal,
      });
      window.addEventListener("touchmove", markScroll, {
        passive: true,
        capture: true,
        signal,
      });
      window.addEventListener("keydown", markScroll, { signal });
      window.visualViewport?.addEventListener("resize", schedule, { signal });
      ScrollTrigger.addEventListener("refreshInit", beginRefresh);
      ScrollTrigger.addEventListener("refresh", finishRefresh);
      const observer =
        typeof ResizeObserver === "undefined"
          ? null
          : new ResizeObserver(schedule);
      if (header) observer?.observe(header);
      observer?.observe(masthead);
      observer?.observe(footer);
      if (previewMode) observer?.observe(stage);
      const annotationObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(scheduleAnnotations);
      annotationObserver?.observe(stage);
      annotationObserver?.observe(portrait);
      rules.forEach((rule) => { if (rule) annotationObserver?.observe(rule); });
      void document.fonts?.ready.then(schedule);
      measure();
      scheduleAnnotations();

      return () => {
        disposed = true;
        events.abort();
        visibility.disconnect();
        observer?.disconnect();
        annotationObserver?.disconnect();
        if (annotationMeasureFrame) cancelAnimationFrame(annotationMeasureFrame);
        if (measureFrame) cancelAnimationFrame(measureFrame);
        if (upstreamRefreshFrame) cancelAnimationFrame(upstreamRefreshFrame);
        ScrollTrigger.removeEventListener("refreshInit", beginRefresh);
        ScrollTrigger.removeEventListener("refresh", finishRefresh);
        clearIntent();
        cancelNavigation();
        removePin();
        navigateRef.current = null;
        root.style.removeProperty("--about-header-height");
        panel.style.removeProperty("--about-usable");
        panel.style.removeProperty("--about-progress");
        panel.removeAttribute("data-viewport-fit");
        delete panel.dataset.storyReady;
        items.forEach((item, index) => {
          item.removeAttribute("data-revealing");
          item.style.removeProperty("--chapter-reveal");
          item.style.removeProperty("--chapter-mask");
          item.style.removeProperty("--annotation-rule");
          const connector = connectors[index];
          connector?.removeAttribute("data-geometry-ready");
          connector?.style.removeProperty("--annotation-line");
          connector?.style.removeProperty("--annotation-anchor");
          bodies[index]?.removeAttribute("aria-hidden");
        });
        portraitRef.current?.setStoryProgress(null);
      };
    },
    {
      scope: rootRef,
      dependencies: [reducedMotion, isEntranceComplete, locale],
      revertOnUpdate: true,
    },
  );

  // The aperture is independent of the pin and the narrative clock. The old
  // per-heading reveal is replaced here only, not across the rest of Home.
  useGSAP(() => {
    const root = rootRef.current;
    const panel = panelRef.current;
    if (!root || !panel || !isEntranceComplete || entranceVisitedRef.current) return;
    return mountAboutEntrance({
      root, panel, reducedMotion,
      markVisited: () => { entranceVisitedRef.current = true; },
      animate: (duration, update, complete) => {
        const clock = { progress: 0 };
        const tween = gsap.to(clock, {
          progress: 1, duration, ease: "none",
          onUpdate: () => update(clock.progress),
          onComplete: complete,
        });
        return () => { tween.kill(); };
      },
    });
  }, { scope: rootRef, dependencies: [isEntranceComplete, reducedMotion, locale], revertOnUpdate: true });

  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className={styles.section}
      ref={rootRef}
    >
      <div className={styles.panel} ref={panelRef}>
        <header className={styles.header}>
          <div className={styles.masthead}>
            <span>04 / {copy.title}</span>
            <span className={styles.edition}>The Cesar Times</span>
            <span className={styles.eyebrow}>
              {story.eyebrow}
              <span className={styles.scrollHint}> / {story.scrollHint}</span>
            </span>
          </div>
          <div className={styles.headlineRow}>
            <h2 id="about-title" className={styles.headline}>{story.title}</h2>
            <p className={styles.lead}>{copy.lead}</p>
          </div>
        </header>
        <div className={styles.stage} ref={stageRef}>
          <AboutPortrait locale={locale} entranceComplete={isEntranceComplete} ref={portraitRef} />
          <svg className={styles.annotationGraphic} data-about-connectors="" aria-hidden="true" focusable="false">
            {story.chapters.map((item) => (
              <g key={item.id} data-about-connector="" className={styles.annotationConnector}>
                <path className={styles.connectorLine} pathLength="1" fill="none" />
                <g data-about-anchor="" className={styles.connectorAnchor}>
                  <circle className={styles.anchorRing} r="6" />
                  <circle className={styles.anchorDot} r="2" />
                </g>
              </g>
            ))}
          </svg>
          <p className={styles.figureLabel} aria-hidden="true">
            <span>FIG. 01</span>
            <span className={styles.figureName}>{story.figure}</span>
            <span className={styles.figureChapter}>
              {story.chapters[chapter].label}
            </span>
          </p>
          <div
            className={styles.annotationLayer}
            role="group"
            aria-label={story.chapter}
          >
            {story.chapters.map((item, index) => {
              const active = chapter === index;
              const bodyId = "about-story-" + item.id;
              const number = "0" + (index + 1);
              return (
                <article
                  key={item.id}
                  data-about-chapter={item.id}
                  data-active={active}
                  className={styles.annotation}
                >
                  <h3 className={styles.chapterLabel}>
                    <span className={styles.staticLabel}>
                      {number} / {item.label}
                    </span>
                    <button
                      type="button"
                      className={styles.chapterButton}
                      onClick={(event) =>
                        navigateRef.current?.(
                          index as AboutChapterIndex,
                          event.nativeEvent.isTrusted &&
                            typeof PointerEvent !== "undefined" &&
                            event.nativeEvent instanceof PointerEvent &&
                            event.nativeEvent.pointerType === "touch",
                        )
                      }
                      aria-expanded={active}
                      aria-controls={bodyId}
                    >
                      <span>
                        <span
                          className={styles.chapterNumber}
                          aria-hidden="true"
                        >
                          {number} /{" "}
                        </span>
                        {item.label}
                      </span>
                      <span aria-hidden="true" className={styles.indicator}>
                        {active ? "−" : "+"}
                      </span>
                    </button>
                  </h3>
                  <span className={styles.annotationRule} data-about-rule="" aria-hidden="true" />
                  <div
                    id={bodyId}
                    className={styles.chapterBody}
                    data-about-body=""
                  >
                    <p className={styles.chapterTitle}>{item.title}</p>
                    <p>{item.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
        <footer className={styles.footer} data-motion={reducedMotion ? "reduced" : "full"}>
          <div className={styles.progress} aria-hidden="true">
            <span />
          </div>
          <div className={styles.footerRow}>
            {cv && (
              <div className={styles.resume}>
                <p className={styles.resumeLabel}>{story.resumeLabel}</p>
                <div className={styles.resumeActions}>
                  <AboutResumeLink
                    key={cv.href}
                    href={cv.href}
                    label={story.viewResume}
                    newTab={story.newTab}
                  />
                  <a className={styles.download} href={cv.href} download aria-label={story.downloadResume} title={story.downloadResume}>
                    <svg className={styles.resumeIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true" focusable="false">
                      <path d="M12 3v12m-5-5 5 5 5-5M5 20h14" />
                    </svg>
                    <span aria-hidden="true">PDF</span>
                  </a>
                </div>
              </div>
            )}
            <div className={styles.chapterCount}>
              <span>{story.chapter}</span> <strong>0{chapter + 1} / 03</strong>
            </div>
            <a className={styles.continue} href="#contact">
              {story.continueToContact} <span className={styles.contactArrow} aria-hidden="true">↓</span>
            </a>
          </div>
        </footer>
        <div className={styles.aperture} aria-hidden="true">
          <span className={styles.apertureTop} />
          <span className={styles.apertureBottom} />
          <span className={styles.apertureLeft} />
          <span className={styles.apertureRight} />
        </div>
      </div>
    </section>
  );
}
