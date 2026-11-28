import { describe, expect, test } from "vitest";
import {
  MAX_PARTICIPANTS,
  MAX_WEIGHT,
  UINT32_SCALE,
  activeParticipants,
  available,
  createSession,
  defaultRandomSource,
  exclude,
  fromClassroomRoster,
  isExhausted,
  parseParticipants,
  pick,
  randomInt,
  randomPermutation,
  remaining,
  reset,
  restore,
  sample,
  shuffle,
  splitBySize,
  splitByTeams,
  undo,
  uniformPick,
  weightedPick,
  weightedSample,
} from "../lib/randomizer";
import type { RandomSource } from "../lib/randomizer";

const sourceAt = (value: number): RandomSource => () => value;
const roster = (rows: Array<{ id: string; name: string; active?: boolean; weight?: number }>) =>
  parseParticipants(rows);
const ids = (rows: readonly { id: string }[]) => rows.map(row => row.id);

describe("participant model", () => {
  test("rejects an empty list", () => {
    expect(() => parseParticipants([])).toThrow(/ít nhất 1/);
  });

  test("normalizes a single participant with active defaulting to true", () => {
    expect(parseParticipants([{ id: "a", name: "An" }])).toEqual([{ id: "a", name: "An", active: true }]);
  });

  test("allows duplicate display names with distinct ids", () => {
    expect(parseParticipants([{ id: "a", name: "Minh" }, { id: "b", name: "Minh" }])).toHaveLength(2);
  });

  test("rejects duplicate ids", () => {
    expect(() => parseParticipants([{ id: "a", name: "An" }, { id: "a", name: "Bình" }])).toThrow(/Trùng ID/);
  });

  test("excludes inactive participants from the active pool", () => {
    const rows = parseParticipants([{ id: "a", name: "An" }, { id: "b", name: "Bình", active: false }]);
    expect(ids(activeParticipants(rows))).toEqual(["a"]);
  });

  test("rejects invalid weights", () => {
    for (const weight of [0, -1, 1.5, NaN, MAX_WEIGHT + 1]) {
      expect(() => parseParticipants([{ id: "a", name: "An", weight }])).toThrow(/Trọng số/);
    }
  });

  test("rejects more than the participant maximum", () => {
    const rows = Array.from({ length: MAX_PARTICIPANTS + 1 }, (_, index) => ({ id: `p${index}`, name: `N${index}` }));
    expect(() => parseParticipants(rows)).toThrow(/Tối đa 200/);
  });

  test("accepts exactly 200 participants", () => {
    const rows = Array.from({ length: MAX_PARTICIPANTS }, (_, index) => ({ id: `p${index}`, name: `N${index}` }));
    expect(parseParticipants(rows)).toHaveLength(MAX_PARTICIPANTS);
  });

  test("converts a classroom roster and marks removed/archived students inactive", () => {
    const rows = fromClassroomRoster([
      { id: "a", name: "An" },
      { id: "b", name: "Bình", archived_at: "2026-11-01" },
      { id: "c", name: "Chi", removed_at: "2026-11-01" },
    ]);
    expect(rows.map(row => [row.id, row.active])).toEqual([["a", true], ["b", false], ["c", false]]);
  });
});

describe("random integer generation", () => {
  test("returns the only value when bounds are equal", () => {
    expect(randomInt(sourceAt(0), 5, 5)).toBe(5);
    expect(randomInt(sourceAt(0), 0, 0)).toBe(0);
  });

  test("rejects reversed bounds", () => {
    expect(() => randomInt(sourceAt(0), 5, 4)).toThrow(/min ≤ max/);
  });

  test("stays within bounds for many samples", () => {
    for (let index = 0; index < 1000; index++) {
      const value = randomInt(defaultRandomSource, 10, 20);
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(10);
      expect(value).toBeLessThanOrEqual(20);
    }
  });

  test("rejection sampling resamples values in the tail", () => {
    let calls = 0;
    const source: RandomSource = () => {
      calls++;
      return calls === 1 ? 0.9999999999 : 0.5;
    };
    expect(randomInt(source, 0, 2)).toBe(2);
    expect(calls).toBe(2);
  });
});

describe("selection algorithms", () => {
  test("uniformPick selects deterministically and rejects empty lists", () => {
    expect(uniformPick(sourceAt(0), [10, 20, 30])).toBe(10);
    expect(() => uniformPick(sourceAt(0), [])).toThrow(/Không còn phần tử/);
  });

  test("weightedPick respects weights deterministically", () => {
    const items = [{ id: "a", weight: 1 }, { id: "b", weight: 3 }];
    expect(weightedPick(sourceAt(0), items).id).toBe("a");
    expect(weightedPick(() => 1 / UINT32_SCALE, items).id).toBe("b");
  });

  test("weightedPick defaults missing weights to one", () => {
    const items = [{ id: "a" }, { id: "b", weight: 3 }];
    expect(weightedPick(sourceAt(0), items).id).toBe("a");
    expect(weightedPick(() => 1 / UINT32_SCALE, items).id).toBe("b");
  });

  test("weightedPick rejects invalid weights and oversized totals", () => {
    expect(() => weightedPick(sourceAt(0), [{ id: "a", weight: 0 }])).toThrow(/Trọng số/);
    expect(() => weightedPick(sourceAt(0), [{ id: "a", weight: 1.5 }])).toThrow(/Trọng số/);
    const huge = [{ id: "a", weight: MAX_WEIGHT }, { id: "b", weight: MAX_WEIGHT }, { id: "c", weight: MAX_WEIGHT }];
    expect(() => weightedPick(sourceAt(0), huge)).toThrow(/Tổng trọng số/);
  });

  test("Fisher-Yates shuffle is a deterministic permutation and never mutates input", () => {
    const input = [1, 2, 3, 4, 5];
    const snapshot = [...input];
    const first = shuffle(sourceAt(0.5), input);
    const second = shuffle(sourceAt(0.5), input);
    expect(input).toEqual(snapshot);
    expect(first).toEqual(second);
    expect([...first].sort((a, b) => a - b)).toEqual(snapshot);
  });

  test("sample returns distinct items without replacement", () => {
    const result = sample(sourceAt(0.5), [1, 2, 3, 4, 5], 3);
    expect(result).toHaveLength(3);
    expect(new Set(result).size).toBe(3);
  });

  test("sample validates counts", () => {
    expect(sample(sourceAt(0), [1, 2], 0)).toEqual([]);
    expect(() => sample(sourceAt(0), [1, 2], 3)).toThrow(/Không đủ/);
    expect(() => sample(sourceAt(0), [1, 2], -1)).toThrow(/số nguyên không âm/);
  });

  test("weightedSample returns distinct items", () => {
    const result = weightedSample(sourceAt(0), [{ id: "a", weight: 1 }, { id: "b", weight: 1 }, { id: "c", weight: 1 }], 2);
    expect(result).toHaveLength(2);
    expect(new Set(ids(result)).size).toBe(2);
  });

  test("randomPermutation ranks a full race without dropping anyone", () => {
    const result = randomPermutation(sourceAt(0.5), [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }]);
    expect(result).toHaveLength(4);
    expect(new Set(ids(result))).toEqual(new Set(["a", "b", "c", "d"]));
  });
});

describe("team grouping", () => {
  test("splitByTeams balances member counts within one and keeps everyone", () => {
    const teams = splitByTeams(sourceAt(0.5), roster(Array.from({ length: 10 }, (_, index) => ({ id: `p${index}`, name: `N${index}` }))), 3);
    expect(teams).toHaveLength(3);
    const sizes = teams.map(team => team.length).sort((a, b) => a - b);
    expect(sizes[2] - sizes[0]).toBeLessThanOrEqual(1);
    expect(teams.flat()).toHaveLength(10);
    expect(new Set(ids(teams.flat())).size).toBe(10);
  });

  test("splitByTeams handles more teams than participants", () => {
    const teams = splitByTeams(sourceAt(0.5), roster([{ id: "a", name: "An" }, { id: "b", name: "Bình" }]), 5);
    expect(teams).toHaveLength(5);
    expect(teams.filter(team => team.length === 1)).toHaveLength(2);
    expect(teams.filter(team => team.length === 0)).toHaveLength(3);
  });

  test("team grouping skips inactive participants and keeps duplicate names", () => {
    const teams = splitByTeams(sourceAt(0.5), roster([
      { id: "a", name: "Minh" }, { id: "b", name: "Minh" }, { id: "c", name: "Chi", active: false },
    ]), 2);
    expect(ids(teams.flat()).sort()).toEqual(["a", "b"]);
  });

  test("splitBySize chunks into teams of the desired size", () => {
    const teams = splitBySize(sourceAt(0.5), roster(Array.from({ length: 7 }, (_, index) => ({ id: `p${index}`, name: `N${index}` }))), 3);
    expect(teams.map(team => team.length)).toEqual([3, 3, 1]);
    expect(teams.flat()).toHaveLength(7);
  });

  test("splitBySize with a size above the roster yields a single team", () => {
    const teams = splitBySize(sourceAt(0.5), roster([{ id: "a", name: "An" }, { id: "b", name: "Bình" }]), 10);
    expect(teams).toHaveLength(1);
    expect(teams[0]).toHaveLength(2);
  });

  test("rejects invalid team counts and sizes", () => {
    const participants = roster([{ id: "a", name: "An" }]);
    expect(() => splitByTeams(sourceAt(0), participants, 0)).toThrow(/Số đội/);
    expect(() => splitByTeams(sourceAt(0), participants, MAX_PARTICIPANTS + 1)).toThrow(/Số đội/);
    expect(() => splitBySize(sourceAt(0), participants, 0)).toThrow(/Số thành viên/);
    expect(() => splitBySize(sourceAt(0), participants, MAX_PARTICIPANTS + 1)).toThrow(/Số thành viên/);
  });

  test("supports the 200-participant maximum across seven teams", () => {
    const participants = roster(Array.from({ length: MAX_PARTICIPANTS }, (_, index) => ({ id: `p${index}`, name: `N${index}` })));
    const teams = splitByTeams(sourceAt(0.5), participants, 7);
    expect(teams).toHaveLength(7);
    expect(teams.flat()).toHaveLength(MAX_PARTICIPANTS);
    const sizes = teams.map(team => team.length).sort((a, b) => a - b);
    expect(sizes[6] - sizes[0]).toBeLessThanOrEqual(1);
  });
});

describe("session state", () => {
  const three = () => roster([{ id: "a", name: "An" }, { id: "b", name: "Bình" }, { id: "c", name: "Chi" }]);

  test("picking without replacement excludes and records history until exhausted", () => {
    const first = pick(sourceAt(0), createSession(three()), { count: 2 });
    expect(ids(first.picked)).toEqual(["a", "b"]);
    expect(remaining(first.session)).toBe(1);
    expect(first.session.history).toEqual([{ type: "pick", ids: ["a", "b"] }]);
    const second = pick(sourceAt(0), first.session);
    expect(remaining(second.session)).toBe(0);
    expect(isExhausted(second.session)).toBe(true);
  });

  test("picking with replacement does not exclude", () => {
    const session = createSession(roster([{ id: "a", name: "An" }, { id: "b", name: "Bình" }]));
    const result = pick(sourceAt(0), session, { count: 3, replacement: true });
    expect(result.picked).toHaveLength(3);
    expect(remaining(result.session)).toBe(2);
  });

  test("weighted picks follow participant weights", () => {
    const session = createSession(roster([{ id: "a", name: "An", weight: 1 }, { id: "b", name: "Bình", weight: 9 }]));
    expect(pick(() => 1 / UINT32_SCALE, session, { weighted: true }).picked[0].id).toBe("b");
  });

  test("throws when picking from an exhausted session", () => {
    const after = pick(sourceAt(0), createSession(roster([{ id: "a", name: "An" }])));
    expect(isExhausted(after.session)).toBe(true);
    expect(() => pick(sourceAt(0), after.session)).toThrow(/Không còn học sinh/);
  });

  test("exclude and restore update availability", () => {
    let session = createSession(roster([{ id: "a", name: "An" }, { id: "b", name: "Bình" }]));
    session = exclude(session, "a");
    expect(remaining(session)).toBe(1);
    expect(() => exclude(session, "a")).toThrow(/đã bị loại/);
    session = restore(session, "a");
    expect(remaining(session)).toBe(2);
  });

  test("undo reverses an exclusion", () => {
    let session = exclude(createSession(roster([{ id: "a", name: "An" }, { id: "b", name: "Bình" }])), "a");
    expect(remaining(session)).toBe(1);
    session = undo(session);
    expect(remaining(session)).toBe(2);
    expect(() => undo(session)).toThrow(/Không có thao tác/);
  });

  test("undo reverses a without-replacement pick and a restore", () => {
    const picked = pick(sourceAt(0), createSession(three()));
    expect(remaining(picked.session)).toBe(2);
    expect(remaining(undo(picked.session))).toBe(3);

    let session = exclude(createSession(three()), "a");
    session = restore(session, "a");
    expect(remaining(session)).toBe(3);
    expect(remaining(undo(session))).toBe(2);
  });

  test("reset clears history and exclusions", () => {
    const session = pick(sourceAt(0), createSession(three())).session;
    expect(remaining(session)).toBe(2);
    const cleared = reset(session);
    expect(remaining(cleared)).toBe(3);
    expect(cleared.history).toHaveLength(0);
    expect(cleared.excluded.size).toBe(0);
  });

  test("available returns active, non-excluded participants", () => {
    const session = exclude(createSession(three()), "b");
    expect(ids(available(session))).toEqual(["a", "c"]);
  });

  test("the same injected source produces identical picks", () => {
    const run = () => ids(pick(sourceAt(0.5), createSession(three()), { count: 2 }).picked);
    expect(run()).toEqual(run());
  });

  test("handles 200 participants in one without-replacement sweep", () => {
    const participants = roster(Array.from({ length: MAX_PARTICIPANTS }, (_, index) => ({ id: `p${index}`, name: `N${index}` })));
    const session = createSession(participants);
    expect(remaining(session)).toBe(MAX_PARTICIPANTS);
    const result = pick(sourceAt(0), session, { count: MAX_PARTICIPANTS });
    expect(new Set(ids(result.picked)).size).toBe(MAX_PARTICIPANTS);
    expect(isExhausted(result.session)).toBe(true);
  });
});

describe("default random source", () => {
  test("returns values in [0, 1)", () => {
    for (let index = 0; index < 100; index++) {
      const value = defaultRandomSource();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
