import { describe, expect, test } from "bun:test";
import { dealLabel, investmentBreakdown, investmentScore, locationScore, pctVsMedian } from "../src/scoring";
import type { AreaStats } from "../src/shared/types";

const base: AreaStats = {
  medianPricePerSqft: 6000,
  priceCagr5y: 0.08,
  grossRentYield: 0.03,
  daysOnMarket: 70,
  newSupplyUnits: 2000,
  infraScore: 6,
  transitScore: 7,
  schoolsScore: 7,
  healthcareScore: 6,
  retailScore: 7,
  safetyScore: 7,
};

describe("dealLabel", () => {
  test("boundaries", () => {
    expect(dealLabel(5700, 6000)).toBe("great-deal"); // exactly -5%
    expect(dealLabel(5600, 6000)).toBe("great-deal");
    expect(dealLabel(6480, 6000)).toBe("overpriced"); // exactly +8%
    expect(dealLabel(7000, 6000)).toBe("overpriced");
    expect(dealLabel(6000, 6000)).toBe("fair");
    expect(dealLabel(6300, 6000)).toBe("fair"); // +5%
  });
  test("pctVsMedian sign and magnitude", () => {
    expect(pctVsMedian(6600, 6000)).toBeCloseTo(10);
    expect(pctVsMedian(5400, 6000)).toBeCloseTo(-10);
  });
});

describe("investmentScore", () => {
  test("stays within 0-100 across extremes", () => {
    const hot: AreaStats = { ...base, priceCagr5y: 0.2, grossRentYield: 0.07, daysOnMarket: 5, newSupplyUnits: 0, infraScore: 10 };
    const cold: AreaStats = { ...base, priceCagr5y: -0.05, grossRentYield: 0, daysOnMarket: 400, newSupplyUnits: 20000, infraScore: 0 };
    expect(investmentScore(hot)).toBeLessThanOrEqual(100);
    expect(investmentScore(hot)).toBeGreaterThanOrEqual(90);
    expect(investmentScore(cold)).toBeGreaterThanOrEqual(0);
    expect(investmentScore(cold)).toBeLessThan(20);
  });
  test("more supply pipeline lowers the score", () => {
    const lowSupply = investmentScore({ ...base, newSupplyUnits: 500 });
    const highSupply = investmentScore({ ...base, newSupplyUnits: 7000 });
    expect(lowSupply).toBeGreaterThan(highSupply);
  });
  test("faster liquidity raises the score", () => {
    expect(investmentScore({ ...base, daysOnMarket: 30 })).toBeGreaterThan(investmentScore({ ...base, daysOnMarket: 150 }));
  });
  test("breakdown components are normalized 0-100", () => {
    const b = investmentBreakdown(base);
    for (const v of Object.values(b)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
  });
});

describe("locationScore", () => {
  test("weights sum to a 0-100 scale", () => {
    const perfect: AreaStats = { ...base, transitScore: 10, schoolsScore: 10, healthcareScore: 10, retailScore: 10, safetyScore: 10 };
    const zero: AreaStats = { ...base, transitScore: 0, schoolsScore: 0, healthcareScore: 0, retailScore: 0, safetyScore: 0 };
    expect(locationScore(perfect)).toBe(100);
    expect(locationScore(zero)).toBe(0);
  });
  test("transit beats healthcare weight", () => {
    const transitHeavy = locationScore({ ...base, transitScore: 10, healthcareScore: 0, schoolsScore: 0, retailScore: 0, safetyScore: 0 });
    const healthHeavy = locationScore({ ...base, transitScore: 0, healthcareScore: 10, schoolsScore: 0, retailScore: 0, safetyScore: 0 });
    expect(transitHeavy).toBeGreaterThan(healthHeavy);
  });
});
