import type { ReactNode } from "react";
import type { Area, PeriodInfo } from "@/lib/data";
import { formatNumber, formatValue, fromYear, inYear, percentOf } from "@/lib/format";
import type { ProvinceHighlights as Highlights } from "@/lib/highlights";
import { metricById } from "@/lib/metrics";
import styles from "./ProvinceHighlights.module.css";

const DOWNLOAD = metricById("indirme");

/** "Adana, Edirne ve Erzincan". */
const list = (names: string[]) => new Intl.ListFormat("tr", { type: "conjunction" }).format(names);
const percent = (share: number) => percentOf(Math.round(share * 100));

/** The provinces page's findings above its table: a figure, what it counts and a few sentences each, worked out at
 *  build time (lib/highlights.ts), so they follow every data update. */
export default function ProvinceHighlights({ highlights: h, provinces, national, then, now }: {
  highlights: Highlights;
  /** Without Türkiye. */
  provinces: Record<string, Area>;
  national: Area;
  then: string;
  now: PeriodInfo;
}) {
  const name = (code: string) => provinces[code].ad;
  const speed = (area: Area) => formatValue(DOWNLOAD, area.hiz[now.id].indirme_mbps);
  const tiles: { figure: string; title: string; text: ReactNode }[] = [{
    figure: `${h.above.length} il`,
    title: "Türkiye ortalamasının üstünde",
    text: (
      <>
        {h.below} il altında; hıza göre sıralanınca ortadaki il {name(h.middle)}, {speed(provinces[h.middle])}.
        {/* Only while most provinces are below it, which has held in every period so far. */}
        {h.below > h.above.length && (
          <> Türkiye ortalaması ({speed(national)}) illerin çoğundan yüksek, çünkü ölçüm yapan cihazların{" "}
            {percent(h.aboveDevices)} bu {h.above.length} ilde.</>
        )}
      </>
    ),
  }];
  if (h.fellBelow.length) {
    tiles.push({
      figure: `${h.fellBelow.length} il`,
      title: `${inYear(then)} ortalamanın üstündeydi, bugün altında`,
      text: (
        <>
          {list(h.fellBelow.map(name))}.
          {h.roseAbove.length > 0 && <> Yerlerine {list(h.roseAbove.map(name))} geçti.</>}
        </>
      ),
    });
  }
  if (h.least && h.most) {
    tiles.push({
      figure: `${formatNumber(h.least.growth, 1)} kat`,
      title: `Hızı ${fromYear(then)} bu yana en az artan il: ${name(h.least.code)}`,
      text: (
        <>
          Türkiye&apos;de artış {formatNumber(h.nationalGrowth, 1)} kat. {name(h.least.code)} {inYear(then)} Türkiye
          ortalamasının {percent(h.least.shareThen)} kadardı, bugün {percent(h.least.shareNow)} kadar. En çok artan
          il {name(h.most.code)}: {formatNumber(h.most.growth, 1)} kat.
        </>
      ),
    });
  }

  return (
    <section aria-labelledby="one-cikanlar">
      <h2 id="one-cikanlar">Öne çıkanlar</h2>
      <ul className={styles.tiles}>
        {tiles.map((tile) => (
          <li key={tile.title} className={styles.tile}>
            <p className={styles.figure}>{tile.figure}</p>
            <p className={styles.title}>{tile.title}</p>
            <p className={styles.text}>{tile.text}</p>
          </li>
        ))}
      </ul>
      <p className={styles.note}>Bugün: {now.ad} dönem, {now.aralik}.</p>
    </section>
  );
}
