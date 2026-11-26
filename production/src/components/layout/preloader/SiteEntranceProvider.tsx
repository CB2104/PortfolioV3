"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type SiteEntranceContextValue = {
  isEntranceComplete: boolean;
  completeEntrance: () => void;
};

type SiteEntranceProviderProps = {
  children: ReactNode;
  initialEntranceComplete?: boolean;
};

const SiteEntranceContext = createContext<SiteEntranceContextValue | null>(
  null,
);

export function SiteEntranceProvider({
  children,
  initialEntranceComplete = false,
}: SiteEntranceProviderProps) {
  const [isEntranceComplete, setIsEntranceComplete] = useState(
    initialEntranceComplete,
  );
  const completeEntrance = useCallback((): void => {
    setIsEntranceComplete(true);
  }, []);

  const value = useMemo(
    () => ({
      isEntranceComplete,
      completeEntrance,
    }),
    [isEntranceComplete, completeEntrance],
  );

  return (
    <SiteEntranceContext.Provider value={value}>
      {children}
    </SiteEntranceContext.Provider>
  );
}

export function useSiteEntrance(): SiteEntranceContextValue {
  const context = useContext(SiteEntranceContext);

  if (!context) {
    throw new Error(
      "useSiteEntrance must be used within SiteEntranceProvider.",
    );
  }

  return context;
}
