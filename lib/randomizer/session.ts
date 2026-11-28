import { activeParticipants } from "./participants";
import { sample, uniformPick, weightedPick, weightedSample } from "./random";
import type { Participant, RandomSource } from "./types";

export type SessionEvent =
  | { type: "pick"; ids: readonly string[] }
  | { type: "exclude"; id: string }
  | { type: "restore"; id: string };

/** Immutable session state; `excluded` holds ids removed from future draws. */
export type RandomizerSession = {
  participants: readonly Participant[];
  history: readonly SessionEvent[];
  excluded: ReadonlySet<string>;
};

export type PickOptions = {
  count?: number;
  replacement?: boolean;
  weighted?: boolean;
};

export type PickResult = { picked: Participant[]; session: RandomizerSession };

export function createSession(participants: readonly Participant[]): RandomizerSession {
  return { participants, history: [], excluded: new Set<string>() };
}

/** Active, not-yet-excluded participants still eligible for a draw. */
export function available(session: RandomizerSession): Participant[] {
  return activeParticipants(session.participants).filter(participant => !session.excluded.has(participant.id));
}

export function remaining(session: RandomizerSession): number {
  return available(session).length;
}

export function isExhausted(session: RandomizerSession): boolean {
  return remaining(session) === 0;
}

/**
 * Pick one or more participants. With `replacement: false` (default) the picked
 * participants are excluded from subsequent draws; `weighted` uses each
 * participant's optional weight.
 */
export function pick(source: RandomSource, session: RandomizerSession, options: PickOptions = {}): PickResult {
  const count = options.count ?? 1;
  const replacement = options.replacement ?? false;
  const weighted = options.weighted ?? false;
  if (!Number.isSafeInteger(count) || count < 1) throw new Error("Số lượt chọn phải là số nguyên dương.");
  const candidates = available(session);
  if (candidates.length === 0) throw new Error("Không còn học sinh khả dụng để chọn.");
  if (!replacement && count > candidates.length) throw new Error("Không đủ học sinh để chọn không hoàn lại.");
  const picked = replacement
    ? Array.from({ length: count }, () => weighted ? weightedPick(source, candidates) : uniformPick(source, candidates))
    : weighted ? weightedSample(source, candidates, count) : sample(source, candidates, count);
  const ids = picked.map(participant => participant.id);
  const excluded = replacement ? session.excluded : new Set<string>([...session.excluded, ...ids]);
  return {
    picked,
    session: { ...session, history: [...session.history, { type: "pick", ids }], excluded },
  };
}

/** Exclude a participant from future draws. */
export function exclude(session: RandomizerSession, id: string): RandomizerSession {
  if (!session.participants.some(participant => participant.id === id)) throw new Error("Không tìm thấy học sinh.");
  if (session.excluded.has(id)) throw new Error("Học sinh đã bị loại khỏi danh sách.");
  return { ...session, history: [...session.history, { type: "exclude", id }], excluded: new Set<string>([...session.excluded, id]) };
}

/** Restore a previously excluded participant. */
export function restore(session: RandomizerSession, id: string): RandomizerSession {
  if (!session.excluded.has(id)) throw new Error("Học sinh không nằm trong danh sách bị loại.");
  return {
    ...session,
    history: [...session.history, { type: "restore", id }],
    excluded: new Set<string>([...session.excluded].filter(value => value !== id)),
  };
}

/** Undo the most recent pick (without replacement), exclude, or restore. */
export function undo(session: RandomizerSession): RandomizerSession {
  if (session.history.length === 0) throw new Error("Không có thao tác để hoàn tác.");
  const last = session.history[session.history.length - 1];
  const excluded = new Set<string>(session.excluded);
  if (last.type === "exclude") excluded.delete(last.id);
  else if (last.type === "pick") last.ids.forEach(id => excluded.delete(id));
  else if (last.type === "restore") excluded.add(last.id);
  return { ...session, history: session.history.slice(0, -1), excluded };
}

/** Reset the session: clears history and every exclusion, keeping the roster. */
export function reset(session: RandomizerSession): RandomizerSession {
  return { participants: session.participants, history: [], excluded: new Set<string>() };
}
