import { expect, it } from "vitest";
import { changeScore, rankTeams, undoScore, type Scoreboard } from "@/lib/classroom-scoreboard";

const initial: Scoreboard = {
  teams: ["a", "b"].map(id => ({ id, name: "Đom đóm", icon: "★", color: "#123456", score: 0 })),
  history: [],
};

it("changes only the exact team ID, keeps bounds and can undo", () => {
  expect(changeScore(initial, "b", -1)).toBe(initial);
  expect(changeScore(initial, "b", 1.5)).toBe(initial);
  const scored = changeScore(initial, "b", 4);
  expect(rankTeams(scored.teams).map(row => row.id)).toEqual(["b", "a"]);
  expect(changeScore(scored, "b", -5).teams[1].score).toBe(0);
  expect(undoScore(scored)).toEqual(initial);
  expect(scored.history).toEqual([{ id: "b", before: 0, after: 4 }]);
});
