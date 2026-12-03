import { expect, it, vi } from "vitest";
import { cancelRace, pauseRace, planRace, raceLanes, raceRepresentatives, raceStandings, resumeRace, startRace, updateRace } from "@/lib/randomizer/race";

const roster = Array.from({ length: 200 }, (_, index) => ({ id: String(index), name: "Minh", active: true }));

it("appoints one representative per team with original IDs and excludes absent students", () => {
  const participants = roster.slice(0, 4);
  participants[0] = { ...participants[0], active: false };
  const reps = raceRepresentatives(() => 0, participants, 3);
  expect(reps.map(row => row.name)).toEqual(["Đội 1 · Minh", "Đội 2 · Minh", "Đội 3 · Minh"]);
  expect(new Set(reps.map(row => row.id))).toEqual(new Set(["1", "2", "3"]));
  expect(() => raceRepresentatives(() => 0, participants, 4)).toThrow();
});

it("fixes all 200 finish positions with one permutation before any animation", () => {
  const source = vi.fn(() => 0);
  const plan = planRace(source, roster, 120);
  expect(new Set(plan.racers.map(racer => racer.participant.id)).size).toBe(200);
  expect(plan.racers[0].participant.id).toBe("1");
  const state = startRace(plan, 0);
  const animated = [2000, 3000, 4200, 100000, 123000].reduce(updateRace, state);
  expect(animated).toEqual(updateRace(state, 123000));
  expect(raceStandings(raceLanes(animated)).map(row => row.participant.id)).toEqual(plan.racers.map(row => row.participant.id));
  expect(source).toHaveBeenCalledTimes(199);
});

it("keeps all 20 lane IDs in roster order while standings change", () => {
  const participants = roster.slice(0, 20);
  const plan = planRace(() => 0, participants, 10);
  const state = startRace(plan, 0);
  for (const now of [0, 4200, 9000, 13_000]) {
    const lanes = raceLanes(updateRace(state, now));
    const ranked = raceStandings(lanes);
    expect(lanes.map(row => row.participant.id)).toEqual(participants.map(row => row.id));
    expect(ranked).toHaveLength(20);
    if (now === 13_000) expect(ranked.map(row => row.participant.id)).toEqual(plan.racers.map(row => row.participant.id));
  }
});

it("pauses and resumes both countdown and running without advancing while paused", () => {
  const plan = planRace(() => 0, roster.slice(0, 1), 5);
  const state = startRace(plan, 100);
  const countdown = pauseRace(state, 1100);
  expect(countdown.phase).toBe("paused");
  expect(updateRace(countdown, 30_000).elapsed).toBe(1000);
  const running = pauseRace(resumeRace(countdown, 40_000), 43_000);
  expect(running.elapsed).toBe(4000);
  expect(updateRace(resumeRace(running, 46_000), 50_000).phase).toBe("finished");
  expect(startRace(plan, 60_000).elapsed).toBe(0);
});

it("handles cancellation, empty and inactive rosters and invalid time", () => {
  const plan = planRace(() => 0, roster.slice(0, 2), 5);
  const canceled = cancelRace(startRace(plan, 0), 3100);
  expect(canceled.phase).toBe("canceled");
  expect(resumeRace(canceled, 10_000)).toBe(canceled);
  expect(updateRace(canceled, 10_000).phase).toBe("canceled");
  expect(() => planRace(() => 0, [], 5)).toThrow();
  expect(() => planRace(() => 0, [{ ...roster[0], active: false }], 5)).toThrow();
  expect(() => planRace(() => 0, roster, 4.5)).toThrow();
  expect(() => planRace(() => 0, roster, 121)).toThrow();
});
