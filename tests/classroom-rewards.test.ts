import { expect, it } from "vitest";
import { awardPoints, type Reward } from "@/lib/classroom-rewards";

it("only awards positive points to the requested ID and caps totals", () => {
  const people: Reward[] = [{ id: "a", name: "Minh", category: "person", points: 9990 },
    { id: "b", name: "Minh", category: "person", points: 0 }];
  expect(awardPoints(people, "a", -1)).toBe(people);
  expect(awardPoints(people, "a", 1.1)).toBe(people);
  expect(awardPoints(people, "a", 20).map(row => row.points)).toEqual([9999, 0]);
});
