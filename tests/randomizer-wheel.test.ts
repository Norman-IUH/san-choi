import { describe, expect, it, vi } from "vitest";
import { available, createSession, MAX_WEIGHT, restore, undo, type Participant } from "@/lib/randomizer";
import { normalizeAngle, planWheelSpin, rotationAt, segmentAt, wheelSegments } from "@/lib/randomizer-wheel";

const row = (id: string, weight?: number): Participant => ({ id, name: "Ánh Nguyễn", active: true, weight });
const session = createSession([row("a"), row("b"), row("c")]);

describe("randomizer wheel", () => {
  it("tiles the circle with half-open boundaries", () => {
    const segments = wheelSegments(session.participants, false);
    expect(segments.map(({ start, end }) => [start, end])).toEqual([[0, 120], [120, 240], [240, 360]]);
    expect([0, 119.999, 120, 240, 360, -1].map(angle => segmentAt(segments, angle)?.participant.id))
      .toEqual(["a", "a", "b", "c", "a", "c"]);
  });

  it("handles one participant and an empty wheel", () => {
    expect(wheelSegments([], false)).toEqual([]);
    const single = createSession([row("a")]);
    const spin = planWheelSpin(() => .95, single, {}, 344);
    expect(spin.segments[0].end).toBe(360);
    expect(segmentAt(spin.segments, -spin.stop)?.participant.id).toBe("a");
  });

  it("chooses by ID for duplicate names and uses the same result after elapsed or instant animation", () => {
    function check(duration: number) {
      const source = vi.fn(() => 1 / 2 ** 32);
      const spin = planWheelSpin(source, session, {}, 119);
      expect(spin.winner.id).toBe("b");
      expect(spin.stop - 119).toBeGreaterThanOrEqual(1800);
      expect(segmentAt(spin.segments, -rotationAt(119, spin.stop, duration, duration))?.participant.id).toBe("b");
      const next = spin.settle(true)!;
      expect(source).toHaveBeenCalledTimes(1);
      expect(spin.settle(true)).toBeNull();
      expect(available(next).map(person => person.id)).toEqual(["a", "c"]);
      expect(available(undo(next))).toHaveLength(3);
      expect(available(restore(next, spin.winner.id))).toHaveLength(3);
      return next.history;
    }
    expect(check(5000)).toEqual(check(0));
  });

  it("matches selection probabilities to weighted arcs and validates the engine's bounds", () => {
    const weighted = createSession([row("a", 1), row("b", 3)]);
    expect(wheelSegments(weighted.participants, true)[0].end).toBe(90);
    const spin = planWheelSpin(() => 0.99, weighted, { weighted: true, replacement: true }, 0);
    expect(spin.winner.id).toBe("b");
    expect(segmentAt(spin.segments, -spin.stop)?.participant.id).toBe("b");
    expect(available(spin.settle(true)!)).toHaveLength(2);
    const large = wheelSegments([row("a", MAX_WEIGHT), row("b", MAX_WEIGHT), row("c", 1)], true);
    expect(large[2].end - large[2].start).toBeGreaterThan(0);
    expect(() => wheelSegments([row("a", MAX_WEIGHT), row("b", MAX_WEIGHT), row("c", 2)], true)).toThrow("Tổng trọng số");
    for (const weight of [0, -1, 1.5, Infinity, MAX_WEIGHT + 1]) {
      expect(() => wheelSegments([row("a", weight)], true)).toThrow();
    }
  });

  it("keeps all 200 segments eligible", () => {
    const full = createSession(Array.from({ length: 200 }, (_, index) => row(String(index))));
    const spin = planWheelSpin(() => 199 / 2 ** 32, full, {}, 359);
    expect(spin.segments).toHaveLength(200);
    expect(spin.winner.id).toBe("199");
    expect(segmentAt(spin.segments, normalizeAngle(-spin.stop))?.participant.id).toBe("199");
  });

  it("eases elapsed time, lands at completion and discards a canceled transaction", () => {
    const spin = planWheelSpin(() => 0.1, session, {}, 0);
    const positions = [0, 50, 100, 900, 950, 1000, 1100].map(elapsed => rotationAt(0, spin.stop, elapsed, 1000));
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect(positions[5]).toBe(spin.stop);
    expect(positions[6]).toBe(spin.stop);
    expect(spin.settle(false)).toBeNull();
    expect(spin.settle(true)).toBeNull();
    expect(session.history).toHaveLength(0);
  });
});
