export type DealLabel = "great-deal" | "fair" | "overpriced";
export type PropertyType = "apartment" | "villa" | "plot" | "penthouse";
export type PropertyStatus = "ready" | "under-construction";

export interface AreaStats {
  /** Median transacted/listed price, INR per sqft */
  medianPricePerSqft: number;
  /** 5-year price CAGR as a fraction (0.09 = 9%/yr) */
  priceCagr5y: number;
  /** Gross rental yield as a fraction (0.03 = 3%) */
  grossRentYield: number;
  /** Median days a listing stays live — lower = more liquid */
  daysOnMarket: number;
  /** Under-construction units in the pipeline — more = higher supply risk */
  newSupplyUnits: number;
  /** 0-10: funded/upcoming infra, metro, employment hubs */
  infraScore: number;
  /** 0-10 each: livability inputs */
  transitScore: number;
  schoolsScore: number;
  healthcareScore: number;
  retailScore: number;
  safetyScore: number;
}

export interface Area {
  id: string;
  name: string;
  city: string;
  lat: number;
  lng: number;
  stats: AreaStats;
  highlights: string[];
}

export interface Property {
  id: string;
  areaId: string;
  name: string;
  type: PropertyType;
  lat: number;
  lng: number;
  priceInr: number;
  carpetSqft: number;
  bhk: number | null;
  builder: string;
  status: PropertyStatus;
  reraId: string | null;
}

export interface ScoreBreakdown {
  cagr: number;
  rentYield: number;
  infra: number;
  liquidity: number;
  supplyRisk: number;
}

export interface ScoredArea extends Area {
  investmentScore: number;
  locationScore: number;
  breakdown: ScoreBreakdown;
}

export interface ScoredProperty extends Property {
  pricePerSqft: number;
  areaMedianPerSqft: number;
  pctVsMedian: number;
  dealLabel: DealLabel;
}

export interface MarketSnapshot {
  generatedAt: string;
  sampleData: boolean;
  city: string;
  areas: ScoredArea[];
  properties: ScoredProperty[];
}
