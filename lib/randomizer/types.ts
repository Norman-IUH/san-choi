import { z } from "zod";

export const MAX_PARTICIPANTS = 200;
// Positive integer weight bounds. Individual weights are capped at 2^31-1 so the
// cumulative sum stays exact in IEEE-754 double precision; the total is capped at
// 2^32-1 to keep weighted selection inside the rejection-sampling range.
export const MAX_WEIGHT = 2_147_483_647; // 2^31 - 1
export const MAX_TOTAL_WEIGHT = 4_294_967_295; // 2^32 - 1

export const participantIdSchema = z.string().trim().min(1).max(120);
export const participantNameSchema = z.string().trim().min(1).max(120);
export const participantWeightSchema = z.number().int().min(1).max(MAX_WEIGHT);

export const participantSchema = z.object({
  id: participantIdSchema,
  name: participantNameSchema,
  active: z.boolean().default(true),
  weight: participantWeightSchema.optional(),
});

/** A validated, normalized participant. `id` is the stable unique key, never the name. */
export type Participant = z.infer<typeof participantSchema>;
/** Raw participant shape accepted before validation (active and weight are optional). */
export type ParticipantInput = z.input<typeof participantSchema>;

/** A source of uniform randomness in [0, 1). Injectable for deterministic tests. */
export type RandomSource = () => number;
