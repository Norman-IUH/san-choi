import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { contentSchema, grade, makePlayItems } from "../lib/game";
import { practiceSample } from "../lib/practice-samples";
import { listeningModes, isPhonics, pictureToken, practiceTemplate } from "../lib/games/practice";
import { readingSample, readingSamples } from "../lib/reading-samples";
import type { AudioPracticeMode, ReadingMode } from "../lib/games/practice";
import { grammarSample, grammarTopics } from "../lib/grammar-samples";
import { builtInMediaUrls } from "../lib/media";
import { vocabularyCatalog } from "../lib/vocabulary-catalog";

test("listening modes use real assets and hide keys and transcripts from students", () => {
  for (const mode of (Object.keys(listeningModes) as AudioPracticeMode[]).filter(mode => !isPhonics(mode))) {
    const item = practiceSample(mode).item;
    const template = practiceTemplate(mode);
    expect(contentSchema(template).safeParse([item]).success, mode).toBe(true);
    const view = makePlayItems(template, [item])[0];
    expect(view).not.toHaveProperty("answers");
    expect(view).not.toHaveProperty("alternatives");
    expect(view.practice?.transcript).toBeUndefined();
    const answer = item.practice?.pictureChoices ? pictureToken(item.options.indexOf(item.answers[0])) : item.answers[0];
    const response = item.practice?.correctRegion ? [answer, `Vùng ${item.practice.correctRegion}`] : [answer];
    expect(grade(template, [item], [response]).score).toBe(1);
    expect(grade(template, [item], [[]]).score).toBe(0);
    expect(grade(template, [item], [["Wrong"]]).score).toBe(0);
    for (const path of Object.values(builtInMediaUrls([item]))) expect(existsSync("public" + path.split("?")[0])).toBe(true);
  }
  const dictation = practiceSample("dictation").item;
  expect(grade("type-answer", [dictation], [["i have  two red cups"]]).score).toBe(1);
  expect(JSON.stringify(makePlayItems("type-answer", [dictation]))).not.toContain(dictation.answers[0]);
  dictation.practice!.stimulus = dictation.alternatives![0];
  expect(contentSchema("type-answer").safeParse([dictation]).success).toBe(false);
});

test("picture responses use neutral tokens and colour needs both the region and colour", () => {
  const picture = practiceSample("listen").item;
  const view = makePlayItems("quiz", [picture])[0];
  expect(view.options).toEqual(expect.arrayContaining(["image-1", "image-2", "image-3"]));
  expect(JSON.stringify(view)).not.toMatch(/apple|ruler|book/);
  expect(grade("quiz", [picture], [["apple"]]).score).toBe(0);
  const colour = practiceSample("colour").item;
  Object.assign(colour.practice!, { regions: [{ x: 25, y: 25, width: 15, height: 15 }, { x: 75, y: 75, width: 15, height: 15 }], correctRegion: 2 });
  expect(contentSchema("quiz").safeParse([colour]).success).toBe(true);
  expect(makePlayItems("quiz", [colour])[0].practice).not.toHaveProperty("correctRegion");
  expect(grade("quiz", [colour], [["blue", "Vùng 1"]]).score).toBe(0);
  expect(grade("quiz", [colour], [["blue", "Vùng 2"]]).score).toBe(1);
  const matching = practiceSample("listen-match").items;
  expect(contentSchema("quiz").safeParse(matching).success).toBe(true);
  expect(grade("quiz", matching, [["kite"], ["apple"]]).score).toBe(2);
  expect(grade("quiz", matching, [["kite"], ["kite"]]).score).toBe(0);
});

test("phonics requires a teacher-reviewed clip and the only opt-in transcript is dialogue", () => {
  for (const mode of (Object.keys(listeningModes) as AudioPracticeMode[]).filter(isPhonics)) {
    const { items } = practiceSample(mode);
    expect(items).toHaveLength(2);
    expect(contentSchema("quiz").safeParse(items).success).toBe(false);
    for (const item of items) {
      expect(existsSync("public" + item.media!.audio)).toBe(true);
      item.practice!.reviewedAudio = true;
    }
    expect(contentSchema("quiz").safeParse(items).success).toBe(true);
    expect(grade("quiz", items, [items[0].answers, [items[1].options[1]]]).score).toBe(1);
    if (mode === "blending" || mode === "cvc") {
      const view = makePlayItems("quiz", items)[0];
      expect(view.practice?.letters).toEqual([...items[0].practice!.letters!].sort());
      expect(view.options).toEqual([]);
      expect(JSON.stringify(view)).not.toContain(JSON.stringify(items[0].answers[0]));
    }
    items[0].media = { audio: "/audio/practice/aa1000000001.wav" };
    expect(contentSchema("quiz").safeParse(items).success).toBe(false);
    items[0].media = { audio: "11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222.wav" };
    expect(contentSchema("quiz").safeParse(items).success).toBe(true);
  }
  const dialogue = practiceSample("dialogue").item;
  dialogue.practice!.showTranscript = true;
  expect(makePlayItems("quiz", [dialogue])[0].practice?.transcript).toBe(dialogue.practice!.transcript);
});

test("all six Reading modes score from the server source and project one shared stimulus", () => {
  for (const mode of Object.keys(readingSamples) as ReadingMode[]) {
    const { template, items } = readingSample(mode);
    expect(contentSchema(template).safeParse(items).success, mode).toBe(true);
    const projected = makePlayItems(template, items);
    expect(projected.filter(item => item.practice?.stimulus)).toHaveLength(1);
    expect(projected.every(item => !Object.hasOwn(item, "answers") && !Object.hasOwn(item, "explanation"))).toBe(true);
    expect(grade(template, items, items.map(item => item.answers)).score).toBe(items.length);
    expect(grade(template, items, items.map(() => [])).score).toBe(0);
  }
});

test("all catalog pronunciation pointers exist and coverage counts are real", () => {
  expect(vocabularyCatalog.filter(word => word.ipa && word.ipa_us && word.example && word.example_vi)).toHaveLength(444);
  expect(vocabularyCatalog.filter(word => word.uk)).toHaveLength(444);
  expect(vocabularyCatalog.filter(word => word.us)).toHaveLength(444);
  for (const word of vocabularyCatalog) {
    for (const path of [word.uk, word.us]) if (path) expect(existsSync("public" + path), path).toBe(true);
  }
});

test("each of the 21 Grammar groups accepts valid forms and keeps review explanations private", () => {
  expect(grammarTopics).toHaveLength(21);
  for (const topic of grammarTopics) {
    const { template, items } = grammarSample(topic.key)!;
    expect(contentSchema(template).safeParse(items).success, topic.key).toBe(true);
    expect(grade(template, items, [items[0].answers]).score).toBe(1);
    for (const value of items[0].alternatives ?? []) expect(grade(template, items, [[value]]).score).toBe(1);
    expect(grade(template, items, [[items[0].options[1] ?? "wrong"]]).score).toBe(0);
    expect(makePlayItems(template, items)[0]).not.toHaveProperty("explanation");
  }
});
