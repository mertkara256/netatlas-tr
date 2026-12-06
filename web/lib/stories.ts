import type { AreaKind, SpeedValues, View } from "./data";
import { formatNumber } from "./format";
import type { Camera } from "./mapHash";
import type { MetricId } from "./metrics";

export type ExploreStory = {
  id: string;
  /** Short, single-line title shown in the Keşfet menu and story banner. */
  title: string;
  /** Concise 1-line hook shown under the title inside the Keşfet menu. */
  subtitle: string;
  /** Quiet right-aligned cue (e.g. "9,2×", "475 m · 1 km"). */
  cue: string;
  /** Context sentence shown in the active StoryBanner once opened. */
  summary: string;
  period: string;
  /** Optional left-hand period to activate the split-screen comparison divider. */
  compare?: string;
  metric: MetricId;
  view: View;
  /** Zoom back out to all of Türkiye instead of flying to a specific point. */
  fitTurkey?: boolean;
  camera?: Camera;
  selection?: { kind: AreaKind; code: string; point?: [number, number] };
};

/** Full bounding box of Türkiye, matching TURKEY_BOUNDS in MapView.tsx. */
export const TURKEY_STORY_BBOX: [number, number, number, number] = [25.6, 35.8, 44.9, 42.2];

/** Curated guided entry points grounded in real findings across the atlas, each showcasing a
 *  different capability: period divider, 475 m + 1 km client-side query, district speed-band
 *  inequality, BTK per-household correction, and urban-rural / latency patterns. */
export function buildStories(
  nationalSpeeds: Record<string, SpeedValues>,
  firstPeriodId: string,
  latestPeriodId: string,
): ExploreStory[] {
  const first = nationalSpeeds[firstPeriodId];
  const latest = nationalSpeeds[latestPeriodId];
  const ratio = first && latest && first.indirme_mbps > 0 ? latest.indirme_mbps / first.indirme_mbps : null;
  const leapCue = ratio ? `${formatNumber(ratio, 1)}×` : `${firstPeriodId}–Güncel`;
  const leapSummary = first && latest
    ? `Perdeyi sürükleyip ${firstPeriodId} (${formatNumber(first.indirme_mbps, 1)} Mbps) ile güncel dönemi (${formatNumber(latest.indirme_mbps, 1)} Mbps) karşılaştır.`
    : "Perdeyi sürükleyip iki dönemin ölçülen hızlarını yan yana karşılaştır.";

  return [
    {
      id: "yillik-sicrama",
      title: `${firstPeriodId} → Güncel`,
      subtitle: "Perdeli karşılaştırmayla Türkiye'nin hız artışı",
      cue: leapCue,
      summary: leapSummary,
      period: latestPeriodId,
      compare: firstPeriodId,
      metric: "indirme",
      view: "kareler",
      fitTurkey: true,
    },
    {
      id: "kadikoy-1km",
      title: "Kadıköy",
      subtitle: "Sokak düzeyinde 475 m kareler ve 1 km sorgusu",
      cue: "475 m · 1 km",
      summary: "Paneldeki 1 km çevresi, doğrudan tarayıcıda çözülen vektör karolarından hesaplanır.",
      period: latestPeriodId,
      metric: "indirme",
      view: "kareler",
      camera: { zoom: 13.4, lat: 40.9885, lon: 29.0285 },
      selection: { kind: "ilceler", code: "TUR034023", point: [29.0285, 40.9885] },
    },
    {
      id: "beykoz-dagilim",
      title: "Beykoz",
      subtitle: "Ortalamanın gizlediği ilçe içi hız dağılımı",
      cue: "Hız bantları",
      summary: "Paneldeki dağılım, aynı ilçe içindeki hızlı ve yavaş 475 m kareleri ayrı ayrı gösterir.",
      period: latestPeriodId,
      metric: "indirme",
      view: "kareler",
      camera: { zoom: 11.1, lat: 41.132, lon: 29.155 },
      selection: { kind: "ilceler", code: "TUR034011" },
    },
    {
      id: "diyarbakir-hane",
      title: "Diyarbakır",
      subtitle: "Kişi başı ve hane başı fiber farkı",
      cue: "Hane başı",
      summary: "Kalabalık haneler kişi başı aboneliği geride gösterir; panelde TÜİK hane büyüklüğüyle düzeltilmiş değere bak.",
      period: latestPeriodId,
      metric: "indirme",
      view: "iller",
      camera: { zoom: 7.4, lat: 37.98, lon: 40.22 },
      selection: { kind: "iller", code: "21" },
    },
    {
      id: "hatay-gecikme",
      title: "Hatay",
      subtitle: "Yoğun kentte bile yüksek gecikme",
      cue: "Gecikme · ms",
      summary: "Hatay'da ortalama gecikme Türkiye ortalamasının iki katından fazla; yoğun kent ölçümleri bile kır düzeyinde.",
      period: latestPeriodId,
      metric: "gecikme",
      view: "kareler",
      camera: { zoom: 8.8, lat: 36.35, lon: 36.22 },
      selection: { kind: "iller", code: "31" },
    },
  ];
}
