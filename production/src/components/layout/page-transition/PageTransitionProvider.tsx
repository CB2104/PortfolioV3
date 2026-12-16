"use client";

import { createContext, useCallback, useContext, useLayoutEffect, useRef, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useMotionPreference } from "../../ui/MotionPreferenceProvider";
import { useSiteEntrance } from "../preloader/SiteEntranceProvider";
import { createPageTransitionController } from "./createPageTransitionController";
import { shouldAnimateNavigation } from "./transition-policy";
import { ACTIVE_TRANSITION } from "./transition-variant";
import styles from "./PageTransition.module.css";

type Options = { replace: boolean | undefined; scroll: boolean | undefined };
type Start = (href: string, options: Options) => boolean;
const PageTransitionContext = createContext<Start | null>(null);

export function usePageTransition() { return useContext(PageTransitionContext); }

export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controllerRef = useRef<ReturnType<typeof createPageTransitionController> | null>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { reducedMotion } = useMotionPreference();
  const { isEntranceComplete } = useSiteEntrance();

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const controller = createPageTransitionController(canvas, ACTIVE_TRANSITION);
    controllerRef.current = controller;
    const onHistory = () => controller.cancel(); // preserve native back/forward, including modals
    const onResize = () => controller.finishEarly();
    const onVisibility = () => { if (document.hidden) controller.finishEarly(); };
    window.addEventListener("popstate", onHistory);
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("popstate", onHistory);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      controllerRef.current = null;
      controller.dispose();
    };
  }, []);

  useLayoutEffect(() => {
    if (pathname) controllerRef.current?.commit(pathname);
  }, [pathname]);

  useLayoutEffect(() => {
    if (reducedMotion) controllerRef.current?.finishEarly();
  }, [reducedMotion]);

  const start = useCallback<Start>((href, options) => {
    const controller = controllerRef.current;
    if (!controller || !pathname || !isEntranceComplete || reducedMotion || document.hidden ||
      document.querySelector("dialog[open]") || !shouldAnimateNavigation(pathname, href)) {
      controller?.cancel();
      return false;
    }
    return controller.start({
      origin: pathname,
      navigate: () => {
        const scrollOptions = options.scroll === undefined ? undefined : { scroll: options.scroll };
        try {
          if (options.replace) router.replace(href, scrollOptions);
          else router.push(href, scrollOptions);
        } catch (error) {
          console.error("[page-transition] Router failed; using document navigation", error);
          if (options.replace) window.location.replace(href);
          else window.location.assign(href);
        }
      },
    });
  }, [pathname, isEntranceComplete, reducedMotion, router]);

  return (
    <PageTransitionContext.Provider value={start}>
      {children}
      <canvas ref={canvasRef} className={styles.overlay} aria-hidden="true" hidden />
    </PageTransitionContext.Provider>
  );
}
