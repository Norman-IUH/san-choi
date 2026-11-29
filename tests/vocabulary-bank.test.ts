import { expect, test } from "vitest";
import { csv } from "../lib/csv";
import { importBankRows, lessonSchema, vocabularyGame } from "../lib/vocabulary-bank";
import { starterLessons, vocabularyCatalog } from "../lib/vocabulary-catalog";
import { grade, levels } from "../lib/game";
import { readVocabularyRows } from "../lib/vocabulary-import";
import { vocabularyWorkbook } from "../lib/vocabulary-workbook";

test("catalog contains unique IDs and bilingual examples across the four levels", () => {
  expect(new Set(vocabularyCatalog.map(word => word.id)).size).toBe(444);
  for (const level of levels) {
    const words = vocabularyCatalog.filter(word => word.level === level);
    expect(words).toHaveLength(111);
    expect(words.every(word => word.word && word.meaning && word.part && word.topic && word.ipa && word.ipa_us && word.example && word.example_vi)).toBe(true);
  }
  expect(vocabularyCatalog.filter(word => word.ipa && word.example && word.uk && word.us)).toHaveLength(444);
});

test("four starter lessons reuse the same words for flashcards, word exercises and graded answers", () => {
  for (const starter of starterLessons) {
    const words = starter.keys.map(key => vocabularyCatalog.find(word => word.id === key)!);
    expect(lessonSchema.safeParse({ ...starter, entry_keys: starter.keys, skill: "Vocabulary", difficulty: "gentle" }).success).toBe(true);
    expect(vocabularyGame("flash-cards", words, "Vocabulary", "gentle")?.[0].english?.uk).toBe(words[0].uk);
    const quiz = vocabularyGame("quiz", words, "Vocabulary", "gentle")!;
    expect(quiz).toHaveLength(5);
    expect(grade("quiz", quiz, [quiz[0].answers, [quiz[1].options[1]], [], [], []])).toMatchObject({ score: 1, total: 5 });
    expect(vocabularyGame("maze-chase", words, "Vocabulary", "gentle")?.[0].arcade?.timed).toBe(false);
    expect(vocabularyGame("labelled-diagram", words, "Vocabulary", "gentle")).toBeNull();
  }
});

test("CSV exports keep Vietnamese text and bank imports catch duplicate rows", async () => {
  const file = new File([csv([["word", "meaning", "part", "ipa"], ["tree", "cây", "noun", "/triː/"]])], "vocabulary.csv");
  const defaults = { level: levels[0], topic: "Nature" };
  const rows = await readVocabularyRows(file);
  expect(importBankRows(rows, defaults)).toMatchObject([{ word: "tree", meaning: "cây", part: "noun", ipa: "/triː/", ...defaults }]);
  expect(() => importBankRows([rows[0], rows[1], [" TREE ", "cây", "", ""]], defaults)).toThrow(/Dòng 3 trùng/);
});

test("XLSX stores text literally and round-trips both IPA and translated examples", async () => {
  const word = vocabularyCatalog.find(entry => entry.id === "catalog/kids/book")!;
  const literal = { ...word, related: "=SUM(2,3)" };
  const bytes = await vocabularyWorkbook([literal]).toBuffer();
  const rows = await readVocabularyRows(new File([new Uint8Array(bytes)], "vocabulary.xlsx"));
  const [roundTrip] = importBankRows(rows, { level: word.level, topic: word.topic });
  expect(roundTrip).toMatchObject({ word: "book", ipa: word.ipa, ipa_us: word.ipa_us,
    example: word.example, example_vi: word.example_vi, related: "=SUM(2,3)" });
  expect(csv([["related"], [literal.related]])).toContain("'=SUM(2,3)");
});
