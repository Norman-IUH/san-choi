import { expect, it } from "vitest";
import { toolMatches } from "@/lib/classroom-tool-search";

it("matches Vietnamese accents, đ and terms in any order", () => {
  expect(toolMatches("hoc DONG", "Đồng hồ lớp học")).toBe(true);
  expect(toolMatches("so do", "Sơ đồ lớp học")).toBe(true);
  expect(toolMatches("volcano", "Vòng quay")).toBe(false);
  expect(toolMatches("   ", "Đua vịt")).toBe(true);
});
