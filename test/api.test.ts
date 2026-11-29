import { describe, expect, test } from "bun:test";
import { app } from "../src/server/index";
import { dealLabel, investmentScore, locationScore } from "../src/scoring";
import type { MarketSnapshot } from "../src/shared/types";

const snapshot = async () => {
  const res = await app.request("/api/snapshot");
  expect(res.status).toBe(200);
  return (await res.json()) as MarketSnapshot;
};

describe("api", () => {
  test("health", async () => {
    const res = await app.request("/api/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  test("snapshot is internally consistent", async () => {
    const s = await snapshot();
    expect(s.sampleData).toBe(true);
    expect(s.city).toBe("Ahmedabad");
    expect(s.areas.length).toBeGreaterThanOrEqual(5);
    expect(s.properties.length).toBeGreaterThanOrEqual(10);

    const areaIds = new Set(s.areas.map((a) => a.id));
    for (const p of s.properties) {
      expect(areaIds.has(p.areaId)).toBe(true);
      expect(p.pricePerSqft).toBe(Math.round(p.priceInr / p.carpetSqft));
      expect(p.dealLabel).toBe(dealLabel(p.pricePerSqft, p.areaMedianPerSqft));
    }
    for (const a of s.areas) {
      expect(a.investmentScore).toBe(investmentScore(a.stats));
      expect(a.locationScore).toBe(locationScore(a.stats));
    }
  });

  test("index page is served", async () => {
    const res = await app.request("/");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
  });
});
