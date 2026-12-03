import { expect, it } from "vitest";
import { arrangeSeats, swapSeats } from "@/lib/classroom-seating";

it("prevents duplicates, preserves locked positions and releases the place of an absent student", () => {
  const ids = Array.from({ length: 200 }, (_, index) => String(index));
  const first = arrangeSeats(() => 0, [...ids, "1"], 200, []);
  expect(new Set(first.map(row => row.id)).size).toBe(200);
  const absent = first[0].id;
  first[0].locked = true;
  expect(swapSeats(first, 0, 1)).toBe(first);
  const shuffled = arrangeSeats(() => 0, ids.filter(id => id !== absent), 200, first);
  expect(shuffled[0]).toEqual({ id: null, locked: true });
  expect(swapSeats(shuffled, 1, 2)[1]).toEqual(shuffled[2]);
  expect(() => arrangeSeats(() => 0, ids, 200, shuffled)).toThrow("Không đủ chỗ");
});
