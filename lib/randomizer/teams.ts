import { activeParticipants } from "./participants";
import { shuffle } from "./random";
import { MAX_PARTICIPANTS, type Participant, type RandomSource } from "./types";

export type TeamSplit = Participant[][];

/**
 * Split active participants into exactly `teamCount` teams by shuffling then
 * round-robin assignment. Team sizes differ by at most one; if there are more
 * teams than participants, trailing teams stay empty.
 */
export function splitByTeams(source: RandomSource, participants: readonly Participant[], teamCount: number): TeamSplit {
  if (!Number.isSafeInteger(teamCount) || teamCount < 1 || teamCount > MAX_PARTICIPANTS) {
    throw new Error(`Số đội phải là số nguyên từ 1 đến ${MAX_PARTICIPANTS}.`);
  }
  const active = shuffle(source, activeParticipants(participants));
  const teams: TeamSplit = Array.from({ length: teamCount }, () => []);
  active.forEach((participant, index) => teams[index % teamCount].push(participant));
  return teams;
}

/**
 * Split active participants into teams of at most `size` members. Produces
 * `ceil(count / size)` teams; the final team may be smaller. A size larger than
 * the participant count yields a single team.
 */
export function splitBySize(source: RandomSource, participants: readonly Participant[], size: number): TeamSplit {
  if (!Number.isSafeInteger(size) || size < 1 || size > MAX_PARTICIPANTS) {
    throw new Error(`Số thành viên mỗi đội phải là số nguyên từ 1 đến ${MAX_PARTICIPANTS}.`);
  }
  const active = shuffle(source, activeParticipants(participants));
  const teams: TeamSplit = [];
  for (let index = 0; index < active.length; index += size) {
    teams.push(active.slice(index, index + size));
  }
  return teams;
}
