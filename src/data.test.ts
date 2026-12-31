import { expect, test } from "vitest";
import { estimate, ombudsman } from "./data";
const p = { deductible: 1000, copay: 10, sumInsured: 50000 };
test("estimate applies exclusions, deductible and co-pay", () => expect(estimate(12000, 1000, p).est).toBe(9000));
test("estimate is capped and never negative", () => { expect(estimate(900000, 0, p).est).toBe(50000); expect(estimate(500, 0, p).est).toBe(0); });
test("ombudsman window", () => {
  expect(ombudsman("rejected", "2026-03-10")).toEqual({ from: "2026-03-10", until: "2027-03-10" });
  expect(ombudsman("silent", "2026-03-10").from).toBe("2026-04-09");
});
