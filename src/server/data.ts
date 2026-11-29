import type { Area, MarketSnapshot, Property, ScoredArea, ScoredProperty } from "../shared/types";
import { dealLabel, investmentBreakdown, investmentScore, locationScore, pctVsMedian } from "../scoring";

// SAMPLE DATA — clearly labeled in the UI (snapshot.sampleData).
// Replaced feed-by-feed by scraped portal prices + RERA registry data (see AGENTS.md).
// Launch market: Ahmedabad, India. Stats are plausible hand-built estimates, not measurements.

export const AREAS: Area[] = [
  {
    id: "gift-city",
    name: "GIFT City",
    city: "Ahmedabad",
    lat: 23.159,
    lng: 72.6365,
    stats: {
      medianPricePerSqft: 7900,
      priceCagr5y: 0.13,
      grossRentYield: 0.042,
      daysOnMarket: 90,
      newSupplyUnits: 5500,
      infraScore: 9,
      transitScore: 5,
      schoolsScore: 4,
      healthcareScore: 3,
      retailScore: 4,
      safetyScore: 8,
    },
    highlights: [
      "International financial services SEZ with tax incentives",
      "Metro rail link to Ahmedabad under construction (funded)",
      "Large Grade-A office pipeline driving rental demand",
    ],
  },
  {
    id: "thaltej",
    name: "Thaltej",
    city: "Ahmedabad",
    lat: 23.0487,
    lng: 72.52,
    stats: {
      medianPricePerSqft: 7300,
      priceCagr5y: 0.085,
      grossRentYield: 0.028,
      daysOnMarket: 75,
      newSupplyUnits: 1800,
      infraScore: 7,
      transitScore: 7,
      schoolsScore: 8,
      healthcareScore: 8,
      retailScore: 8,
      safetyScore: 7,
    },
    highlights: [
      "Premium corridor on SG Highway with strong resale demand",
      "Dense healthcare and retail catchment",
    ],
  },
  {
    id: "satellite",
    name: "Satellite",
    city: "Ahmedabad",
    lat: 23.0255,
    lng: 72.525,
    stats: {
      medianPricePerSqft: 6800,
      priceCagr5y: 0.07,
      grossRentYield: 0.03,
      daysOnMarket: 60,
      newSupplyUnits: 900,
      infraScore: 6,
      transitScore: 7,
      schoolsScore: 9,
      healthcareScore: 8,
      retailScore: 8,
      safetyScore: 8,
    },
    highlights: [
      "Established west-side neighbourhood, top school density",
      "Low new supply — prices supported by scarcity",
    ],
  },
  {
    id: "maninagar",
    name: "Maninagar",
    city: "Ahmedabad",
    lat: 22.9975,
    lng: 72.6081,
    stats: {
      medianPricePerSqft: 5900,
      priceCagr5y: 0.06,
      grossRentYield: 0.031,
      daysOnMarket: 70,
      newSupplyUnits: 700,
      infraScore: 5,
      transitScore: 8,
      schoolsScore: 7,
      healthcareScore: 7,
      retailScore: 7,
      safetyScore: 6,
    },
    highlights: [
      "Major rail hub — best transit connectivity in the city",
      "Mature market, stable rather than high-growth",
    ],
  },
  {
    id: "bopal",
    name: "Bopal",
    city: "Ahmedabad",
    lat: 23.0357,
    lng: 72.4655,
    stats: {
      medianPricePerSqft: 5800,
      priceCagr5y: 0.1,
      grossRentYield: 0.033,
      daysOnMarket: 65,
      newSupplyUnits: 3200,
      infraScore: 7,
      transitScore: 5,
      schoolsScore: 7,
      healthcareScore: 6,
      retailScore: 6,
      safetyScore: 7,
    },
    highlights: [
      "Fast-growing suburb on the SP Ring Road corridor",
      "Heavy construction pipeline — watch oversupply risk",
    ],
  },
  {
    id: "chandkheda",
    name: "Chandkheda",
    city: "Ahmedabad",
    lat: 23.1167,
    lng: 72.586,
    stats: {
      medianPricePerSqft: 4700,
      priceCagr5y: 0.09,
      grossRentYield: 0.036,
      daysOnMarket: 55,
      newSupplyUnits: 2600,
      infraScore: 7,
      transitScore: 6,
      schoolsScore: 6,
      healthcareScore: 6,
      retailScore: 6,
      safetyScore: 6,
    },
    highlights: [
      "Value market near Infocity/GIFT employment belt",
      "Highest rental yield in the sample set",
    ],
  },
];

export const PROPERTIES: Property[] = [
  // GIFT City
  { id: "gift-1", areaId: "gift-city", name: "Sangath Pylon Residences", type: "apartment", lat: 23.1585, lng: 72.6355, priceInr: 8_800_000, carpetSqft: 1250, bhk: 2, builder: "Sangath IPL (sample)", status: "ready", reraId: "GJ-RERA-SAMPLE-001" },
  { id: "gift-2", areaId: "gift-city", name: "Nila Spaces Studio Tower", type: "apartment", lat: 23.1602, lng: 72.638, priceInr: 5_700_000, carpetSqft: 650, bhk: 1, builder: "Nila Spaces (sample)", status: "under-construction", reraId: "GJ-RERA-SAMPLE-002" },
  { id: "gift-3", areaId: "gift-city", name: "GIFT One Tower Residences", type: "penthouse", lat: 23.1575, lng: 72.634, priceInr: 14_500_000, carpetSqft: 1800, bhk: 3, builder: "Sample Builders", status: "under-construction", reraId: "GJ-RERA-SAMPLE-003" },
  // Thaltej
  { id: "tha-1", areaId: "thaltej", name: "Shivalik Edge", type: "apartment", lat: 23.0492, lng: 72.521, priceInr: 10_200_000, carpetSqft: 1450, bhk: 3, builder: "Shivalik Group (sample)", status: "ready", reraId: "GJ-RERA-SAMPLE-004" },
  { id: "tha-2", areaId: "thaltej", name: "Ozone Sky Villas", type: "villa", lat: 23.0475, lng: 72.5185, priceInr: 25_000_000, carpetSqft: 2800, bhk: 4, builder: "Ozone Group (sample)", status: "ready", reraId: "GJ-RERA-SAMPLE-005" },
  // Satellite
  { id: "sat-1", areaId: "satellite", name: "Ratnaakar Vertisce", type: "apartment", lat: 23.026, lng: 72.5245, priceInr: 11_500_000, carpetSqft: 1600, bhk: 3, builder: "Ratnaakar (sample)", status: "under-construction", reraId: "GJ-RERA-SAMPLE-006" },
  { id: "sat-2", areaId: "satellite", name: "Iscon Platinum Residency", type: "apartment", lat: 23.0245, lng: 72.526, priceInr: 7_200_000, carpetSqft: 1150, bhk: 2, builder: "Iscon Group (sample)", status: "ready", reraId: "GJ-RERA-SAMPLE-007" },
  // Maninagar
  { id: "man-1", areaId: "maninagar", name: "Sahaj Sarovaram", type: "apartment", lat: 22.998, lng: 72.6075, priceInr: 5_700_000, carpetSqft: 1050, bhk: 2, builder: "Sahaj Group (sample)", status: "ready", reraId: "GJ-RERA-SAMPLE-008" },
  { id: "man-2", areaId: "maninagar", name: "Khodiyar Heights", type: "apartment", lat: 22.9965, lng: 72.609, priceInr: 9_200_000, carpetSqft: 1400, bhk: 3, builder: "Sample Builders", status: "ready", reraId: "GJ-RERA-SAMPLE-009" },
  // Bopal
  { id: "bop-1", areaId: "bopal", name: "Sun Southrayz", type: "apartment", lat: 23.0362, lng: 72.4648, priceInr: 7_500_000, carpetSqft: 1350, bhk: 3, builder: "Sun Builders (sample)", status: "under-construction", reraId: "GJ-RERA-SAMPLE-010" },
  { id: "bop-2", areaId: "bopal", name: "Applewood Sorrel", type: "apartment", lat: 23.0345, lng: 72.4665, priceInr: 5_800_000, carpetSqft: 1050, bhk: 2, builder: "Applewood (sample)", status: "ready", reraId: "GJ-RERA-SAMPLE-011" },
  { id: "bop-3", areaId: "bopal", name: "Saanvi Estella", type: "villa", lat: 23.0375, lng: 72.4635, priceInr: 13_500_000, carpetSqft: 2100, bhk: 4, builder: "Saanvi Nirman (sample)", status: "under-construction", reraId: "GJ-RERA-SAMPLE-012" },
  { id: "bop-4", areaId: "bopal", name: "Bopal West Land Parcel", type: "plot", lat: 23.0335, lng: 72.4675, priceInr: 16_000_000, carpetSqft: 2400, bhk: null, builder: "Direct owner (sample)", status: "ready", reraId: null },
  // Chandkheda
  { id: "cha-1", areaId: "chandkheda", name: "Shreepad Anantam", type: "apartment", lat: 23.1172, lng: 72.5855, priceInr: 4_800_000, carpetSqft: 1100, bhk: 2, builder: "Shreepad Group (sample)", status: "ready", reraId: "GJ-RERA-SAMPLE-013" },
  { id: "cha-2", areaId: "chandkheda", name: "Shivalik Sharda Park View", type: "apartment", lat: 23.1155, lng: 72.5875, priceInr: 7_400_000, carpetSqft: 1500, bhk: 3, builder: "Shivalik Group (sample)", status: "under-construction", reraId: "GJ-RERA-SAMPLE-014" },
];

export function buildSnapshot(): MarketSnapshot {
  const areas: ScoredArea[] = AREAS.map((a) => ({
    ...a,
    investmentScore: investmentScore(a.stats),
    locationScore: locationScore(a.stats),
    breakdown: investmentBreakdown(a.stats),
  }));
  const medianByArea = new Map(AREAS.map((a) => [a.id, a.stats.medianPricePerSqft]));
  const properties: ScoredProperty[] = PROPERTIES.map((p) => {
    const median = medianByArea.get(p.areaId) ?? 0;
    const pricePerSqft = Math.round(p.priceInr / p.carpetSqft);
    return {
      ...p,
      pricePerSqft,
      areaMedianPerSqft: median,
      pctVsMedian: Math.round(pctVsMedian(pricePerSqft, median) * 10) / 10,
      dealLabel: dealLabel(pricePerSqft, median),
    };
  });
  return {
    generatedAt: new Date().toISOString(),
    sampleData: true,
    city: "Ahmedabad",
    areas,
    properties,
  };
}
