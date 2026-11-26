"use client";

import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type MotionPreference = "system" | "reduce" | "full";

type MotionPreferenceContextValue = {
  preference: MotionPreference;
  reducedMotion: boolean;
  setPreference: (preference: MotionPreference) => void;
};

const STORAGE_KEY = "portfolio-motion-preference";
const MotionPreferenceContext = createContext<MotionPreferenceContextValue | null>(null);
const preferenceListeners = new Set<() => void>();
let preferenceSnapshot: MotionPreference | null = null;

function isMotionPreference(value: string | null): value is MotionPreference {
  return value === "system" || value === "reduce" || value === "full";
}

function getPreferenceSnapshot(): MotionPreference {
  if (preferenceSnapshot) return preferenceSnapshot;

  try {
    const savedPreference = window.localStorage.getItem(STORAGE_KEY);
    preferenceSnapshot = isMotionPreference(savedPreference)
      ? savedPreference
      : "system";
  } catch {
    preferenceSnapshot = "system";
  }

  return preferenceSnapshot;
}

function getServerPreferenceSnapshot(): MotionPreference {
  return "system";
}

function subscribeToPreference(listener: () => void) {
  preferenceListeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    preferenceSnapshot = isMotionPreference(event.newValue) ? event.newValue : "system";
    for (const notify of preferenceListeners) notify();
  };

  window.addEventListener("storage", handleStorage);
  return () => {
    preferenceListeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getSystemMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getServerSystemMotionSnapshot() {
  return false;
}

function subscribeToSystemMotion(listener: () => void) {
  const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  mediaQuery.addEventListener("change", listener);
  return () => mediaQuery.removeEventListener("change", listener);
}

function setMotionPreference(preference: MotionPreference) {
  preferenceSnapshot = preference;
  try {
    window.localStorage.setItem(STORAGE_KEY, preference);
  } catch {
    // The in-memory choice still applies when storage is unavailable.
  }
  for (const notify of preferenceListeners) notify();
}

export function MotionPreferenceProvider({ children }: { children: ReactNode }) {
  const preference = useSyncExternalStore(
    subscribeToPreference,
    getPreferenceSnapshot,
    getServerPreferenceSnapshot,
  );
  const systemRequestsReducedMotion = useSyncExternalStore(
    subscribeToSystemMotion,
    getSystemMotionSnapshot,
    getServerSystemMotionSnapshot,
  );
  const reducedMotion = preference === "reduce"
    || (preference === "system" && systemRequestsReducedMotion);
  const value = useMemo(
    () => ({ preference, reducedMotion, setPreference: setMotionPreference }),
    [preference, reducedMotion],
  );

  return (
    <MotionPreferenceContext.Provider value={value}>
      {children}
    </MotionPreferenceContext.Provider>
  );
}

export function useMotionPreference() {
  const context = useContext(MotionPreferenceContext);
  if (!context) {
    throw new Error("useMotionPreference must be used within MotionPreferenceProvider.");
  }
  return context;
}
