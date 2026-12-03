import { z } from "zod";

export const pollDraft = z.object({
  question: z.string().trim().min(1).max(160),
  kind: z.enum(["single", "multiple", "yes_no"]),
  options: z.array(z.string().trim().min(1).max(120)).min(2).max(8).refine(rows => new Set(rows.map(row => row.toLocaleLowerCase("vi"))).size === rows.length),
  classroom: z.uuid().nullable(),
});
export const pollChoices = z.array(z.number().int().min(0).max(7)).min(1).max(8).refine(rows => new Set(rows).size === rows.length);
export const pollPhases = z.enum(["closed", "open", "published"]);
export type PollState = {
  question: string;
  kind: z.infer<typeof pollDraft>["kind"];
  options: string[];
  phase: z.infer<typeof pollPhases> | "expired";
  topic: string;
  voted: boolean;
  results: { ballots: number; counts: number[] } | null;
};

export function countPollVotes(size: number, rows: number[][]) {
  const counts = Array<number>(size).fill(0);
  for (const row of rows) for (const choice of row) counts[choice]++;
  return { ballots: rows.length, counts };
}
