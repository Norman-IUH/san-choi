import { expect, it } from "vitest";
import { arrangeTeams, swapMembers } from "@/lib/randomizer/team-editor";

const roster = Array.from({ length: 200 }, (_, index) => ({ id: String(index), name: "Minh", active: true }));
const source = () => 0;

it("balances requested team count or capacity and retains each duplicate name's own ID", () => {
  for (const bySize of [false, true]) {
    const groups = arrangeTeams(source, roster, 7, bySize);
    const ids = groups.flatMap(team => team.members);
    expect(new Set(ids).size).toBe(200);
    expect(ids).toHaveLength(200);
    const lengths = groups.map(team => team.members.length);
    expect(Math.max(...lengths) - Math.min(...lengths)).toBeLessThanOrEqual(1);
    if (bySize) expect(Math.max(...lengths)).toBeLessThanOrEqual(7);
  }
});

it("preserves locks, custom fields and team size on shuffle and swap", () => {
  const people = roster.slice(0, 8);
  const groups = arrangeTeams(source, people, 2, false);
  const from = groups[0].members[0];
  const to = groups[1].members[0];
  expect(swapMembers(groups, from, to, new Set([from]))).toBe(groups);
  expect(swapMembers(groups, from, to, new Set())[0].members).toContain(to);
  groups[0] = { ...groups[0], name: "Đom đóm", locked: true };
  const rearranged = arrangeTeams(source, people, 2, false, groups);
  expect(rearranged[0]).toEqual(groups[0]);
  expect(() => arrangeTeams(source, people, 3, false, groups)).toThrow("Mở khóa");
  expect(() => arrangeTeams(source, [], 2, false)).toThrow();
});
