# AssetPeaks — market research

Compiled 2026-11-29 from public sources (web search + page fetches). Informs the problem list in `AGENTS.md` and scoring inputs in `src/scoring.ts`.

## 1. Buyer pain points

### Price opacity / bait pricing (India)
- 99acres app-store reviews: sales teams admit "online price that is added is just to attract people by marketing team. Actual price always differs." Buyers are lured with out-of-budget listings and pressured on-site.
  - Source: 99acres app reviews — https://apps.apple.com/in/app/99acres-property-search/id781765588
- Same property cross-posted at different prices on Magicbricks (₹25k), OLX (₹22k), 99acres (₹28k) to maximize inquiry volume.
  - Source: Fake Rental Listing Scam tracker — https://righttoinformation.wiki/fake-rental-listing-scam-india

### Fake / ghost listings as a business model
- "Ghost listings" (sold-but-live, bait trophy units, fabricated composites) exist because portals monetize buyer contact details as broker leads, not transactions. Premium buyers are targeted hardest because their leads resell for the most. Every inquiry broadcasts budget + intent to dozens of brokers for months.
  - Source: Quietlist Research, 2026-06-06 — https://quietlist.in/blog/why-you-see-ghost-listings-on-indian-property-portals-the-da
- Magicbricks app reviews report paying for "premium" then finding unreachable/fake listings and unresponsive support.
  - Source: https://apps.apple.com/in/app/magicbricks-property-search/id486328406

### Trust deficit & pressured decisions (global)
- Ireland (CCPC 2025): only 16% of consumers think the homebuying system is transparent; estate agents trusted by just 22% (vs 79% friends/family); rising prices pressure buyers into rushed, costly decisions under "buyer beware".
  - Source: CCPC research report — https://assets.ccpc.ie/data/docs/default-source/about-us/rai-publications/research-reports-2025/research-report-homebuying-room-to-improve.pdf
- New Zealand (REA 2025): top consumer challenges are market uncertainty and finding property that fits needs; ~25% cite lack of process knowledge; feeling pressured to decide quickly is a top agent-related issue.
  - Source: REA Annual Consumer Perceptions 2025 — https://www.rea.govt.nz/assets/2025-UPLOADS/REA-Annual-Consumer-Perceptions-Research-Report-2025.pdf

**Implication for AssetPeaks**: verified pricing benchmarks, listing provenance/dedupe, and transparent scores are the wedge — "the platform is paid to be accurate, not to make your phone ring."

## 2. What makes a good investment / location (scoring inputs)

Investor-grade signals (JP Morgan multifamily location strategy; Smartland neighborhood guide):
- **Demand drivers**: employment growth & diversity, population/household formation, amenities (schools, parks, retail), transport access.
  - https://www.jpmorgan.com/insights/real-estate/investing/how-to-create-a-multifamily-location-strategy
- **Supply factors**: vacancy, new construction pipeline, absorption, regulatory/geographic supply constraints.
- **Free/fast data signals**: rent index trajectory (e.g. Zillow ZORI in the US), building permits (census BPS), days-on-market velocity, funded transit/infrastructure projects, crime trend direction over 2–3 years, renovation activity, bordering-cheaper neighborhoods.
  - https://smartland.com/resources/up-and-coming-neighborhoods-multifamily-investors-guide/
  - https://www.centrerealtygroup.com/blog-content/How-to-Identify-a-High-Growth-Neighborhood-Before-Everyone-Else-Does/

**Mapped into `src/scoring.ts`**:
- Investment score = price CAGR (30%) + gross rent yield (20%) + infra/growth drivers (20%) + liquidity via days-on-market (15%) + inverse new-supply risk (15%).
- Location score = transit (25%) + schools (20%) + retail/amenities (20%) + healthcare (15%) + safety (20%).
- Deal quality = listed ₹/sqft vs area median: ≤ −5% great deal, ≥ +8% overpriced, else fair.

## 3. Competitive landscape (3D real estate)

| Player | What it is | Gap we exploit |
| --- | --- | --- |
| Globestate (globestate.io) | Portfolio visualization on photorealistic 3D globe (Google tiles) | Owner/investor tool, not buyer discovery; no pricing intelligence |
| Sivrce (sivrce.ge) | 3D city + cadastre + AI search + e-contracts (Georgia) | Registry-first, Georgia-only; validates the 3D + lazy-load pattern ("map loads when you touch it, so the page opens immediately") |
| PropX (propx.io) | Interactive 3D project/floor-plan visualization | Single-project marketing viz, not market-wide decision engine |
| Zillow / 99acres / MagicBricks / Housing.com | 2D portals with listing ads | No 3D context, opaque/bait pricing, ghost listings, lead-selling model |

None combine: real 3D world + verified price benchmarks + investment/location scoring + India-first data.

## 4. Technical enablers (free / no-key)

- **OpenFreeMap** (https://openfreemap.org): free vector tiles from OSM — no registration, no API keys, no view limits, commercial use allowed; `building` source-layer carries `render_height`/`render_min_height` for 3D extrusion. Styles incl. bright/liberty/positron/3D. Weekly planet downloads for later self-hosting.
- **MapLibre GL JS**: open-source vector map renderer; official 3D-buildings example uses OpenFreeMap tiles.
- **OpenStreetMap**: amenity/transit/school/healthcare POI data for location scoring.
- **Scraping**: firecrawl/fetch MCP for portal prices; state RERA portals for registration/construction status.
- Sources: https://openfreemap.org/, https://openfreemap.org/quick_start/, https://maplibre.org/maplibre-gl-js/docs/examples/display-buildings-in-3d/
