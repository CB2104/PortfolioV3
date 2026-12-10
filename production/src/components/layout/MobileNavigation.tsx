"use client";

import Link from "./page-transition/TransitionLink";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useMotionPreference } from "../ui/MotionPreferenceProvider";
import { MotionPreferenceControl } from "../ui/MotionPreferenceControl";
import type { NavigationGroup } from "./site-navigation";
import { createMobileNavigationController, type MobileMenuPhase } from "./mobile-navigation-controller";
import { MOBILE_QUERY } from "./mobile-navigation-motion";
import headerStyles from "./Header.module.css";
import styles from "./MobileNavigation.module.css";

type MobileNavigationProps = {
  groups: readonly NavigationGroup[];
  alternateLanguage: { href: string; locale: "en" | "es"; label: string };
  labels: {
    navigation: string;
    menu: string;
    close: string;
    motionPreference: {
      label: string;
      system: string;
      reduce: string;
      full: string;
    };
  };
};

export function MobileNavigation({ labels, groups, alternateLanguage }: MobileNavigationProps) {
  const [phase, setPhase] = useState<MobileMenuPhase>("closed");
  const { reducedMotion } = useMotionPreference();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const controllerRef = useRef<ReturnType<typeof createMobileNavigationController> | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const controller = createMobileNavigationController(dialog, setPhase);
    controllerRef.current = controller;
    const media = window.matchMedia(MOBILE_QUERY);
    const onResize = () => {
      if (!media.matches) controller.close(true);
      else controller.refreshLayout(); // Height-only changes must not finish the opening.
    };
    const onHistory = () => controller.close(true);
    const onVisibility = () => { if (document.hidden) controller.settleTransition(); };
    media.addEventListener("change", onResize);
    window.addEventListener("resize", onResize);
    window.addEventListener("popstate", onHistory);
    document.addEventListener("visibilitychange", onVisibility);
    document.fonts.addEventListener("loadingdone", controller.refreshLayout);
    return () => {
      media.removeEventListener("change", onResize);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("popstate", onHistory);
      document.removeEventListener("visibilitychange", onVisibility);
      document.fonts.removeEventListener("loadingdone", controller.refreshLayout);
      controllerRef.current = null;
      controller.dispose();
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  function openMenu() {
    if (!window.matchMedia(MOBILE_QUERY).matches) return;
    controllerRef.current?.setReducedMotion(reducedMotion);
    controllerRef.current?.open();
    closeRef.current?.focus({ preventScroll: true });
  }
  function closeMenu() {
    controllerRef.current?.close();
  }
  function navigate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // Unlock before native anchor scrolling or Next.js navigation. Never delay a destination.
    controllerRef.current?.close(true);
  }

  return (
    <>
      <button
        className={headerStyles.menuButton}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={phase !== "closed"}
        aria-controls="mobile-navigation-dialog"
        onClick={openMenu}
      >
        <span className={styles.menuIcon} aria-hidden="true"><span /><span /></span>
        {labels.menu}
      </button>
      <dialog
        ref={dialogRef}
        id="mobile-navigation-dialog"
        className={styles.dialog}
        aria-label={labels.navigation}
        onCancel={(event) => { event.preventDefault(); closeMenu(); }}
        onClose={() => controllerRef.current?.nativeClosed()}
        onClick={(event) => { if (event.target === event.currentTarget) closeMenu(); }}
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          if (phase === "closing") event.preventDefault();
          controllerRef.current?.settleTransition();
        }}
      >
        <div className={styles.panel} data-menu-panel="">
          <div className={styles.dialogHeader}>
            <span className={styles.mark} aria-hidden="true">CB</span>
            <span className={styles.heading}>{labels.navigation}</span>
            <button ref={closeRef} className={styles.closeButton} type="button"
              aria-label={phase === "closing" ? labels.menu : labels.close}
              onClick={phase === "closing" ? openMenu : closeMenu}>
              <span className={styles.closeIcon} aria-hidden="true"><span /><span /></span>
            </button>
          </div>
          <nav className={styles.navigation} aria-label={labels.navigation}>
            {groups.map(({ id, label: groupLabel, links }, groupIndex) => (
              <div key={id} role="group" aria-label={groupLabel} className={styles.group} data-group={id}>
                <p className={styles.groupLabel}><span aria-hidden="true">{String(groupIndex + 1).padStart(2, "0")} / </span>{groupLabel}</p>
                {links.map(({ href, label, current }, index) => {
                  const NavigationLink = href.startsWith("#") ? "a" : Link;
                  return (
                    <NavigationLink key={href} href={href} aria-current={current ? "page" : undefined}
                      className={styles.link} data-menu-row="" onClick={navigate}>
                      <span className={styles.number} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                      <span className={styles.textPlane}>
                        <span className={styles.ink} data-menu-ink="">{label}</span>
                        <span className={styles.caret} data-menu-caret="" aria-hidden="true" hidden />
                      </span>
                      <span className={styles.arrow} aria-hidden="true">{current ? "●" : href.startsWith("#") ? "↘" : "↗"}</span>
                    </NavigationLink>
                  );
                })}
              </div>
            ))}
          </nav>
          <div className={styles.footer}>
            <MotionPreferenceControl id="motion-preference-mobile" className={styles.motionSetting} labels={labels.motionPreference} />
            <a className={styles.language} href={alternateLanguage.href} hrefLang={alternateLanguage.locale} lang={alternateLanguage.locale}
              aria-label={alternateLanguage.label} onClick={navigate}>{alternateLanguage.locale.toUpperCase()} ↗</a>
          </div>
        </div>
      </dialog>
    </>
  );
}
