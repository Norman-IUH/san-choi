import { expect, it } from "vitest";
import { readScreen, screenConfig } from "@/lib/classroom-screen";

it("stores layout only and rejects invalid or too large widget sets", () => {
  const widget = { id: "secret-id", kind: "text" as const, wide: true, text: "Private sample" };
  expect(screenConfig("ocean", [widget])).toEqual({ theme: "ocean", widgets: [{ kind: "text", wide: true }] });
  expect(readScreen(JSON.stringify(screenConfig("ocean", [widget])))).toEqual({ theme: "ocean", widgets: [{ kind: "text", wide: true }] });
  expect(readScreen('{"theme":"unknown","widgets":[]}')).toBeNull();
  expect(readScreen(JSON.stringify({ theme: "paper", widgets: Array(13).fill(widget) }))).toBeNull();
});
