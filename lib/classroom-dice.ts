import { randomInt, type RandomSource } from "./randomizer";

export const diceSizes = [4, 6, 8, 10, 12, 20] as const;

export function rollDice<T>(source: RandomSource, faces: readonly T[], count: number): T[] {
  if (!Number.isInteger(count) || count < 1 || count > 12 || faces.length < 2 || faces.length > 60) {
    throw Error("Cần 2–60 mặt và 1–12 xúc xắc.");
  }
  return Array.from({ length: count }, () => faces[randomInt(source, 0, faces.length - 1)]);
}
