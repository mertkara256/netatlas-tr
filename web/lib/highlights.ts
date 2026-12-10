import type { Area } from "./data";
import { HIGH_TESTS } from "./metrics";

/** How much a province's download speed grew between two periods, and its speed as a share of Türkiye's in each. */
export type Growth = { code: string; growth: number; shareThen: number; shareNow: number };

/** What the provinces page says above its table (app/il/), from the download speeds of two periods. */
export type ProvinceHighlights = {
  /** Provinces faster than Türkiye now, the fastest first, and how many are slower (an equal one is neither). */
  above: string[];
  below: number;
  /** The faster provinces' share of the devices measured now. Türkiye's value is its provinces' values weighted by
   *  their devices, so this share is why it sits above most of them. */
  aboveDevices: number;
  /** The province in the middle when they are ranked by speed now. */
  middle: string;
  /** Faster than Türkiye then but not now, and now but not then, in alphabetical order. */
  fellBelow: string[];
  roseAbove: string[];
  /** Türkiye's growth from then to now, and the provinces' lowest and highest among those with HIGH_TESTS tests in
   *  both periods; null if none has. */
  nationalGrowth: number;
  least: Growth | null;
  most: Growth | null;
};

const download = (area: Area, period: string) => area.hiz[period]?.indirme_mbps;

/** The highlights of `provinces` (Türkiye left out) against `national`, with each province's devices `now`. */
export function provinceHighlights({ provinces, national, devices, then, now }: {
  provinces: Record<string, Area>;
  national: Area;
  devices: Record<string, number>;
  then: string;
  now: string;
}): ProvinceHighlights {
  const nationalThen = download(national, then) ?? NaN;
  const nationalNow = download(national, now) ?? NaN;
  const speed = (code: string, period: string) => download(provinces[code], period);
  const byName = (a: string, b: string) => provinces[a].ad.localeCompare(provinces[b].ad, "tr");

  // Slowest first.
  const measured = Object.keys(provinces)
    .filter((code) => speed(code, now) !== undefined)
    .sort((a, b) => speed(a, now)! - speed(b, now)!);
  const above = measured.filter((code) => speed(code, now)! > nationalNow).reverse();
  const aboveThen = Object.keys(provinces).filter((code) => (speed(code, then) ?? 0) > nationalThen);
  const devicesOf = (codes: string[]) => codes.reduce((sum, code) => sum + (devices[code] ?? 0), 0);

  const growths: Growth[] = measured
    .filter((code) => [then, now].every((period) => (provinces[code].hiz[period]?.test ?? 0) >= HIGH_TESTS))
    .map((code) => ({
      code,
      growth: speed(code, now)! / speed(code, then)!,
      shareThen: speed(code, then)! / nationalThen,
      shareNow: speed(code, now)! / nationalNow,
    }))
    .sort((a, b) => a.growth - b.growth);

  return {
    above,
    below: measured.filter((code) => speed(code, now)! < nationalNow).length,
    aboveDevices: devicesOf(above) / devicesOf(measured),
    middle: measured[Math.floor((measured.length - 1) / 2)],
    fellBelow: aboveThen.filter((code) => measured.includes(code) && !above.includes(code)).sort(byName),
    roseAbove: above.filter((code) => !aboveThen.includes(code)).sort(byName),
    nationalGrowth: nationalNow / nationalThen,
    least: growths[0] ?? null,
    most: growths[growths.length - 1] ?? null,
  };
}
