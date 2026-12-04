import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { cambridgeMaterial } from "../lib/cambridge-papers";
import { learningTask, learningTasks, type LearningTask } from "../lib/english-learning";
import { contentSchema, type Item } from "../lib/game";
import { cambridgeCounts, cambridgeLevelSchema, starterPaperSchema } from "../lib/games/starters";
import { builtInMediaUrls } from "../lib/media";
import { phonicsLessonIds, phonicsSample } from "../lib/phonics-samples";

function checkMedia(items: Item[]) {
  for (const path of Object.values(builtInMediaUrls(items))) expect(existsSync("public" + path.split("?")[0]), path).toBe(true);
}

test("all English Activities and Phonics lessons have usable content and local media", () => {
  expect(phonicsLessonIds).toHaveLength(13);
  for (const mode of phonicsLessonIds) {
    const { items } = phonicsSample(mode);
    expect(items.map(item => item.answers[0]), mode).toHaveLength(2);
    for (const item of items) {
      expect(item.options).toContain(item.answers[0]);
      expect(new Set(item.options).size).toBe(item.options?.length);
      expect(item.explanation).toBeTruthy();
    }
    checkMedia(items);
  }
  const tasks = Object.keys(learningTasks) as LearningTask[];
  expect(tasks).toHaveLength(10);
  for (const task of tasks) {
    const { template, items } = learningTask(task);
    expect(contentSchema(template).safeParse(items).error?.issues, task).toBeUndefined();
    checkMedia(items);
  }
});

test("both Cambridge sets contain 88 parts and 18 mocks with the expected sections", () => {
  const totals = { parts: 0, mocks: 0 };
  for (const level of cambridgeLevelSchema.options) for (const paper of starterPaperSchema.options) {
    const counts = cambridgeCounts({ level: level === "starters" ? undefined : level, paper });
    for (const edition of ["1", "2"] as const) {
      const label = `${level} / ${paper} / ${edition}`;
      const mock = cambridgeMaterial(level, paper, undefined, edition)!;
      expect(mock.items, label).toHaveLength(counts.reduce((total, count) => total + count, 0));
      expect(contentSchema(mock.template).safeParse(mock.items).error?.issues, label).toBeUndefined();
      checkMedia(mock.items);
      totals.mocks++;
      for (const [index, count] of counts.entries()) {
        const part = cambridgeMaterial(level, paper, index + 1, edition)!;
        expect(part.items, `${label} / ${index + 1}`).toHaveLength(count);
        expect(part.items.every(item => item.practice?.starters?.part === index + 1)).toBe(true);
        totals.parts++;
      }
    }
  }
  expect(totals).toEqual({ parts: 88, mocks: 18 });
});
