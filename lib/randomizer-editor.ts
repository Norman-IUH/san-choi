import { parseParticipants, participantNameSchema, type Participant } from "./randomizer";

export function appendParticipantNames(rows: readonly Participant[], text: string, makeId: () => string) {
  const names = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!names.length) throw Error("Nhập ít nhất một tên.");
  for (const [index, name] of names.entries()) {
    if (!participantNameSchema.safeParse(name).success) {
      throw Error(`Tên thứ ${index + 1} vượt quá 120 ký tự.`);
    }
  }
  return parseParticipants([...rows, ...names.map(name => ({ id: makeId(), name }))]);
}
