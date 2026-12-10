"use client";

import type { ReactNode } from "react";
import { PageTransitionProvider } from "../page-transition/PageTransitionProvider";
import { GlobalSmoothScroll } from "../GlobalSmoothScroll";
import { Preloader } from "./Preloader";
import { SiteEntranceProvider, useSiteEntrance } from "./SiteEntranceProvider";

function EntranceOverlay() {
  const { isEntranceComplete } = useSiteEntrance();
  return isEntranceComplete ? null : <Preloader />;
}

export function RouteEntrance({ children, skipPreloader = false }: {
  children: ReactNode;
  skipPreloader?: boolean;
}) {
  return (
    <SiteEntranceProvider initialEntranceComplete={skipPreloader}>
      <EntranceOverlay />
      <GlobalSmoothScroll />
      <PageTransitionProvider>{children}</PageTransitionProvider>
    </SiteEntranceProvider>
  );
}
