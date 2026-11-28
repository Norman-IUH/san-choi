import { expect, it } from "vitest";
import { createSession, exclude, restore, undo } from "@/lib/randomizer";
import { callCounts, prepareCall } from "@/lib/randomizer-picker";

const people = Array.from({ length: 200 }, (_, index) => ({ id: String(index), name: "Minh", active: index !== 0 }));
const source = () => 0;

it("chooses distinct present IDs, including duplicate names, and undo restores the pool", () => {
  const session = exclude(createSession(people), "2");
  const draw = prepareCall(source, session, 198, false);
  expect(new Set(draw.picked.map(row => row.id)).size).toBe(198);
  expect(draw.picked.some(row => row.id === "0" || row.id === "2")).toBe(false);
  expect(callCounts(draw.session).size).toBe(198);
  expect(undo(draw.session).excluded).toEqual(session.excluded);
  expect(prepareCall(source, restore(draw.session, "2"), 1, false).picked[0].id).toBe("2");
});

it("counts repeated calls and rejects empty or out-of-bounds draws", () => {
  const session = createSession([people[1]]);
  const draw = prepareCall(source, session, 200, true);
  expect(callCounts(draw.session).get("1")).toBe(200);
  expect(draw.session.excluded.size).toBe(0);
  expect(() => prepareCall(source, session, 2, false)).toThrow();
  expect(() => prepareCall(source, session, 1.5, true)).toThrow();
  expect(() => prepareCall(source, session, 201, true)).toThrow();
  expect(() => prepareCall(source, createSession([]), 1, false)).toThrow();
});
