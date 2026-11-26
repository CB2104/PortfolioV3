"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createKineticReveal, MENU_REVEAL_TIMING } from "../ui/kinetic-reveal";
import { useMotionPreference } from "../ui/MotionPreferenceProvider";
import kineticStyles from "../ui/KineticReveal.module.css";
import styles from "./Header.module.css";
import { MotionPreferenceControl } from "../ui/MotionPreferenceControl";

type MobileNavigationProps = {
  links?: readonly { href: string; label: string; current?: boolean }[];
  labels: {
    navigation: string;
    menu: string;
    close: string;
    work: string;
    expertise: string;
    about: string;
    contact: string;
    motionPreference: {
      label: string;
      system: string;
      reduce: string;
      full: string;
    };
  };
};

export function MobileNavigation({ labels, links }: MobileNavigationProps) {
  const navigationLinks: readonly { href: string; label: string; current?: boolean }[] = links ?? [
    { href: "#work", label: labels.work },
    { href: "#capabilities", label: labels.expertise },
    { href: "#about", label: labels.about },
    { href: "#contact", label: labels.contact },
  ];
  const [isOpen, setIsOpen] = useState(false);
  const { reducedMotion } = useMotionPreference();
  const navRef = useRef<HTMLElement>(null);
  const finishRevealRef = useRef<() => void>(() => {});
  const playedRef = useRef(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      playedRef.current = false;
      return;
    }
    if (playedRef.current) return;
    playedRef.current = true;
    const nav = navRef.current;
    if (!nav || !dialogRef.current?.open || reducedMotion || document.hidden) return;
    const controllers = Array.from(nav.querySelectorAll<HTMLElement>("[data-menu-reveal]")).map((link) => {
      const controller = createKineticReveal(link, false, { timing: MENU_REVEAL_TIMING });
      controller.onFrame({ from: 1, to: 1, progress: 1 });
      return controller;
    });
    const finish = () => controllers.forEach((controller) => controller.dispose());
    finishRevealRef.current = finish;
    return () => {
      finish();
      finishRevealRef.current = () => {};
    };
  }, [isOpen, reducedMotion]);

  function closeMenu() {
    finishRevealRef.current();
    setIsOpen(false);
    if (dialogRef.current?.open) dialogRef.current.close();
  }

  return (
    <>
      <button
        ref={triggerRef}
        className={styles.menuButton}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls="mobile-navigation-dialog"
        onClick={() => setIsOpen(true)}
      >
        <span className={styles.menuIcon} aria-hidden="true">
          ☰
        </span>
        {labels.menu}
      </button>

      <dialog
        ref={dialogRef}
        id="mobile-navigation-dialog"
        className={styles.mobileDialog}
        aria-label={labels.navigation}
        onCancel={() => { finishRevealRef.current(); setIsOpen(false); }}
        onClose={() => {
          setIsOpen(false);
          triggerRef.current?.focus();
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) closeMenu();
        }}
      >
        <div className={styles.mobilePanel}>
          <div className={styles.dialogHeader}>
            <span>{labels.navigation}</span>
            <button
              className={styles.closeButton}
              type="button"
              aria-label={labels.close}
              autoFocus
              onClick={closeMenu}
            >
              ×
            </button>
          </div>

          <nav
            ref={navRef}
            className={styles.mobileNavigation}
            onFocusCapture={() => finishRevealRef.current()}
            aria-label={labels.navigation}
          >
            {navigationLinks.map(({ href, label, current }) => {
              const NavigationLink = href.startsWith("#") ? "a" : Link;
              return (
                <NavigationLink key={href} href={href} aria-current={current ? "page" : undefined} className={kineticStyles.root} data-menu-reveal="" onClick={closeMenu}>
                  <span className={kineticStyles.ink} data-kinetic-item="1">{label}</span>
                  <span className={kineticStyles.caret} data-kinetic-caret="" aria-hidden="true" hidden />
                </NavigationLink>
              );
            })}
          </nav>

          <MotionPreferenceControl
            id="motion-preference-mobile"
            className={styles.mobileMotionSetting}
            labels={labels.motionPreference}
          />
        </div>
      </dialog>
    </>
  );
}
