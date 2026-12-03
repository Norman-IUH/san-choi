import { shuffle, type RandomSource } from "./randomizer";

export type Seat = { id: string | null; locked: boolean };

export function arrangeSeats(source: RandomSource, roster: readonly string[], size: number, previous: readonly Seat[]): Seat[] {
  if (!Number.isInteger(size) || size < 1 || size > 200 || previous.slice(size).some(seat => seat.locked)) {
    throw Error("Sơ đồ cần 1–200 chỗ. Mở khóa các chỗ nằm ngoài sơ đồ mới.");
  }
  const eligible = new Set(roster);
  const next = Array.from({ length: size }, (_, index): Seat => {
    const seat = previous[index];
    return seat?.locked ? { locked: true, id: seat.id && eligible.has(seat.id) ? seat.id : null } : { locked: false, id: null };
  });
  const locked = new Set(next.flatMap(seat => seat.id ? [seat.id] : []));
  const remaining = shuffle(source, [...eligible].filter(id => !locked.has(id)));
  if (remaining.length > next.filter(seat => !seat.locked).length) throw Error("Không đủ chỗ trống cho danh sách hiện tại.");
  return next.map(seat => seat.locked ? seat : { ...seat, id: remaining.shift() ?? null });
}

export function swapSeats(seats: readonly Seat[], a: number, b: number): readonly Seat[] {
  if (a === b || !seats[a] || !seats[b] || seats[a].locked || seats[b].locked) return seats;
  return seats.map((seat, index) => index === a ? seats[b] : index === b ? seats[a] : seat);
}
