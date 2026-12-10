import type { Metadata } from "next";
import Link from "next/link";
import ProvinceHighlights from "@/components/ProvinceHighlights";
import ProvinceTable, { type ProvinceRow } from "@/components/ProvinceTable";
import SiteHeader from "@/components/SiteHeader";
import { fiberLead } from "@/lib/btk";
import { NATIONAL, periodText, type Area } from "@/lib/data";
import { inYear } from "@/lib/format";
import { provinceHighlights } from "@/lib/highlights";
import { readProvinceDevices, readProvinces } from "@/lib/serverData";
import { provincePath } from "@/lib/slug";
import styles from "../pages.module.css";

// The year the table and the highlights compare today's speeds with.
const THEN = "2019";

export const metadata: Metadata = {
  title: "İller · NetAtlas TR",
  description: "Türkiye'nin 81 ilinde ölçülen sabit internet hızı, 2019'dan bugüne değişim ve BTK erişim verisi.",
};

export default async function ProvincesPage() {
  const data = await readProvinces();
  const current = data.donemler[data.donemler.length - 1];
  const lastBtk = String(data.btk_yillari[data.btk_yillari.length - 1]);
  const national = data.iller[NATIONAL];
  const provinces = Object.fromEntries(Object.entries(data.iller).filter(([code]) => code !== NATIONAL));
  const row = (code: string, p: Area, href?: string): ProvinceRow => {
    const btk = p.btk![lastBtk];
    const lead = fiberLead(p.btk!);
    return {
      code,
      name: p.ad,
      href,
      now: p.hiz[current.id].indirme_mbps,
      then: p.hiz[THEN].indirme_mbps,
      per100: btk.abone_100,
      per100Households: btk.abone_100_hane,
      fiberShare: btk.fiber_payi,
      fiberSince: lead && { year: Number(lead.since), fromStart: lead.fromStart },
    };
  };
  const rows = Object.entries(provinces)
    .map(([code, p]) => row(code, p, provincePath(p.ad)))
    .sort((a, b) => a.name.localeCompare(b.name, "tr"));
  const highlights = provinceHighlights({
    provinces,
    national,
    devices: await readProvinceDevices(current.id),
    then: THEN,
    now: current.id,
  });

  return (
    <>
      <SiteHeader active="iller" />
      <main className={styles.page}>
        <h1>İller</h1>
      <p className={styles.lead}>
        81 ilde ölçülen ortalama sabit internet hızı ve BTK erişim verisi. Tablo sütun başlıklarıyla sıralanır; ayrıntı
        ve ilçeler için ilin adına tıkla.
      </p>
      <ProvinceHighlights highlights={highlights} provinces={provinces} national={national} then={THEN} now={current} />
      <h2>Tüm iller</h2>
      <ProvinceTable
        national={row(NATIONAL, national)}
        provinces={rows}
        nowLabel={current.ad}
        thenLabel={THEN}
        btkYear={lastBtk}
      />
      <p className={styles.footnote}>
        {current.ad}: {periodText(current)}. Hız: Speedtest® by Ookla® açık verisi, cihaz ağırlıklı ortalama; çubuklar
        {" "}{current.ad.toLocaleLowerCase("tr-TR")} indirme hızını, gri çizgi Türkiye ortalamasını gösterir. Erişim: BTK;
        hane sayısı TÜİK&apos;in ortalama hane büyüklüğünden (<Link href="/yontem/#hane">Yöntem</Link>). Aboneliklere iş
        yerleri de dahildir.
        Fiber öne geçti: o yıldan beri fiber abonelikleri telefon hattı (ADSL/VDSL) aboneliklerinden fazla; BTK verisi{" "}
        {inYear(data.btk_yillari[0])} başlıyor. <Link href="/fiber/">Fiber haritası</Link>.
      </p>
      </main>
    </>
  );
}
