import { available, MAX_TOTAL_WEIGHT, participantWeightSchema, pick, type Participant, type PickOptions,
  type RandomizerSession, type RandomSource } from "./randomizer";

export const normalizeAngle = (angle: number) => (angle % 360 + 360) % 360;

export function wheelSegments(candidates: readonly Participant[], weighted: boolean) {
  const weights = candidates.map(candidate => weighted ? participantWeightSchema.parse(candidate.weight ?? 1) : 1);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (total > MAX_TOTAL_WEIGHT) throw Error("Tổng trọng số vượt giới hạn.");
  let sum = 0;
  return candidates.map((participant, index) => {
    const start = sum / total * 360;
    sum += weights[index];
    const end = sum / total * 360;
    return { participant, start, end, midpoint: (start + end) / 2 };
  });
}

export function segmentAt(segments: ReturnType<typeof wheelSegments>, angle: number) {
  const normalized = angle >= 0 && angle < 360 ? angle : normalizeAngle(angle);
  return segments.find(segment => normalized >= segment.start && normalized < segment.end);
}

export function planWheelSpin(source: RandomSource, session: RandomizerSession, options: PickOptions, angle: number) {
  const segments = wheelSegments(available(session), Boolean(options.weighted));
  const result = pick(source, session, { ...options, count: 1 });
  const winner = result.picked[0];
  const segment = segments.find(row => row.participant.id === winner.id)!;
  const stop = angle + 5 * 360 + normalizeAngle(-segment.midpoint - angle);
  let settled = false;
  return {
    segments, winner, stop,
    settle(commit: boolean) {
      if (settled) return null;
      settled = true;
      return commit ? result.session : null;
    },
  };
}

export function rotationAt(start: number, end: number, elapsed: number, duration: number) {
  if (elapsed >= duration) return end;
  const t = Math.max(0, elapsed / duration);
  return start + (end - start) * (t * t * (10 + t * (-20 + t * (15 - 4 * t))));
}
