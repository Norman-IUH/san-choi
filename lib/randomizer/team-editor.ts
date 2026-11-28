import { shuffle } from "./random";
import { splitBySize, splitByTeams } from "./teams";
import type { Participant, RandomSource } from "./types";

export const teamColors = ["#6244b1", "#186351", "#8c3b53", "#1e5790", "#78461f", "#5a4676"];
export const teamIcons = ["★", "◆", "●", "▲", "♥", "✿"];
export type ClassroomTeam = { name: string; color: string; icon: string; members: string[]; locked: boolean };

export function arrangeTeams(source: RandomSource, roster: Participant[], value: number, bySize: boolean,
  old: ClassroomTeam[] = [], protectedIds: ReadonlySet<string> = new Set()) {
  if (!roster.length || !Number.isInteger(value) || value < 1 || value > roster.length) {
    throw Error("Chọn từ 1 đến số người có thể chia nhóm.");
  }
  const count = bySize ? Math.ceil(roster.length / value) : value;
  const valid = new Set(roster.map(row => row.id));
  const hasLocks = old.some(team => team.locked || team.members.some(id => valid.has(id) && protectedIds.has(id)));
  if (hasLocks && old.length !== count) throw Error("Mở khóa các đội và thành viên trước khi đổi số đội.");
  const groups = Array.from({ length: count }, (_, index): ClassroomTeam => ({
    name: old[index]?.name ?? `Đội ${index + 1}`, color: old[index]?.color ?? teamColors[index % teamColors.length],
    icon: old[index]?.icon ?? teamIcons[index % teamIcons.length], locked: old[index]?.locked ?? false,
    members: (old[index]?.members ?? []).filter(id => valid.has(id) && (old[index].locked || protectedIds.has(id))),
  }));
  if (!hasLocks) {
    const split = bySize ? splitBySize(source, roster, value) : splitByTeams(source, roster, value);
    // Balance the final short team while still respecting the requested maximum.
    const balanced = bySize && split.length > 1 && split[0].length - split.at(-1)!.length > 1
      ? splitByTeams(source, roster, count) : split;
    return groups.map((team, index) => ({ ...team, members: balanced[index].map(row => row.id) }));
  }
  const reserved = new Set(groups.flatMap(team => team.members));
  const pending = shuffle(source, roster.filter(row => !reserved.has(row.id)));
  for (const row of pending) {
    const team = groups.filter(item => !item.locked).sort((a, b) => a.members.length - b.members.length)[0];
    if (!team) throw Error("Mở khóa ít nhất một đội để xếp thành viên mới.");
    team.members.push(row.id);
  }
  const lengths = groups.map(team => team.members.length);
  if (Math.max(...lengths) - Math.min(...lengths) > 1) throw Error("Các khóa hiện tại cản trở việc chia đều. Hãy mở bớt khóa.");
  return groups;
}

export function swapMembers(teams: ClassroomTeam[], from: string, to: string, protectedIds: ReadonlySet<string>) {
  if (!from || !to || from === to || protectedIds.has(from) || protectedIds.has(to)) return teams;
  const a = teams.findIndex(team => team.members.includes(from));
  const b = teams.findIndex(team => team.members.includes(to));
  if (a < 0 || b < 0 || a === b || teams[a].locked || teams[b].locked) return teams;
  return teams.map((team, index) => index === a || index === b ? { ...team, members: team.members.map(id =>
    id === from ? to : id === to ? from : id) } : team);
}
