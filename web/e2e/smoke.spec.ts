import { expect, test, type Locator, type Page } from "@playwright/test";

const STUB_STYLE = JSON.stringify({
  version: 8,
  sources: {},
  layers: [{ id: "background", type: "background", paint: { "background-color": "#f9f9f7" } }],
});

async function stubOpenFreeMap(page: Page) {
  await page.route("https://tiles.openfreemap.org/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: STUB_STYLE }),
  );
}

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console.error: ${message.text()}`);
  });
  return errors;
}

test("home page renders the map and fetches PMTiles via HTTP Range", async ({ page }) => {
  await stubOpenFreeMap(page);
  const errors = watchErrors(page);
  const rangeResponses: string[] = [];
  page.on("response", (response) => {
    if (response.url().includes(".pmtiles") && response.status() === 206) {
      rangeResponses.push(response.url());
    }
  });

  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1, name: "NetAtlas TR" })).toBeVisible();

  const canvas = page.locator(".maplibregl-canvas").first();
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThan(200);
  expect(box!.height).toBeGreaterThan(200);

  await expect.poll(() => rangeResponses.length).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test("basemap failure falls back cleanly", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.route("https://tiles.openfreemap.org/**", (route) => route.abort("failed"));

  const rangeResponses: string[] = [];
  page.on("response", (response) => {
    if (response.url().includes(".pmtiles") && response.status() === 206) {
      rangeResponses.push(response.url());
    }
  });

  await page.goto("./");
  await expect(page.locator(".maplibregl-canvas").first()).toBeVisible();
  await expect.poll(() => rangeResponses.length).toBeGreaterThan(0);
  expect(pageErrors).toEqual([]);
});

test("Turkish search opens the region panel, updates the URL hash, and closes on Escape", async ({ page }) => {
  await stubOpenFreeMap(page);
  const errors = watchErrors(page);

  await page.goto("./");
  const search = page.getByRole("combobox", { name: "İl ya da ilçe ara" });
  await search.click();
  await search.fill("sanliurfa");

  const option = page.getByRole("option", { name: /Şanlıurfa/ });
  await expect(option).toBeVisible();
  await search.press("Enter");

  const panel = page.getByRole("complementary", { name: "Bölge bilgileri" });
  await expect(panel).toBeVisible();
  await expect(panel.getByRole("heading", { level: 2, name: "Şanlıurfa" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.location.hash)).toContain("s=iller:63");

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(search).toBeFocused();
  await expect.poll(() => page.evaluate(() => window.location.hash)).not.toContain("s=iller:63");
  expect(errors).toEqual([]);
});

test("a search selection stays open when the district from the address finishes loading", async ({ page }) => {
  await stubOpenFreeMap(page);
  const { promise: releaseDistricts, resolve: release } = Promise.withResolvers<void>();
  await page.route("**/data/ilceler.json", async (route) => {
    await releaseDistricts;
    await route.fulfill({ response: await route.fetch() });
  });

  const districtRequest = page.waitForRequest("**/data/ilceler.json");
  await page.goto("./#s=ilceler:TUR034011");
  await districtRequest;

  const search = page.getByRole("combobox", { name: "İl ya da ilçe ara" });
  await search.fill("sanliurfa");
  await page.getByRole("option", { name: /Şanlıurfa/ }).click();
  const panel = page.getByRole("complementary", { name: "Bölge bilgileri" });
  const province = panel.getByRole("heading", { level: 2, name: "Şanlıurfa" });
  await expect(province).toBeVisible();

  // The table shows when the district data has been rendered.
  await page.getByRole("group", { name: "Gösterim" }).getByRole("button", { name: "Tablo" }).click();
  release();
  await expect(page.getByRole("table", { name: /^İlçeler,/ })).toBeVisible();
  await expect(province).toBeVisible();
});

test("controls switch metric, view, period, and period comparison divider", async ({ page }) => {
  await stubOpenFreeMap(page);
  const errors = watchErrors(page);

  await page.goto("./");
  const metricGroup = page.getByRole("group", { name: "Gösterge" });
  const uploadBtn = metricGroup.getByRole("button", { name: "Yükleme" });
  await uploadBtn.click();
  await expect(uploadBtn).toHaveAttribute("aria-pressed", "true");

  const viewGroup = page.getByRole("group", { name: "Görünüm" });
  const provincesBtn = viewGroup.getByRole("button", { name: "İller" });
  await provincesBtn.click();
  await expect(provincesBtn).toHaveAttribute("aria-pressed", "true");

  await expect.poll(() => page.evaluate(() => window.location.hash)).toContain("m=yukleme");
  await expect.poll(() => page.evaluate(() => window.location.hash)).toContain("g=iller");

  const periodBtn = page.getByRole("group", { name: "Dönem" }).getByRole("button", { name: /^2020/ });
  await periodBtn.click();
  await expect(periodBtn).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => page.evaluate(() => window.location.hash)).toContain("d=2020");

  const compareBtn = page.getByRole("button", { name: "İki dönemi karşılaştır" });
  await compareBtn.click();
  await expect(compareBtn).toHaveAttribute("aria-pressed", "true");

  const slider = page.getByRole("slider", { name: "Karşılaştırma çizgisi" });
  await expect(slider).toBeVisible();
  await expect(slider).toHaveAttribute("aria-valuenow", "50");
  await expect(page.locator(".maplibregl-canvas")).toHaveCount(2);

  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuenow", "55");

  await compareBtn.click();
  await expect(slider).toBeHidden();
  expect(errors).toEqual([]);
});

test("table view filters areas and opens the region panel", async ({ page }) => {
  await stubOpenFreeMap(page);
  const errors = watchErrors(page);

  await page.goto("./");
  await page.getByRole("group", { name: "Görünüm" }).getByRole("button", { name: "İller" }).click();
  await page.getByRole("group", { name: "Gösterim" }).getByRole("button", { name: "Tablo" }).click();

  await expect(page.getByRole("region", { name: "Hız haritası" })).toBeHidden();
  await expect(page.getByText("81 il", { exact: true })).toBeVisible();
  await expect(page.getByRole("table")).toBeVisible();

  await page.getByRole("searchbox", { name: "İllerde ara" }).fill("ankara");
  await expect(page.getByText("1 il", { exact: true })).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByRole("table").getByRole("button", { name: "Ankara" }).click();

  const panel = page.getByRole("complementary", { name: "Bölge bilgileri" });
  await expect(panel).toBeVisible();
  await expect(panel.getByRole("heading", { level: 2, name: "Ankara" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("the district panel shows the selected period's download distribution on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await stubOpenFreeMap(page);
  const errors = watchErrors(page);
  await page.route("**/data/ilceler.json", async (route) => {
    const response = await route.fetch();
    const districts = await response.json();
    districts.TUR034011.indirme_dagilimi = { "2025": [1, 2, 0, 1], "2024": [0, 0, 0, 0] };
    delete districts.TUR034007.indirme_dagilimi;
    await route.fulfill({ response, json: districts });
  });

  await page.goto("./#d=2025&g=ilceler");
  await page.getByRole("group", { name: "Gösterim" }).getByRole("button", { name: "Tablo" }).click();
  const periods = page.getByRole("group", { name: "Dönem" });
  await expect(periods.getByRole("button", { name: /^2025/ })).toHaveAttribute("aria-pressed", "true");
  const filter = page.getByRole("searchbox", { name: "İlçelerde ara" });
  await filter.fill("beykoz");
  await page.getByRole("button", { name: "Beykoz", exact: true }).click();

  const panel = page.getByRole("complementary", { name: "Bölge bilgileri" });
  const distribution = panel.getByRole("region", { name: "İlçede hız nasıl dağılıyor?" });
  await expect(distribution.getByRole("listitem")).toHaveText([
    "50 Mbps altı 1 kare · %25,0", "50–100 Mbps 2 kare · %50,0", "100–200 Mbps 0 kare · %0,0", "200 Mbps ve üstü 1 kare · %25,0",
  ]);
  await expect(distribution.getByText(/en az 10 test yapılan 4 kare hesaba katıldı/)).toBeVisible();
  await expect(panel).toHaveJSProperty("scrollWidth", await panel.evaluate((el) => el.clientWidth));

  await periods.getByRole("button", { name: /^2024/ }).click();
  await expect(distribution.getByText(/en az 10 test yapılan 475 m'lik kare yok/)).toBeVisible();
  await expect(distribution.getByRole("listitem")).toHaveCount(0);

  await panel.getByRole("button", { name: "Paneli kapat" }).click();
  await filter.fill("bakirkoy");
  await page.getByRole("button", { name: "Bakırköy", exact: true }).click();
  await expect(panel.getByRole("heading", { name: "Bakırköy" })).toBeVisible();
  await expect(distribution).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("URL hash deep-link restores period, metric, view, and selection", async ({ page }) => {
  await stubOpenFreeMap(page);
  const errors = watchErrors(page);

  await page.goto("./#d=2024&m=yukleme&g=iller&s=iller:06");

  const panel = page.getByRole("complementary", { name: "Bölge bilgileri" });
  await expect(panel).toBeVisible();
  await expect(panel.getByRole("heading", { level: 2, name: "Ankara" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Gösterge" }).getByRole("button", { name: "Yükleme" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("group", { name: "Görünüm" }).getByRole("button", { name: "İller" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("group", { name: "Dönem" }).getByRole("button", { name: /^2024/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(errors).toEqual([]);
});

test("static pages, JSON-LD Dataset markup, CSV downloads, and mobile layout", async ({ page }) => {
  await stubOpenFreeMap(page);
  const errors = watchErrors(page);

  await page.goto("il/");
  await expect(page.getByRole("heading", { level: 1, name: "İller" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Öne çıkanlar" })).toBeVisible();
  expect(await page.locator("tbody tr").count()).toBeGreaterThanOrEqual(82);

  // Fastest first until a header is clicked, then by that column; Türkiye's row stays on top.
  const table = page.getByRole("table");
  const column = async (n: number) => (await table.locator(`tbody tr:not(:first-child) > :nth-child(${n})`).allTextContents())
    .map((text) => Number(text.replace(",", ".")));
  const sorted = (values: number[], dir: number) => values.length === 81 && values.every((v, i) => !i || dir * (v - values[i - 1]) >= 0);
  await expect(table.locator("tbody tr").first().locator("th")).toHaveText("Türkiye");
  expect(sorted(await column(2), -1)).toBe(true);
  // At 1280 px the whole table fits, so its box clips rather than scrolls; the attribute also shows React has
  // hydrated the table, so the clicks below are heard.
  await expect(page.locator("div[data-fits] > table")).toBeVisible();
  const then = table.getByRole("columnheader", { name: "2019" });
  await then.getByRole("button").click();
  await expect(then).toHaveAttribute("aria-sort", "descending");
  expect(sorted(await column(3), -1)).toBe(true);
  await then.getByRole("button").click();
  await expect(then).toHaveAttribute("aria-sort", "ascending");
  expect(sorted(await column(3), 1)).toBe(true);
  await expect(table.locator("tbody tr").first().locator("th")).toHaveText("Türkiye");

  await page.getByRole("searchbox", { name: "İllerde ara" }).fill("erz");
  await expect(table.locator("tbody tr")).toHaveCount(3);
  await page.getByRole("searchbox", { name: "İllerde ara" }).fill("");

  await table.getByRole("link", { name: "İstanbul" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "İstanbul" })).toBeVisible();
  await page.getByRole("link", { name: "Haritada aç", exact: true }).click();

  const panel = page.getByRole("complementary", { name: "Bölge bilgileri" });
  await expect(panel.getByRole("heading", { level: 2, name: "İstanbul" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.location.hash)).toContain("s=iller:34");

  await page.goto("fiber/");
  await expect(page.getByRole("heading", { level: 1, name: "Fiber, telefon hattını nerede geçti?" })).toBeVisible();
  await expect(page.locator(".maplibregl-canvas").first()).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Türkiye nerede?" })).toBeVisible();

  await page.goto("yontem/");
  await expect(page.getByRole("heading", { level: 1, name: "Yöntem ve kaynaklar" })).toBeVisible();
  const ldJsonRaw = await page.locator('script[type="application/ld+json"]').textContent();
  expect(ldJsonRaw).not.toBeNull();
  const ldJson = JSON.parse(ldJsonRaw!);
  expect(ldJson["@type"]).toBe("Dataset");
  expect(ldJson.distribution).toHaveLength(3);

  for (const file of ["iller_hiz.csv", "ilceler_hiz.csv", "iller_yerlesim.csv"]) {
    const res = await page.request.get(`veri/${file}`);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/csv");
    const lines = (await res.text()).trim().split("\n");
    expect(lines.length).toBeGreaterThan(10);
  }

  await page.setViewportSize({ width: 375, height: 812 });
  for (const route of ["./", "il/", "il/istanbul/", "fiber/", "yontem/"]) {
    await page.goto(route);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, `horizontal overflow on ${route}`).toBe(false);
  }

  // On a phone the provinces table scrolls sideways in its box; the names and their "İl" header stay at its left.
  await page.goto("il/");
  const box = page.getByRole("table").locator("xpath=..");
  await box.evaluate((element) => { element.scrollLeft = element.scrollWidth; });
  const left = async (locator: Locator) => (await locator.boundingBox())!.x;
  const boxLeft = await left(box);
  // Within the box's 1 px border.
  expect(Math.abs(await left(page.getByRole("columnheader", { name: "İl", exact: true })) - boxLeft)).toBeLessThanOrEqual(2);
  expect(Math.abs(await left(page.locator("tbody tr").nth(1).locator("th")) - boxLeft)).toBeLessThanOrEqual(2);
  expect(await left(page.getByRole("columnheader", { name: "Güncel", exact: true }))).toBeLessThan(boxLeft);

  expect(errors).toEqual([]);
});

test("national HUD, theme switcher, Explore stories, compare hash, and share button work cleanly", async ({ page }) => {
  await stubOpenFreeMap(page);
  const errors = watchErrors(page);

  await page.goto("./");

  // National KPI HUD shows Türkiye's headline download figure with natural Turkish counts.
  const hud = page.getByRole("region", { name: "Türkiye özeti" });
  await expect(hud).toBeVisible();
  await expect(hud).toContainText("Güncel");
  await expect(hud).toContainText("Mbps");
  await expect(hud).toContainText("milyon test");
  await expect(hud).toContainText("bin kare");

  // 1-click theme switcher flips between light and dark, updates mobile theme-color, and persists across navigation.
  const toDark = page.getByRole("button", { name: "Koyu temaya geç" });
  await toDark.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: "Açık temaya geç" })).toBeVisible();
  const darkMetaColors = await page.locator('meta[name="theme-color"]').evaluateAll((els) => els.map((e) => e.getAttribute("content")));
  expect(darkMetaColors.every((c) => c === "#15171a")).toBe(true);

  await page.getByRole("navigation", { name: "Sayfalar" }).getByRole("link", { name: "Fiber" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("navigation", { name: "Sayfalar" }).getByRole("link", { name: "Harita" }).click();

  // Guided Explore menu opens the comparison story, updates the URL hash with k=, and shows the story banner.
  await page.getByRole("button", { name: "Keşfet" }).click();
  const explore = page.getByRole("region", { name: "Öne çıkan görünümler" });
  await expect(explore).toBeVisible();
  await explore.getByRole("button", { name: /2019 → Güncel/ }).click();

  await expect(page.getByRole("slider", { name: "Karşılaştırma çizgisi" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.location.hash)).toContain("k=2019");
  await expect(page.getByRole("button", { name: "Sonraki →" })).toBeVisible();

  // Stepping to the next story opens Kadıköy and preserves deep-linkable hash.
  await page.getByRole("button", { name: "Sonraki →" }).click();
  const panel = page.getByRole("complementary", { name: "Bölge bilgileri" });
  await expect(panel.getByRole("heading", { level: 2, name: "Kadıköy" })).toBeVisible();

  // Deep-linking with k= restores comparison mode directly.
  await page.goto("./#d=guncel&k=2019&m=indirme&g=kareler");
  await expect(page.getByRole("slider", { name: "Karşılaştırma çizgisi" })).toBeVisible();

  // Share button copies the live address and gives confirmation feedback.
  await page.evaluate(() => {
    let copied = "";
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (text: string) => { copied = text; (window as unknown as { __copied: string }).__copied = copied; } },
    });
  });
  await page.getByRole("button", { name: "Bu görünümü paylaş" }).click();
  await expect(page.getByRole("button", { name: "Görünüm bağlantısı kopyalandı" })).toBeVisible();
  const copiedUrl = await page.evaluate(() => (window as unknown as { __copied?: string }).__copied ?? "");
  expect(copiedUrl).toContain("k=2019");

  expect(errors).toEqual([]);
});
