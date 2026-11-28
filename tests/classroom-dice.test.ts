import { expect, it } from "vitest";
import { diceSizes, rollDice } from "@/lib/classroom-dice";

it("uses every numeric preset without biasing the range and supports repeated faces", () => {
  for (const size of diceSizes) {
    const faces = Array.from({ length: size }, (_, index) => index + 1);
    expect(rollDice(() => (size - 1) / 2 ** 32, faces, 3)).toEqual([size, size, size]);
  }
  expect(rollDice(() => 0, ["Ánh", "Bình"], 2)).toEqual(["Ánh", "Ánh"]);
  expect(() => rollDice(() => 0, ["a"], 1)).toThrow();
  expect(() => rollDice(() => 0, [1, 2], 13)).toThrow();
});
