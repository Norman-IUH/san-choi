import { MAX_TOTAL_WEIGHT, MAX_WEIGHT, type RandomSource } from "./types";

export const UINT32_SCALE = 0x1_0000_0000; // 2^32

/** Default source backed by the Web Crypto API (browser and Node 18+). */
export function defaultRandomSource(): number {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0] / UINT32_SCALE;
}

/**
 * Uniform integer in [min, max] using rejection sampling so the modulo bias of
 * `value % range` never skews the result. Both bounds must be safe integers.
 */
export function randomInt(source: RandomSource, min: number, max: number): number {
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min > max) {
    throw new Error("randomInt cần min ≤ max và là số nguyên an toàn.");
  }
  const range = max - min + 1;
  if (range > UINT32_SCALE) throw new Error("randomInt: phạm vi vượt quá 2^32.");
  const limit = Math.floor(UINT32_SCALE / range) * range;
  for (;;) {
    const value = Math.floor(source() * UINT32_SCALE);
    if (value < limit) return min + (value % range);
  }
}

/** Uniform single pick from a non-empty list. */
export function uniformPick<T>(source: RandomSource, items: readonly T[]): T {
  if (items.length === 0) throw new Error("Không còn phần tử để chọn.");
  return items[randomInt(source, 0, items.length - 1)];
}

function positiveWeights<T extends { weight?: number }>(items: readonly T[]): number[] {
  return items.map(item => {
    const weight = item.weight ?? 1;
    if (!Number.isSafeInteger(weight) || weight < 1 || weight > MAX_WEIGHT) {
      throw new Error("Trọng số phải là số nguyên dương từ 1 đến " + MAX_WEIGHT + ".");
    }
    return weight;
  });
}

/** Weighted single pick; items without a weight default to 1. */
export function weightedPick<T extends { weight?: number }>(source: RandomSource, items: readonly T[]): T {
  if (items.length === 0) throw new Error("Không còn phần tử để chọn.");
  const weights = positiveWeights(items);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (total > MAX_TOTAL_WEIGHT) throw new Error("Tổng trọng số vượt quá giới hạn cho phép.");
  const target = randomInt(source, 0, total - 1);
  let cumulative = 0;
  for (let index = 0; index < items.length; index++) {
    cumulative += weights[index];
    if (target < cumulative) return items[index];
  }
  return items[items.length - 1];
}

/** Fisher–Yates shuffle returning a new array; the input is never mutated. */
export function shuffle<T>(source: RandomSource, items: readonly T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = randomInt(source, 0, index);
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

/** Uniform sample of `count` distinct items without replacement (partial Fisher–Yates). */
export function sample<T>(source: RandomSource, items: readonly T[], count: number): T[] {
  if (!Number.isSafeInteger(count) || count < 0) throw new Error("Số lượng mẫu phải là số nguyên không âm.");
  if (count > items.length) throw new Error("Không đủ phần tử để lấy mẫu không hoàn lại.");
  const result = [...items];
  const picked: T[] = [];
  for (let index = 0; index < count; index++) {
    const swap = randomInt(source, index, result.length - 1);
    [result[index], result[swap]] = [result[swap], result[index]];
    picked.push(result[index]);
  }
  return picked;
}

/** Weighted sample of `count` distinct items by repeated weighted picks over the remaining pool. */
export function weightedSample<T extends { weight?: number }>(source: RandomSource, items: readonly T[], count: number): T[] {
  if (!Number.isSafeInteger(count) || count < 0) throw new Error("Số lượng mẫu phải là số nguyên không âm.");
  if (count > items.length) throw new Error("Không đủ phần tử để lấy mẫu không hoàn lại.");
  const pool = [...items];
  const picked: T[] = [];
  for (let index = 0; index < count; index++) {
    const item = weightedPick(source, pool);
    picked.push(item);
    pool.splice(pool.indexOf(item), 1);
  }
  return picked;
}

/** Random permutation (alias of shuffle) used for race rankings. */
export function randomPermutation<T>(source: RandomSource, items: readonly T[]): T[] {
  return shuffle(source, items);
}
