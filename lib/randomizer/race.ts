import { parseParticipants } from "./participants";
import { randomPermutation } from "./random";
import { splitByTeams } from "./teams";
import type { Participant, RandomSource } from "./types";

export const RACE_COUNTDOWN = 3000;
export const MIN_RACE_SECONDS = 5;
export const MAX_RACE_SECONDS = 120;

export type RaceRacer = { participant: Participant; finishAt: number; lane: number };
export type RacePlan = { duration: number; racers: readonly RaceRacer[] };
export type RaceState = {
  plan: RacePlan;
  phase: "countdown" | "running" | "paused" | "finished" | "canceled";
  startedAt: number | null;
  elapsed: number;
};

export function planRace(source: RandomSource, participants: readonly Participant[], seconds: number): RacePlan {
  if (!Number.isInteger(seconds) || seconds < MIN_RACE_SECONDS || seconds > MAX_RACE_SECONDS) {
    throw Error("Thời lượng đua phải từ 5 đến 120 giây.");
  }
  const roster = parseParticipants(participants).filter(row => row.active);
  if (!roster.length) throw Error("Cần ít nhất một người tham gia.");
  const lanes = new Map(roster.map((row, lane) => [row.id, lane]));
  const duration = seconds * 1000;
  const order = randomPermutation(source, roster);
  return {
    duration,
    racers: order.map((participant, index) => ({
      participant, lane: lanes.get(participant.id)!,
      finishAt: duration * (0.79 + 0.21 * (index + 1) / order.length),
    })),
  };
}

export function raceRepresentatives(source: RandomSource, roster: readonly Participant[], count: number): Participant[] {
  const active = roster.filter(row => row.active);
  if (!Number.isInteger(count) || count < 2 || count > active.length) throw Error("Số đội phải từ 2 đến số người sẵn sàng.");
  return splitByTeams(source, active, count).map((team, index) => ({
    ...team[0], name: `Đội ${index + 1} · ${team[0].name.slice(0, 100).replace(/[\uD800-\uDBFF]$/u, "")}`,
  }));
}

export function startRace(plan: RacePlan, now: number): RaceState {
  return { plan, phase: "countdown", startedAt: now, elapsed: 0 };
}

export function updateRace(state: RaceState, now: number): RaceState {
  if (state.startedAt === null) return state;
  const end = RACE_COUNTDOWN + state.plan.duration;
  const elapsed = Math.max(state.elapsed, Math.min(now - state.startedAt, end));
  if (elapsed >= end) return { ...state, startedAt: null, phase: "finished", elapsed };
  return { ...state, phase: elapsed < RACE_COUNTDOWN ? "countdown" : "running", elapsed };
}

export function pauseRace(state: RaceState, now: number): RaceState {
  const current = updateRace(state, now);
  return current.startedAt === null ? current : { ...current, phase: "paused", startedAt: null };
}

export function resumeRace(state: RaceState, now: number): RaceState {
  return state.phase === "paused" ? updateRace({ ...state, startedAt: now - state.elapsed }, now) : state;
}

export function cancelRace(state: RaceState, now: number): RaceState {
  const current = updateRace(state, now);
  return current.phase === "finished" ? current : { ...current, startedAt: null, phase: "canceled" };
}

type RacePosition = RaceRacer & { progress: number };

export function raceLanes(state: RaceState) {
  const elapsed = Math.max(0, state.elapsed - RACE_COUNTDOWN);
  const lanes: RacePosition[] = [];
  for (const racer of state.plan.racers) {
    const time = Math.min(1, elapsed / racer.finishAt);
    const surge = Math.sin(time * Math.PI * (2 + racer.lane % 4) + racer.lane) * time * (1 - time) * 0.32;
    lanes[racer.lane] = { ...racer, progress: time + surge };
  }
  return lanes;
}

export function raceStandings(lanes: readonly RacePosition[]) {
  return [...lanes].sort((a, b) => b.progress - a.progress || (a.progress === 1 ? a.finishAt - b.finishAt : a.lane - b.lane));
}
