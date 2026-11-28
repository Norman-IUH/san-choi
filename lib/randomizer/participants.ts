import { MAX_PARTICIPANTS, participantSchema, type Participant, type ParticipantInput } from "./types";

/**
 * Validate and normalize a raw participant list. Throws on empty, oversized, or
 * malformed input so callers never silently drop data that would skew results.
 */
export function parseParticipants(rows: readonly ParticipantInput[]): Participant[] {
  if (!Array.isArray(rows) || rows.length === 0) throw new Error("Cần ít nhất 1 học sinh.");
  if (rows.length > MAX_PARTICIPANTS) throw new Error(`Tối đa ${MAX_PARTICIPANTS} học sinh.`);
  const result: Participant[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const parsed = participantSchema.safeParse(row);
    if (!parsed.success) {
      const field = parsed.error.issues[0].path[0];
      if (field === "weight") throw new Error("Trọng số phải là số nguyên dương.");
      if (field === "name") throw new Error("Tên học sinh không được để trống.");
      if (field === "id") throw new Error("ID học sinh không được để trống.");
      throw new Error("Học sinh không hợp lệ.");
    }
    if (seen.has(parsed.data.id)) throw new Error(`Trùng ID học sinh: ${parsed.data.id}`);
    seen.add(parsed.data.id);
    result.push(parsed.data);
  }
  return result;
}

/** Minimal classroom roster row shape (student joined with membership status). */
export type ClassroomRosterRow = {
  id: string;
  name: string;
  removed_at?: string | null;
  archived_at?: string | null;
};

/**
 * Convert classroom roster rows into participants. Removed or archived students
 * become inactive participants; no student code or parent data is carried over.
 */
export function fromClassroomRoster(rows: readonly ClassroomRosterRow[]): Participant[] {
  return parseParticipants(rows.map(row => ({
    id: row.id,
    name: row.name,
    active: !row.removed_at && !row.archived_at,
  })));
}

/** Active participants only (inactive participants never take part in draws). */
export function activeParticipants(participants: readonly Participant[]): Participant[] {
  return participants.filter(participant => participant.active);
}

export function participantById(participants: readonly Participant[], id: string): Participant | undefined {
  return participants.find(participant => participant.id === id);
}
