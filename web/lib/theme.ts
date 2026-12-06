import type { Theme } from "./colors";

export type ThemePreference = "system" | Theme;

export const THEME_STORAGE_KEY = "netatlas-theme";
export const THEME_EVENT = "netatlas-theme-change";

/** Header surface colour for each theme, kept in sync with --surface in globals.css and viewport.themeColor. */
export const THEME_COLORS: Record<Theme, string> = {
  light: "#fcfcfb",
  dark: "#15171a",
};

/** Accept only explicit overrides; anything else falls back to the OS preference. */
export function parseThemePreference(raw: string | null | undefined): ThemePreference {
  return raw === "light" || raw === "dark" ? raw : "system";
}

/** Resolve the active colour scheme from the saved preference and the OS setting. */
export function resolveTheme(preference: ThemePreference, systemDark: boolean): Theme {
  if (preference === "light" || preference === "dark") return preference;
  return systemDark ? "dark" : "light";
}

/** The next explicit preference when toggling from the currently visible theme: one click always flips it. */
export function toggledTheme(current: Theme): Theme {
  return current === "dark" ? "light" : "dark";
}

/** The content colour each <meta name="theme-color"> tag should carry for a preference. */
export function themeColorForMeta(preference: ThemePreference, media: string | null): string {
  if (preference === "light" || preference === "dark") return THEME_COLORS[preference];
  return media?.includes("dark") ? THEME_COLORS.dark : THEME_COLORS.light;
}

/** Sync the browser chrome colour (<meta name="theme-color">) with an explicit theme choice. */
export function syncThemeColorMeta(preference: ThemePreference): void {
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
  for (const meta of metas) {
    meta.content = themeColorForMeta(preference, meta.getAttribute("media"));
  }
}

export function readStoredTheme(): ThemePreference {
  try {
    return parseThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system";
  }
}

/** Persist the choice, mirror it onto <html data-theme> and theme-color meta tags, and notify subscribers. */
export function applyThemePreference(preference: ThemePreference): void {
  try {
    if (preference === "system") window.localStorage.removeItem(THEME_STORAGE_KEY);
    else window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Private browsing or blocked storage still updates the current page cleanly.
  }
  const root = document.documentElement;
  if (preference === "system") delete root.dataset.theme;
  else root.dataset.theme = preference;
  syncThemeColorMeta(preference);
  window.dispatchEvent(new Event(THEME_EVENT));
}

/** Tiny inline script run in <head> before first paint so a saved dark/light choice never flashes
 *  and mobile browser bars pick up the overridden colour right away. */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;var c=t==="dark"?"${THEME_COLORS.dark}":"${THEME_COLORS.light}";var ms=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<ms.length;i++)ms[i].content=c;}}catch(e){}})();`;
