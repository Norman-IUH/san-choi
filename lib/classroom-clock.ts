export type ClassroomClock = { held: number; startedAt: number | null };

export function clockValue(clock: ClassroomClock, now: number, direction: -1 | 1) {
  return Math.max(0, clock.held + direction * (clock.startedAt === null ? 0 : Math.max(0, now - clock.startedAt)));
}

export function adjustClock(clock: ClassroomClock, now: number, direction: -1 | 1, amount: number): ClassroomClock {
  const held = Math.max(0, Math.min(24 * 60 * 60 * 1000, clockValue(clock, now, direction) + amount));
  return { held, startedAt: clock.startedAt === null ? null : now };
}

export function timeLabel(milliseconds: number, rounding: "up" | "down" = "up") {
  const seconds = (rounding === "up" ? Math.ceil : Math.floor)(milliseconds / 1000);
  const parts = [Math.floor(seconds / 60), seconds % 60];
  if (parts[0] >= 60) parts.splice(0, 1, Math.floor(parts[0] / 60), parts[0] % 60);
  return parts.map(value => String(value).padStart(2, "0")).join(":");
}
