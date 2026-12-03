import { z } from "zod";

const intervals = [1, 3, 7, 14] as const;
const schedule = z.object({ step: z.number().int().min(0).max(intervals.length),
  due: z.number().finite().nonnegative(), retry: z.boolean() });
export type StudySchedule = z.infer<typeof schedule>;
export const studySchedules = z.record(z.string().regex(/^catalog\/(?:kids|starters|movers|flyers)\/.{1,100}$/), schedule);

export function scheduleWord(previous: StudySchedule | undefined, recalled: boolean, now: number): StudySchedule {
  if (!recalled) return { step: 0, due: now + 10 * 60_000, retry: true };
  const step = Math.min(previous?.step ?? 0, intervals.length - 1);
  return { step: step + 1, due: now + intervals[step] * 86_400_000, retry: false };
}

export function dueWords<T extends { id: string }>(words: readonly T[], records: Record<string, StudySchedule>, now: number) {
  return words.filter(({ id }) => !records[id] || records[id].due <= now)
    .sort((a, b) => Number(records[b.id]?.retry ?? false) - Number(records[a.id]?.retry ?? false) ||
      (records[a.id]?.due ?? now) - (records[b.id]?.due ?? now));
}
