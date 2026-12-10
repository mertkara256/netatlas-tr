"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { formatNumber } from "@/lib/format";
import { compareAreas } from "@/lib/order";
import { normalize } from "@/lib/search";
import styles from "./ProvinceTable.module.css";

/** A row of the provinces table: a province's (or Türkiye's) download speed now and in an earlier year, in Mbps, and
 *  its BTK figures for one year. */
export type ProvinceRow = {
  code: string;
  name: string;
  /** The province's page; none for Türkiye. */
  href?: string;
  now: number;
  then: number;
  per100: number;
  per100Households: number;
  /** 0–1. */
  fiberShare: number;
  /** The year since which fiber has had more subscriptions than xDSL, and whether that is BTK's first year, so it may
   *  have led earlier; null while xDSL leads. */
  fiberSince: { year: number; fromStart: boolean } | null;
};

type Column = "name" | "now" | "then" | "per100" | "per100Households" | "fiberShare" | "fiberSince";

const valueOf = (row: ProvinceRow, column: Column) => (column === "fiberSince" ? row.fiberSince?.year : row[column]);

// A header's first click puts the most first: the highest numbers, names from A, the earliest year fiber led.
const FIRST_DIR: Record<Column, 1 | -1> = {
  name: 1, now: -1, then: -1, per100: -1, per100Households: -1, fiberShare: -1, fiberSince: 1,
};

/** The 81 provinces under Türkiye, sortable by any column and filterable by name. Until a header is clicked they are
 *  ordered by speed now, a bar beside each value; a line down the bars marks Türkiye's. */
export default function ProvinceTable({ national, provinces, nowLabel, thenLabel, btkYear }: {
  national: ProvinceRow;
  /** In alphabetical order, the order equal values keep. */
  provinces: ProvinceRow[];
  nowLabel: string;
  thenLabel: string;
  btkYear: string;
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ column: Column; dir: 1 | -1 }>({ column: "now", dir: -1 });

  // Where the whole table fits, its box clips instead of scrolling sideways, so the header can stick to the top of
  // the page (a scrolling box would hold it). Narrower, the box scrolls and the names stay at its left.
  const box = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState(false);
  useEffect(() => {
    const element = box.current;
    const table = element?.querySelector("table");
    if (!element || !table) return;
    const observer = new ResizeObserver(() => setFits(table.offsetWidth <= element.clientWidth));
    observer.observe(element);
    observer.observe(table);
    return () => observer.disconnect();
  }, []);

  const q = normalize(query);
  const rows = provinces
    .filter((row) => !q || normalize(row.name).includes(q))
    .sort(compareAreas({ value: (row) => valueOf(row, sort.column), tests: () => undefined, dir: sort.dir, reliableFirst: false }));
  const max = Math.max(national.now, ...provinces.map((row) => row.now));

  const header = (column: Column, label: ReactNode, numeric = true) => {
    const sorted = sort.column === column;
    return (
      <th
        scope="col"
        rowSpan={column === "name" ? 2 : undefined}
        className={numeric ? styles.num : undefined}
        aria-sort={sorted ? (sort.dir === 1 ? "ascending" : "descending") : "none"}
      >
        <button type="button" onClick={() => setSort({ column, dir: sorted ? (-sort.dir as 1 | -1) : FIRST_DIR[column] })}>
          {label}
          <span aria-hidden="true">{sorted ? (sort.dir === 1 ? " ↑" : " ↓") : ""}</span>
        </button>
      </th>
    );
  };

  const row = (r: ProvinceRow) => (
    <tr key={r.code} className={r.href ? undefined : styles.national}>
      <th scope="row">{r.href ? <Link href={r.href}>{r.name}</Link> : r.name}</th>
      <td className={styles.speed}>
        <span className={styles.speedInner}>
          <span className={styles.value}>{formatNumber(r.now, 1)}</span>
          <span className={styles.track} aria-hidden="true">
            <span className={styles.bar} style={{ width: `${(r.now / max) * 100}%` }} />
          </span>
        </span>
      </td>
      <td className={styles.num}>{formatNumber(r.then, 1)}</td>
      <td className={styles.num}>{formatNumber(r.per100, 1)}</td>
      <td className={styles.num}>{formatNumber(r.per100Households, 1)}</td>
      <td className={styles.num}>{formatNumber(r.fiberShare * 100)}</td>
      <td className={styles.num}>
        {r.fiberSince ? `${r.fiberSince.year}${r.fiberSince.fromStart ? " ya da önce" : ""}` : "—"}
      </td>
    </tr>
  );

  return (
    <>
      <div className={styles.toolbar}>
        <input
          type="search"
          aria-label="İllerde ara"
          placeholder="İl ara"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className={styles.count} aria-live="polite">{formatNumber(rows.length)} il</span>
      </div>
      <div ref={box} className={styles.box} data-fits={fits || undefined}>
        <table className={styles.table} style={{ "--national": national.now / max } as CSSProperties}>
          <thead>
            <tr>
              {header("name", "İl", false)}
              <th scope="colgroup" colSpan={2} className={styles.group}>Ölçülen hız, Mbps · Speedtest</th>
              <th scope="colgroup" colSpan={4} className={styles.group}>Erişim, {btkYear} · BTK</th>
            </tr>
            <tr>
              {/* Over the figures, which start the cell, rather than over the bars' far end. */}
              {header("now", nowLabel, false)}
              {header("then", thenLabel)}
              {/* The space before each break keeps the words apart in the button's name. */}
              {header("per100", <>100 kişiye <br />abonelik</>)}
              {header("per100Households", <>100 haneye <br />abonelik</>)}
              {header("fiberShare", <>Fiber <br />payı, %</>)}
              {header("fiberSince", <>Fiber <br />öne geçti</>)}
            </tr>
          </thead>
          <tbody>
            {row(national)}
            {rows.map(row)}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className={styles.empty}>Bu adla bir il yok.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
