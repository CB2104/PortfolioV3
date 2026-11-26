"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Preloader } from "./Preloader";
import { SiteEntranceProvider, useSiteEntrance } from "./SiteEntranceProvider";

function EntranceOverlay({ isHome }: { isHome: boolean }) {
  const { isEntranceComplete, completeEntrance } = useSiteEntrance();

  useEffect(() => {
    // Leaving Home during its entrance must not leave future pages waiting.
    if (!isHome && !isEntranceComplete) completeEntrance();
  }, [isHome, isEntranceComplete, completeEntrance]);

  return isHome && !isEntranceComplete ? <Preloader /> : null;
}

export function RouteEntrance({ children, homePath, skipPreloader = false }: {
  children: ReactNode;
  homePath: "/" | "/es";
  skipPreloader?: boolean;
}) {
  const isHome = usePathname() === homePath;

  return (
    <SiteEntranceProvider initialEntranceComplete={skipPreloader || !isHome}>
      <EntranceOverlay isHome={isHome} />
      {children}
    </SiteEntranceProvider>
  );
}
