import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadLib } from "./load.mjs";

const { buildStories } = loadLib("stories");

const iller = JSON.parse(readFileSync(new URL("../public/data/iller.json", import.meta.url), "utf8"));
const ilceler = JSON.parse(readFileSync(new URL("../public/data/ilceler.json", import.meta.url), "utf8"));

test("every curated Explore story references valid periods and real province/district codes", () => {
  const periodIds = iller.donemler.map((p) => p.id);
  const stories = buildStories(iller.iller["00"].hiz, periodIds[0], periodIds[periodIds.length - 1]);
  assert.ok(stories.length >= 4);

  const ids = new Set();
  for (const story of stories) {
    assert.ok(!ids.has(story.id), `duplicate story id ${story.id}`);
    ids.add(story.id);
    assert.ok(periodIds.includes(story.period), `unknown period ${story.period}`);
    if (story.compare) {
      assert.ok(periodIds.includes(story.compare), `unknown compare period ${story.compare}`);
      assert.ok(periodIds.indexOf(story.compare) < periodIds.indexOf(story.period));
    }
    if (story.selection) {
      const store = story.selection.kind === "iller" ? iller.iller : ilceler;
      assert.ok(store[story.selection.code], `missing area ${story.selection.kind}:${story.selection.code}`);
    }
  }
});
