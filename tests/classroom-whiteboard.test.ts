import { expect, it } from "vitest";
import { boardEdit, pointWithin, type BoardHistory, type BoardMark } from "@/lib/classroom-whiteboard";

it("clamps pointer coordinates and supports reversible clear and branching edits", () => {
  expect(pointWithin(-1, Infinity)).toEqual({ x: 0, y: 0 });
  const blank: BoardHistory = { past: [], marks: [], future: [] };
  const mark: BoardMark = { tool: "line", color: "#000000", width: 5, text: "", points: [{ x: .1, y: .1 }, { x: .4, y: .8 }] };
  const added = boardEdit(blank, { type: "add", mark });
  const cleared = boardEdit(added, { type: "clear" });
  expect(cleared.marks).toEqual([]);
  const undone = boardEdit(cleared, { type: "undo" });
  expect(undone.marks).toEqual([mark]);
  expect(boardEdit(undone, { type: "redo" }).marks).toEqual([]);
  expect(boardEdit(undone, { type: "add", mark }).future).toEqual([]);
});
