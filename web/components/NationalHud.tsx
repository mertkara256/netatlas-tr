"use client";

import { useState } from "react";
import type { PeriodInfo, SpeedValues } from "@/lib/data";
import { formatNumber, formatValue } from "@/lib/format";
import type { Metric } from "@/lib/metrics";
import styles from "./Atlas.module.css";

/** Natural Turkish compact counts ("5,6 milyon", "107 bin") matching the rest of the site. */
function turkishCount(n: number): string {
  if (n >= 1e6) return `${formatNumber(n / 1e6, 1)} milyon`;
  if (n >= 1e3) return `${formatNumber(n / 1e3, n < 10_000 ? 1 : 0)} bin`;
  return formatNumber(n);
}

/** Format the change from a baseline period to the selected period: a multiple from 1.5x up,
 *  or a signed percentage below that (and for latency, where lower is better). */
function deltaBadge(metric: Metric, baseValue: number, currentValue: number): { text: string; positive: boolean } | null {
  if (!(baseValue > 0) || !(currentValue > 0)) return null;
  if (metric.id === "gecikme") {
    const pct = Math.round(((currentValue - baseValue) / baseValue) * 100);
    if (pct === 0) return { text: "%0", positive: false };
    return { text: `${pct > 0 ? "+" : "−"}%${Math.abs(pct)}`, positive: pct < 0 };
  }
  const ratio = currentValue / baseValue;
  if (ratio >= 1.5) return { text: `${formatNumber(ratio, 1)}×`, positive: true };
  const pct = Math.round((ratio - 1) * 100);
  if (pct === 0) return { text: "%0", positive: false };
  return { text: `${pct > 0 ? "+" : "−"}%${Math.abs(pct)}`, positive: pct > 0 };
}

/** Compact floating Türkiye summary over the map: ticks live during timeline playback and adapts
 *  to period comparisons, showing the national headline metric, growth since the first period,
 *  test volume, measured squares and resident coverage. */
export default function NationalHud({ national, periods, period, comparePeriod, metric, playing }: {
  national: Record<string, SpeedValues>;
  periods: PeriodInfo[];
  period: PeriodInfo;
  comparePeriod: PeriodInfo | null;
  metric: Metric;
  playing: boolean;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const current = national[period.id];
  if (!current) return null;

  const firstPeriod = periods[0];
  const basePeriod = comparePeriod ?? (period.id !== firstPeriod.id ? firstPeriod : null);
  const base = basePeriod ? national[basePeriod.id] : null;
  const currentVal = current[metric.areaKey] as number;
  const baseVal = base ? (base[metric.areaKey] as number) : null;

  const headline = metric.id === "guvenilirlik"
    ? `${turkishCount(currentVal)} test`
    : formatValue(metric, currentVal);
  const leftHeadline = comparePeriod && baseVal != null
    ? (metric.id === "guvenilirlik" ? `${turkishCount(baseVal)} test` : formatValue(metric, baseVal))
    : null;

  const delta = baseVal != null ? deltaBadge(metric, baseVal, currentVal) : null;
  const deltaTitle = comparePeriod
    ? `${comparePeriod.ad} → ${period.ad} değişimi`
    : basePeriod
      ? `${basePeriod.ad} yılına göre değişim`
      : undefined;

  return (
    <section
      className={`${styles.hud} ${playing ? styles.hudPlaying : ""} ${collapsed ? styles.hudCollapsed : ""}`}
      aria-label="Türkiye özeti"
    >
      <div className={styles.hudMain}>
        <div className={styles.hudEyebrow}>
          {playing && <span className={styles.liveDot} aria-hidden="true" />}
          <span>Türkiye</span>
          <span className={styles.hudSep} aria-hidden="true">·</span>
          <span className={styles.hudPeriod}>
            {comparePeriod ? `${comparePeriod.ad} → ${period.ad}` : period.ad}
          </span>
        </div>
        <div className={styles.hudValueRow}>
          <strong className={styles.hudValue}>
            {leftHeadline ? (
              <>
                <span className={styles.hudLeftVal}>{leftHeadline}</span>
                <span className={styles.hudArrow} aria-hidden="true"> → </span>
                <span>{headline}</span>
              </>
            ) : headline}
          </strong>
          {delta && (
            <span
              className={`${styles.hudDelta} ${delta.positive ? styles.hudDeltaPos : ""}`}
              title={deltaTitle}
            >
              {delta.text}
            </span>
          )}
        </div>
      </div>

      {!collapsed && !comparePeriod && (
        <div className={styles.hudMeta}>
          <span>{turkishCount(current.test)} test</span>
          <span className={styles.hudSep} aria-hidden="true">·</span>
          <span>{turkishCount(current.kare)} kare</span>
          {current.olculen_nufus_payi != null && (
            <>
              <span className={styles.hudSep} aria-hidden="true">·</span>
              <span>%{formatNumber(current.olculen_nufus_payi * 100, 1)} nüfus</span>
            </>
          )}
        </div>
      )}

      {!comparePeriod && (
        <button
          type="button"
          className={styles.hudToggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Türkiye özetini genişlet" : "Türkiye özetini daralt"}
          title={collapsed ? "Özeti genişlet" : "Özeti daralt"}
          onClick={() => setCollapsed((v) => !v)}
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            {collapsed ? <path d="M6 9l6 6 6-6" /> : <path d="M18 15l-6-6-6 6" />}
          </svg>
        </button>
      )}
    </section>
  );
}
