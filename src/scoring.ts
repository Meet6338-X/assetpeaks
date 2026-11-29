import type { AreaStats, DealLabel, ScoreBreakdown } from "./shared/types";

const clamp100 = (x: number) => Math.max(0, Math.min(100, x));

/**
 * Deal quality of a listing vs the area benchmark.
 * <= -5% below median: great deal. >= +8%: overpriced. Otherwise fair.
 * Asymmetric because listed prices skew high (bait pricing — see docs/research.md).
 */
export function dealLabel(pricePerSqft: number, medianPerSqft: number): DealLabel {
  const pct = pctVsMedian(pricePerSqft, medianPerSqft);
  if (pct <= -5) return "great-deal";
  if (pct >= 8) return "overpriced";
  return "fair";
}

export function pctVsMedian(pricePerSqft: number, medianPerSqft: number): number {
  return ((pricePerSqft - medianPerSqft) / medianPerSqft) * 100;
}

/** Normalized 0-100 sub-scores feeding the investment composite. */
export function investmentBreakdown(s: AreaStats): ScoreBreakdown {
  return {
    // 15%/yr CAGR saturates the scale
    cagr: clamp100((s.priceCagr5y / 0.15) * 100),
    // 5% gross yield saturates (Indian residential is typically 2-4%)
    rentYield: clamp100((s.grossRentYield / 0.05) * 100),
    infra: clamp100(s.infraScore * 10),
    // 180+ days on market = fully illiquid
    liquidity: clamp100((1 - s.daysOnMarket / 180) * 100),
    // 8000+ units in pipeline = max oversupply risk (reported as risk, subtracted below)
    supplyRisk: clamp100((s.newSupplyUnits / 8000) * 100),
  };
}

const INVESTMENT_WEIGHTS = {
  cagr: 0.3,
  rentYield: 0.2,
  infra: 0.2,
  liquidity: 0.15,
  supplyRisk: 0.15,
} as const;

export function investmentScore(s: AreaStats): number {
  const b = investmentBreakdown(s);
  const raw =
    b.cagr * INVESTMENT_WEIGHTS.cagr +
    b.rentYield * INVESTMENT_WEIGHTS.rentYield +
    b.infra * INVESTMENT_WEIGHTS.infra +
    b.liquidity * INVESTMENT_WEIGHTS.liquidity +
    (100 - b.supplyRisk) * INVESTMENT_WEIGHTS.supplyRisk;
  return Math.round(clamp100(raw));
}

const LOCATION_WEIGHTS = {
  transit: 0.25,
  schools: 0.2,
  retail: 0.2,
  healthcare: 0.15,
  safety: 0.2,
} as const;

export function locationScore(s: AreaStats): number {
  const raw =
    s.transitScore * LOCATION_WEIGHTS.transit +
    s.schoolsScore * LOCATION_WEIGHTS.schools +
    s.retailScore * LOCATION_WEIGHTS.retail +
    s.healthcareScore * LOCATION_WEIGHTS.healthcare +
    s.safetyScore * LOCATION_WEIGHTS.safety;
  return Math.round(clamp100(raw * 10));
}
