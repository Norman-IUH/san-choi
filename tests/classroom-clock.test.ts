import { expect, it } from "vitest";
import { adjustClock, clockValue, timeLabel } from "@/lib/classroom-clock";

it("derives elapsed time without requiring intermediate ticks", () => {
  const clock = { held: 60_000, startedAt: 100 };
  expect(clockValue(clock, 60_300, -1)).toBe(0);
  expect(clockValue(clock, 50_100, -1)).toBe(10_000);
  expect(clockValue({ ...clock, startedAt: null }, 450_100, -1)).toBe(60_000);
  expect(clockValue(clock, 51_100, 1)).toBe(111_000);
});

it("applies additions and subtractions to the current value and formats time", () => {
  expect(adjustClock({ held: 120_000, startedAt: 0 }, 30_000, -1, 60_000)).toEqual({ held: 150_000, startedAt: 30_000 });
  expect(adjustClock({ held: 30_000, startedAt: null }, 90_000, -1, -60_000)).toEqual({ held: 0, startedAt: null });
  expect(timeLabel(59_990)).toBe("01:00");
  expect(timeLabel(59_990, "down")).toBe("00:59");
  expect(timeLabel(3_661_000)).toBe("01:01:01");
});
