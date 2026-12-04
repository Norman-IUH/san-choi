import { expect, test } from "vitest";
import { checkSheet, extractTextSheet, importedActivity, mapImportRows, suggestColumns } from "../lib/document-import";

test("extracts a passage and labeled questions without mistaking an option letter for the answer text", () => {
  const sheet = extractTextSheet("Passage: Mina took a book to class.\n\nQuestion: What did Mina take?\nA. A bag\nB. A book\nAnswer: B", "Lesson");
  const preview = mapImportRows(sheet, suggestColumns(sheet.rows[0]), true);
  const activity = importedActivity("reading", preview.rows, preview.passage);
  expect(activity.template).toBe("quiz");
  expect(activity.items[0]).toMatchObject({ answers: ["A book"], options: ["A bag", "A book"],
    practice: { mode: "reading-choice", stimulus: "Mina took a book to class." } });
});

test("accepts mapped Vietnamese vocabulary and rejects missing answers, duplicate choices and oversized tables", () => {
  const sheet = extractTextSheet("nghĩa | từ | ví dụ\nmèo | cat | I see a cat.", "Vocabulary");
  const preview = mapImportRows(sheet, suggestColumns(sheet.rows[0]), true);
  expect(importedActivity("flash-cards", preview.rows, "").items[0]).toMatchObject({ prompt: "cat", answers: ["mèo"], english: { example: "I see a cat." } });
  expect(() => importedActivity("quiz", [{ ...preview.rows[0], answer: "", options: "cat|dog" }], "")).toThrow("thiếu");
  expect(() => importedActivity("quiz", [{ ...preview.rows[0], answer: "cat", options: "cat|CAT" }], "")).toThrow("Dòng 1");
  expect(() => checkSheet({ header: false, name: "Lots of rows", rows: Array.from({ length: 61 }, () => ["a", "b"]) })).toThrow("60");
});
