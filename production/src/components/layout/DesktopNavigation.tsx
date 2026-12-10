"use client";

import Link from "./page-transition/TransitionLink";
import { useEffect, useId, useReducer, useRef, type FocusEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import type { Locale } from "@/i18n";
import { useMotionPreference } from "../ui/MotionPreferenceProvider";
import { DestinationPreview } from "./DestinationPreview";
import { desktopMenuReducer } from "./desktop-navigation-state";
import type { NavigationGroup, NavigationLink } from "./site-navigation";
import styles from "./DesktopNavigation.module.css";

const OPEN_DELAY = 140;
const CLOSE_DELAY = 180;
const MOBILE_QUERY = "(max-width: 800px), (max-height: 500px)";
const copy = {
  en: { index: "Index", directory: "Site directory", preview: "Destination preview", visit: "Visit page", current: "Current page", home: "Portfolio & engineering", projects: "Selected projects & case studies", pending: "Destination overview" },
  es: { index: "Índice", directory: "Directorio del sitio", preview: "Vista del destino", visit: "Visitar página", current: "Página actual", home: "Portfolio e ingeniería", projects: "Proyectos y casos de estudio", pending: "Resumen del destino" },
} as const;

function DestinationLink({ item, className, onClick, children, selected }: {
  item: NavigationLink;
  className?: string;
  onClick: (event: MouseEvent<HTMLAnchorElement>) => void;
  children?: ReactNode;
  selected?: boolean;
}) {
  const common = { className, onClick, "data-selected": selected, "aria-current": item.current ? "page" as const : undefined };
  return item.href.startsWith("#")
    ? <a href={item.href} {...common}>{children ?? item.label}</a>
    : <Link href={item.href} {...common}>{children ?? item.label}</Link>;
}

export function DesktopNavigation({ locale, label, groups }: {
  locale: Locale;
  label: string;
  groups: readonly NavigationGroup[];
}) {
  const global = groups.find(({ id }) => id === "global");
  const routes = global?.links ?? [];
  const localGroups = groups.filter(({ id }) => id !== "global");
  const words = copy[locale];
  const { reducedMotion, preference } = useMotionPreference();
  const [state, dispatch] = useReducer(desktopMenuReducer, {
    mode: "closed",
    destination: routes.find(({ current }) => !current)?.href ?? routes[0]?.href ?? "",
  });
  const open = state.mode !== "closed";
  const destination = routes.find(({ href }) => href === state.destination) ?? routes[0];
  const panelId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerInside = useRef(false);

  function clearOpen() {
    if (openTimer.current !== null) clearTimeout(openTimer.current);
    openTimer.current = null;
  }
  function clearClose() {
    if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }
  function close(restoreFocus = false) {
    clearOpen();
    clearClose();
    if (restoreFocus && panelRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
    dispatch({ type: "close" });
  }

  useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY);
    const reset = () => {
      if (openTimer.current !== null) clearTimeout(openTimer.current);
      if (closeTimer.current !== null) clearTimeout(closeTimer.current);
      openTimer.current = null;
      closeTimer.current = null;
      pointerInside.current = false;
      dispatch({ type: "close" });
    };
    const onResize = () => { if (media.matches) reset(); };
    const onOutside = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) reset();
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (panelRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
      // Also cancels an opening delay, even before the panel becomes visible.
      if (rootRef.current?.dataset.open === "true") event.preventDefault();
      reset();
    };
    media.addEventListener("change", onResize);
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("keydown", onEscape);
    window.addEventListener("popstate", reset);
    return () => {
      media.removeEventListener("change", onResize);
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("keydown", onEscape);
      window.removeEventListener("popstate", reset);
      if (openTimer.current !== null) clearTimeout(openTimer.current);
      if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    };
  }, []);

  function hover(event: PointerEvent<HTMLElement>, href?: string) {
    if (event.pointerType !== "mouse") return;
    pointerInside.current = true;
    clearOpen();
    clearClose();
    if (open) {
      dispatch({ type: "hover-open", destination: href });
      return;
    }
    openTimer.current = setTimeout(() => {
      openTimer.current = null;
      dispatch({ type: "hover-open", destination: href });
    }, OPEN_DELAY);
  }
  function leave(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse") return;
    pointerInside.current = false;
    clearOpen();
    clearClose();
    if (panelRef.current?.contains(document.activeElement)) return;
    closeTimer.current = setTimeout(() => {
      closeTimer.current = null;
      dispatch({ type: "hover-close" });
    }, CLOSE_DELAY);
  }
  function blur(event: FocusEvent<HTMLElement>) {
    if (event.relatedTarget instanceof Node && rootRef.current?.contains(event.relatedTarget)) return;
    if (!pointerInside.current) close();
  }
  function navigate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    close(true);
  }

  return (
    <nav ref={rootRef} className={styles.navigation} aria-label={label} data-open={open} data-reduced={reducedMotion} data-motion={preference}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") { pointerInside.current = true; clearClose(); } }}
      onPointerLeave={leave} onBlur={blur}>
      <div className={styles.topLinks}>
        {routes.map((item) => (
          <span key={item.href} onPointerEnter={(event) => hover(event, item.href)} onPointerLeave={clearOpen} onFocus={() => { if (open) dispatch({ type: "select", destination: item.href }); }}>
            <DestinationLink item={item} className={styles.topLink} onClick={navigate} />
          </span>
        ))}
        <button ref={triggerRef} type="button" className={styles.indexButton} aria-expanded={open} aria-controls={panelId}
          onPointerEnter={(event) => hover(event)} onPointerLeave={clearOpen} onClick={() => { clearOpen(); clearClose(); dispatch({ type: "toggle" }); }}>
          {words.index}<span className={styles.indexGlyph} aria-hidden="true">{open ? "−" : "+"}</span>
        </button>
      </div>
      <div ref={panelRef} id={panelId} className={styles.panel} inert={!open} aria-hidden={!open}
        onPointerEnter={(event) => { if (event.pointerType === "mouse") { pointerInside.current = true; clearClose(); } }}>
        <div className={styles.panelScroll}>
          <div className={styles.panelHeading}>
            <span>{words.directory} / THE CESAR TIMES</span>
            <button type="button" className={styles.closeButton} onClick={() => close(true)} aria-label={locale === "en" ? "Close index" : "Cerrar índice"}>−</button>
          </div>
          <div className={styles.mainGrid}>
            <div className={styles.destinations}>
              <p className={styles.caption}>01 / {global?.label}</p>
              {routes.map((item, index) => (
                <div key={item.href} onPointerEnter={(event) => { if (event.pointerType === "mouse") dispatch({ type: "select", destination: item.href }); }}
                  onFocus={() => dispatch({ type: "select", destination: item.href })}>
                  <DestinationLink item={item} className={styles.destination} onClick={navigate} selected={destination?.href === item.href}>
                    <span className={styles.destinationCopy}>
                      <span className={styles.destinationMeta}>{String(index + 1).padStart(2, "0")} / {item.current ? words.current : item.href}</span>
                      <span className={styles.reveal}>{item.label}</span>
                    </span>
                    <span aria-hidden="true">↗</span>
                    <span className={styles.destinationMarker} aria-hidden="true" />
                  </DestinationLink>
                </div>
              ))}
            </div>
            {destination && (
              <div className={styles.previewArea}>
                <p className={styles.caption}>02 / {words.preview}</p>
                <DestinationLink item={destination} className={styles.preview} onClick={navigate}>
                  <div className={styles.previewContent} key={destination.href}>
                    <DestinationPreview href={destination.href} active={open} reducedMotion={reducedMotion} />
                    <span className={styles.previewMeta}>THE CESAR TIMES / {words.pending}</span>
                    <span className={styles.previewTitle}>{destination.label}</span>
                    <span className={styles.previewDescription}>{destination.href === routes[0]?.href ? words.home : words.projects}</span>
                    <span className={styles.previewFooter}><span>{destination.href}</span><span>{words.visit} ↗</span></span>
                  </div>
                </DestinationLink>
              </div>
            )}
          </div>
          <div className={styles.localGroups}>
            {localGroups.map(({ id, label: groupLabel, links }, groupIndex) => (
              <div key={id} className={styles.localGroup} role="group" aria-label={groupLabel}>
                <p className={styles.caption}>{String(groupIndex + 3).padStart(2, "0")} / {groupLabel}</p>
                <div className={styles.chapterLinks}>
                  {links.map((item, index) => (
                    <DestinationLink key={item.href} item={item} className={styles.chapterLink} onClick={navigate}>
                      <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span> {item.label} <span aria-hidden="true">{item.href.startsWith("#") ? "↘" : "↗"}</span>
                    </DestinationLink>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}
