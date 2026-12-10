import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { loadLib } from "./load.mjs";

const { provinceHighlights } = loadLib("highlights");

const area = (ad, then, now, { testsThen = 1000, testsNow = 1000 } = {}) => ({
  ad,
  hiz: { 2019: { indirme_mbps: then, test: testsThen }, guncel: { indirme_mbps: now, test: testsNow } },
});
const national = area("Türkiye", 20, 200);
const provinces = {
  "06": area("Ankara", 25, 230),
  "16": area("Bursa", 18, 210),
  "19": area("Çorum", 22, 120),
  "81": area("Düzce", 15, 150),
  "22": area("Edirne", 30, 90, { testsThen: 150 }),
  "76": area("Iğdır", 10, 200),
  "30": area("Hakkari", 12, 180, { testsNow: 199 }),
};
const devices = { "06": 600, "16": 200, "19": 100, "81": 50, "22": 25, "76": 15, "30": 10 };
const highlights = (options = {}) => provinceHighlights({ provinces, national, devices, then: "2019", now: "guncel", ...options });

test("provinces faster than Türkiye come fastest first, with their share of the devices", () => {
  const h = highlights();
  assert.deepEqual(h.above, ["06", "16"]);
  // Iğdır equals Türkiye: neither above nor below.
  assert.equal(h.below, 4);
  assert.equal(h.aboveDevices, 0.8);
  // Edirne 90, Çorum 120, Düzce 150, Hakkari 180, Iğdır 200, Bursa 210, Ankara 230.
  assert.equal(h.middle, "30");
});

test("those that fell below Türkiye and those that rose above it are named in Turkish alphabetical order", () => {
  const h = highlights();
  assert.deepEqual(h.fellBelow, ["19", "22"]);
  assert.deepEqual(h.roseAbove, ["16"]);
});

test("the growth extremes leave out values from fewer than HIGH_TESTS tests in either period", () => {
  const h = highlights();
  assert.equal(h.nationalGrowth, 10);
  // Edirne (3x, 150 tests in 2019) and Hakkari (15x, 199 tests now) are left out.
  assert.deepEqual(h.least, { code: "19", growth: 120 / 22, shareThen: 22 / 20, shareNow: 120 / 200 });
  assert.deepEqual(h.most, { code: "76", growth: 20, shareThen: 0.5, shareNow: 1 });
});

test("with no province measured enough in both periods there are no growth extremes", () => {
  const few = Object.fromEntries(Object.entries(provinces).map(([code, p]) => [code, area(p.ad, 10, 100, { testsThen: 5 })]));
  const h = highlights({ provinces: few });
  assert.equal(h.least, null);
  assert.equal(h.most, null);
});

// The page says Türkiye's value is above most provinces because the faster ones hold most of the devices. That holds
// because Türkiye's value is its provinces' values weighted by their devices; data/processed/iller_hiz.csv has the
// devices. Skipped where the site data has not been downloaded into public/data/.
const iller = new URL("../public/data/iller.json", import.meta.url);
const csv = new URL("../../data/processed/iller_hiz.csv", import.meta.url);

test("Türkiye's download speed is its provinces' weighted by their devices, in every period", {
  skip: !existsSync(iller) && "no site data in public/data/",
}, () => {
  const data = JSON.parse(readFileSync(iller, "utf8"));
  const [header, ...lines] = readFileSync(csv, "utf8").trim().split(/\r?\n/).map((line) => line.split(","));
  const [code, period, devicesAt] = ["il_kodu", "donem", "cihaz"].map((name) => header.indexOf(name));
  for (const { id } of data.donemler) {
    const rows = lines.filter((cells) => cells[period] === id && cells[code] !== "00");
    assert.equal(rows.length, 81, id);
    const total = rows.reduce((sum, cells) => sum + Number(cells[devicesAt]), 0);
    const weighted = rows.reduce((sum, cells) => sum + Number(cells[devicesAt]) * data.iller[cells[code]].hiz[id].indirme_mbps, 0) / total;
    // Both sides are rounded to 0.1 Mbps.
    assert.ok(Math.abs(weighted - data.iller["00"].hiz[id].indirme_mbps) <= 0.1, `${id}: ${weighted}`);
  }
});
