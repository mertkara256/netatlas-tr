"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ExploreStory } from "@/lib/stories";
import styles from "./Atlas.module.css";

/** Guided "Keşfet" menu in the floating map controls: lets first-time visitors jump straight into
 *  the atlas's sharpest findings with one click. */
export function ExploreMenu({ stories, activeId, onPick }: {
  stories: ExploreStory[];
  activeId: string | null;
  onPick: (story: ExploreStory) => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
      }
    };
    const onPress = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey, { capture: true });
    window.addEventListener("pointerdown", onPress);
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
      window.removeEventListener("pointerdown", onPress);
    };
  }, [open]);

  return (
    <div ref={wrap} className={styles.exploreWrap}>
      <button
        type="button"
        className={`${styles.exploreBtn} ${activeId ? styles.exploreBtnActive : ""}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
      >
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" fill="currentColor" stroke="none" />
        </svg>
        <span>Keşfet</span>
        <svg className={styles.exploreChevron} aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d={open ? "M18 15l-6-6-6 6" : "M6 9l6 6 6-6"} />
        </svg>
      </button>

      {open && (
        <div id={id} className={styles.exploreMenu} role="region" aria-label="Öne çıkan görünümler">
          <p className={styles.exploreHeading}>Öne çıkan görünümler</p>
          <ul className={styles.exploreList}>
            {stories.map((story) => (
              <li key={story.id}>
                <button
                  type="button"
                  className={`${styles.exploreItem} ${activeId === story.id ? styles.exploreItemActive : ""}`}
                  onClick={() => {
                    onPick(story);
                    setOpen(false);
                  }}
                >
                  <span className={styles.exploreItemTop}>
                    <span className={styles.exploreItemTitle}>{story.title}</span>
                    <span className={styles.exploreCue}>{story.cue}</span>
                  </span>
                  <span className={styles.exploreItemDesc}>{story.subtitle}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Dismissible 1-line story caption shown above the dock while touring curated highlights, with a
 *  quick "Sonraki" button to step through all of them. */
export function StoryBanner({ story, index, total, besidePanel, onNext, onClose }: {
  story: ExploreStory;
  index: number;
  total: number;
  besidePanel: boolean;
  onNext: () => void;
  onClose: () => void;
}) {
  return (
    <div className={`${styles.storyBanner} ${besidePanel ? styles.besidePanel : ""}`} role="status">
      <div className={styles.storyBannerBody}>
        <span className={styles.storyStep}>{index + 1}/{total}</span>
        <span className={styles.storyBannerText}>
          <strong>{story.title}:</strong> {story.summary}
        </span>
      </div>
      <div className={styles.storyBannerActions}>
        <button type="button" className={styles.storyNext} onClick={onNext}>
          Sonraki →
        </button>
        <button type="button" className={styles.storyClose} aria-label="Öne çıkan notu kapat" onClick={onClose}>
          ×
        </button>
      </div>
    </div>
  );
}
