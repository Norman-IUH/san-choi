import { expect, it, vi } from "vitest";
import { playClassroomTone, signals } from "@/lib/classroom-signals";

it("provides distinct named signals and tolerates unavailable audio", () => {
  expect(Object.keys(signals)).toEqual(["quiet", "group", "work", "break"]);
  expect(new Set(Object.values(signals).map(signal => signal.detail)).size).toBe(4);
  vi.stubGlobal("AudioContext", class { constructor() { throw Error("unavailable"); } });
  try { expect(playClassroomTone([440])).toBeUndefined(); }
  finally { vi.unstubAllGlobals(); }
});
