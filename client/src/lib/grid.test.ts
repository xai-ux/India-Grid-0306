import { describe, expect, it } from "vitest";
import { averageDeviation, countNotStable } from "./grid";

const feeders = [
  { deviation: 2, status: "Stable" },
  { deviation: 4, status: "Watch" },
];

describe("feeder statistics", () => {
  it("averages deviation", () => expect(averageDeviation(feeders)).toBe(3));
  it("handles an empty list", () => expect(averageDeviation([])).toBe(0));
  it("counts feeders that are not stable", () => expect(countNotStable(feeders)).toBe(1));
});
