import { available, pick, type RandomizerSession, type RandomSource } from "./randomizer";

export function prepareCall(source: RandomSource, session: RandomizerSession, count: number, replacement: boolean) {
  if (!Number.isInteger(count) || count < 1 || count > (replacement ? 200 : available(session).length)) {
    throw Error("Số người cần gọi vượt giới hạn của lượt.");
  }
  return pick(source, session, { count, replacement });
}

export function callCounts(session: RandomizerSession) {
  const counts = new Map<string, number>();
  for (const event of session.history) {
    if (event.type === "pick") for (const id of event.ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}
