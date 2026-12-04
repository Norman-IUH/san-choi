import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { learningTask, learningTasks, type LearningTask } from "../lib/english-learning";
import { contentSchema, grade, makePlayItems, levels } from "../lib/game";
import { builtInMediaUrls } from "../lib/media";
import { vocabularyCatalog } from "../lib/vocabulary-catalog";
import { dueWords, scheduleWord, studySchedules } from "../lib/vocabulary-study";

test("the ten English activities use valid templates and load catalog media", () => {
  for (const key of Object.keys(learningTasks) as LearningTask[]) {
    const { template, items } = learningTask(key);
    expect(contentSchema(template).safeParse(items).error?.issues, key).toBeUndefined();
    const correct = grade(template, items, items.map(item => item.answers));
    const wrong = grade(template, items, items.map(() => ["no answer"]));
    if (correct.score !== null) {
      expect(correct.score).toBe(correct.total);
      expect(wrong.score).toBe(0);
    }
    for (const path of Object.values(builtInMediaUrls(items))) expect(existsSync("public" + path.split("?")[0]), path).toBe(true);
    if (key === "dictation") for (const [index, item] of makePlayItems(template, items).entries()) {
      expect(JSON.stringify(item)).not.toContain(items[index].answers[0]);
    }
  }
  expect(levels.map(level => vocabularyCatalog.filter(word => word.level === level && word.image).length)).toEqual([11, 8, 4, 4]);
});

test("review intervals grow, a forgotten word returns sooner and invalid schedules are ignored", () => {
  const now = 1000;
  const day = 86_400_000;
  const newEntry = scheduleWord(undefined, true, now);
  expect(newEntry).toEqual({ step: 1, due: now + day, retry: false });
  const succeeding = scheduleWord(newEntry, true, now + day);
  expect(succeeding).toEqual({ step: 2, due: now + 4 * day, retry: false });
  const retry = scheduleWord(succeeding, false, succeeding.due);
  expect(retry).toEqual({ step: 0, due: succeeding.due + 600_000, retry: true });
  const words = [{ id: "catalog/kids/apple" }, { id: "catalog/kids/book" }];
  const records = { [words[1].id]: retry };
  expect(dueWords(words, records, retry.due - 1)).toEqual([words[0]]);
  expect(dueWords(words, records, retry.due)).toEqual([words[1], words[0]]);
  expect(studySchedules.safeParse({ [words[1].id]: { ...retry, step: -1 } }).success).toBe(false);
});
