"use client";

import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { REPO_URL } from "@/lib/data";
import { syncThemeColorMeta } from "@/lib/theme";
import { useThemeControl } from "@/lib/useColorScheme";
import styles from "./SiteHeader.module.css";

export type NavSection = "harita" | "iller" | "fiber" | "yontem";

const NAV_ITEMS: { id: NavSection; href: string; label: string }[] = [
  { id: "harita", href: "/", label: "Harita" },
  { id: "iller", href: "/il/", label: "İller" },
  { id: "fiber", href: "/fiber/", label: "Fiber" },
  { id: "yontem", href: "/yontem/", label: "Yöntem" },
];

/** The 3x3 speed-square mosaic from app/icon.svg, rendered crisp at small sizes. */
function BrandMark() {
  return (
    <svg className={styles.mark} aria-hidden="true" width="26" height="26" viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill="#0d366b" />
      <rect x="5" y="5" width="6" height="6" rx="1" fill="#3987e5" />
      <rect x="13" y="5" width="6" height="6" rx="1" fill="#86b6ef" />
      <rect x="21" y="5" width="6" height="6" rx="1" fill="#619fe9" />
      <rect x="5" y="13" width="6" height="6" rx="1" fill="#619fe9" />
      <rect x="13" y="13" width="6" height="6" rx="1" fill="#cde2fb" />
      <rect x="21" y="13" width="6" height="6" rx="1" fill="#86b6ef" />
      <rect x="5" y="21" width="6" height="6" rx="1" fill="#2771ca" />
      <rect x="13" y="21" width="6" height="6" rx="1" fill="#619fe9" />
      <rect x="21" y="21" width="6" height="6" rx="1" fill="#3987e5" />
    </svg>
  );
}

/** Shared top navigation bar across the map and every content page, with consistent brand identity,
 *  active route indicator, optional search/actions slots, and a 1-click theme switcher. */
export default function SiteHeader({ active, home = false, search, actions }: {
  active?: NavSection;
  /** The map page carries the site's <h1> in the header; content pages carry their own <h1>. */
  home?: boolean;
  /** Search combobox on the map page. */
  search?: ReactNode;
  /** Page-specific actions placed beside the theme switch (e.g. Share on the map page). */
  actions?: ReactNode;
}) {
  const { theme, preference, toggle } = useThemeControl();
  useEffect(() => {
    syncThemeColorMeta(preference);
  }, [preference, active]);
  const nextThemeLabel = theme === "dark" ? "Açık temaya geç" : "Koyu temaya geç";

  const brand = (
    <>
      <BrandMark />
      <span className={styles.brandText}>
        {home ? <h1 className={styles.title}>NetAtlas TR</h1> : <span className={styles.title}>NetAtlas TR</span>}
        {home && <span className={styles.subtitle}>Türkiye&apos;nin internet hızı haritası</span>}
      </span>
    </>
  );

  return (
    <header className={`${styles.header} ${home ? styles.headerFull : ""}`}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          {home ? brand : <Link className={styles.brandLink} href="/">{brand}</Link>}
        </div>

        {search && <div className={styles.searchSlot}>{search}</div>}

        <nav className={styles.nav} aria-label="Sayfalar">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className={`${styles.navLink} ${active === item.id ? styles.navActive : ""}`}
              aria-current={active === item.id ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className={styles.tools}>
          {actions}
          <button
            type="button"
            className={styles.iconBtn}
            onClick={toggle}
            aria-label={nextThemeLabel}
            title={nextThemeLabel}
          >
            {theme === "dark" ? (
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
              </svg>
            ) : (
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>
          <a
            className={styles.iconBtn}
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub kaynak kodu"
            title="GitHub kaynak kodu"
          >
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05a9.3 9.3 0 0 1 5 0c1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.26 10.26 0 0 0 22 12.26C22 6.58 17.52 2 12 2z" />
            </svg>
          </a>
        </div>
      </div>
    </header>
  );
}
