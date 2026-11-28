import { expect, test } from "vitest";
import { appendParticipantNames } from "../lib/randomizer-editor";

test("manual names keep duplicate display names and allocate stable IDs", () => {
  let id = 0;
  const first = appendParticipantNames([], " Minh \r\n\r\nMinh", () => String(++id));
  const all = appendParticipantNames(first, "An", () => String(++id));
  expect(all.map(row => [row.id, row.name, row.active])).toEqual([["1", "Minh", true], ["2", "Minh", true], ["3", "An", true]]);
  expect(first).toHaveLength(2);
});

test("manual import rejects blank, long and over-cap rosters", () => {
  let id = 0;
  const add = (body: string) => appendParticipantNames([], body, () => String(++id));
  expect(() => add(" \n ")).toThrow("ít nhất");
  expect(() => add("a".repeat(121))).toThrow("120 ký tự");
  expect(add("Minh\n".repeat(200))).toHaveLength(200);
  expect(() => add("Minh\n".repeat(201))).toThrow("Tối đa 200");
});
