"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { Theme } from "./colors";
import {
  THEME_EVENT,
  THEME_STORAGE_KEY,
  applyThemePreference,
  readStoredTheme,
  resolveTheme,
  toggledTheme,
  type ThemePreference,
} from "./theme";

const query = "(prefers-color-scheme: dark)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(query);
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === THEME_STORAGE_KEY) onChange();
  };
  media.addEventListener("change", onChange);
  window.addEventListener(THEME_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    media.removeEventListener("change", onChange);
    window.removeEventListener(THEME_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** The active light/dark theme (explicit site override, else OS setting); prerendered HTML assumes light. */
export function useColorScheme(): Theme {
  return useSyncExternalStore(
    subscribe,
    () => resolveTheme(readStoredTheme(), window.matchMedia(query).matches),
    () => "light",
  );
}

/** Active theme alongside a 1-click toggle and explicit setter for the header switch. */
export function useThemeControl() {
  const theme = useColorScheme();
  const preference = useSyncExternalStore<ThemePreference>(subscribe, readStoredTheme, () => "system");
  const toggle = useCallback(() => applyThemePreference(toggledTheme(theme)), [theme]);
  const setPreference = useCallback((next: ThemePreference) => applyThemePreference(next), []);
  return { theme, preference, toggle, setPreference };
}
