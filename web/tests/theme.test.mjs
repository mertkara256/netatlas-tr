import assert from "node:assert/strict";
import test from "node:test";
import { loadLib } from "./load.mjs";

const { THEME_COLORS, parseThemePreference, resolveTheme, themeColorForMeta, toggledTheme } = loadLib("theme");

test("theme preference only accepts explicit light or dark overrides", () => {
  assert.equal(parseThemePreference("light"), "light");
  assert.equal(parseThemePreference("dark"), "dark");
  assert.equal(parseThemePreference("system"), "system");
  assert.equal(parseThemePreference(null), "system");
  assert.equal(parseThemePreference("sepia"), "system");
});

test("resolved theme honours explicit overrides over the OS preference", () => {
  assert.equal(resolveTheme("system", false), "light");
  assert.equal(resolveTheme("system", true), "dark");
  assert.equal(resolveTheme("dark", false), "dark");
  assert.equal(resolveTheme("light", true), "light");
});

test("toggling from the currently visible theme always flips it in one click", () => {
  assert.equal(toggledTheme("light"), "dark");
  assert.equal(toggledTheme("dark"), "light");
});

test("theme-color meta tags follow explicit overrides and restore OS media pairs on system", () => {
  assert.equal(themeColorForMeta("dark", "(prefers-color-scheme: light)"), THEME_COLORS.dark);
  assert.equal(themeColorForMeta("dark", "(prefers-color-scheme: dark)"), THEME_COLORS.dark);
  assert.equal(themeColorForMeta("light", "(prefers-color-scheme: dark)"), THEME_COLORS.light);
  assert.equal(themeColorForMeta("system", "(prefers-color-scheme: light)"), THEME_COLORS.light);
  assert.equal(themeColorForMeta("system", "(prefers-color-scheme: dark)"), THEME_COLORS.dark);
});
