# assetpeaks

**AssetPeaks** — a real-estate startup that helps people buy property at the **best price**, as the **best investment**, in the **best area/location** — explored inside a fast, interactive **3D world** (real buildings, roads, transit, amenities).

Runtime: **Bun 1.4.5** (Node 24 also available). TypeScript-first.

## Product vision

Buying a home is the largest financial decision most people ever make, yet they make it with the least data. AssetPeaks inverts that: every property is shown inside a living 3D map of the city, priced against verified area benchmarks, and scored for investment quality and livability — so a buyer can answer in minutes:

1. **Is this a fair price?** Listed ₹/sqft vs. area median → great-deal / fair / overpriced.
2. **Is this a good investment?** Composite score from price CAGR, rental yield, infrastructure pipeline, liquidity, and new-supply risk.
3. **Is this the best location?** Composite score from transit, schools, healthcare, retail/amenities, and safety — visible in 3D context, not as an anonymous dot on a flat map.

## Problems we solve (see `docs/research.md` for sources)

- **Price opacity**: portal list prices are bait — "online price is just to attract people; actual price always differs" (99acres user reviews). Buyers have no verified benchmark.
- **Fake / ghost listings**: sold, fabricated, or bait listings exist to harvest phone numbers as broker leads; same flat cross-posted at different prices on different portals.
- **Trust deficit & pressure selling**: estate agents are among the least-trusted actors (~22% trust), buyers feel rushed into poor decisions in rising markets.
- **No location intelligence**: evaluating an area means scattered manual research (rent trends, permits, transit, crime, schools). No consumer tool scores it.
- **Flat-map discovery**: existing portals show pins on 2D maps; you can't judge a building, its street, sunlight, neighbors, or surroundings. Competitors moving into 3D (Globestate, Sivrce, PropX) are portfolio/visualization tools, not buyer decision engines — and none serve India-first, verified-price discovery.

## Product pillars

- **3D world first**: full interactive 3D city — extruded real buildings, roads, transit, water, green space (MapLibre GL + OpenFreeMap/OSM, free, no API keys). Fly-to area exploration.
- **Decision engine**: every property and area carries transparent, reproducible scores (`src/scoring.ts` — pure functions, unit-tested).
- **Verified data spine**: prices benchmarked against scraped + registry data; listings deduplicated across portals; RERA registration surfaced where available.
- **Speed as a feature**: first paint < 2s on a mid-tier connection (see performance budget).

## Architecture

```
client/          Browser app — vanilla TS + MapLibre GL, no framework, tiny shell
  index.html     Inline critical CSS + instant-paint shell (<15 KB)
  main.ts        Boot: lazy-loads map chunk, fetches API, builds UI
src/
  server/index.ts  Hono server: JSON API + pre-gzipped static serving
  server/data.ts   Seed data (clearly-marked sample data until feeds land)
  scoring.ts     Pure scoring functions (deal quality, investment, location)
  shared/types.ts  Types shared across client/server
scripts/build.ts   Bun.build → dist/ (minified, code-split, pre-gzipped .gz siblings)
test/              bun test — scoring logic + API contract
docs/research.md   Market research with sources
```

Data flow: `bun scripts/build.ts` bundles `client/main.ts` (splitting keeps `maplibre-gl` in a separate lazy chunk) → server serves `dist/` pre-gzipped → client paints shell instantly, then streams in the 3D map and API data in parallel.

## Performance budget (hard requirement: usable in < 2s)

- Shell HTML ≤ 15 KB total, all CSS inline, zero render-blocking requests.
- `maplibre-gl` loaded via dynamic `import()` **after** first paint; map streams async.
- `preconnect`/`dns-prefetch` to `tiles.openfreemap.org`.
- All static assets pre-compressed at build time (`Bun.gzipSync`), served with `content-encoding: gzip` — no runtime compression cost.
- No webfonts (system font stack), no framework runtime, no tag managers.
- Verify on every change: `bun run build`, then time `curl` on `/` and `main.js`; target TTFB+download of shell well under 500 ms locally.

## Data & research strategy

Live data is plumbed in phases; sample data ships clearly labeled until each feed lands.

- **Scraping (firecrawl / fetch MCP)**: listings + prices from 99acres, MagicBricks, NoBroker, Housing.com; cross-portal dedupe (same property, different prices = signal, not noise).
- **Registry data**: state RERA portals (e.g. Gujarat RERA) for project registration, approvals, construction status.
- **Location intelligence**: OpenStreetMap (amenities, transit, schools, healthcare), government census/infrastructure project announcements.
- **Scoring inputs**: price trends (median ₹/sqft over time), rent levels (yield), days-on-market (liquidity), new supply pipeline, infra projects.
- **Research tools**: `fetch`/`firecrawl` for pages, `context7` for library docs, `deepwiki` for repo/docs Q&A, `playwright` for JS-heavy portals, `sequential-thinking` for multi-step analysis.

## Environment

- Package manager: `bun` (preferred) / `npm`
- Package installs: `bun add <pkg>`, scripts: `bun run <script>`
- MCP servers configured in `.devin/mcp_config.json` (project) and `.devin/mcp_config.local.json` (local, gitignored — put API keys here, e.g. `FIRECRAWL_API_KEY`):
  - `fetch`, `git`, `memory`, `sequential-thinking`, `filesystem` (scoped to `C:/Users/meetc/Projects`), `playwright` (headless), `deepwiki` (remote docs), `context7` (remote library docs), `firecrawl` (scraping; key in local config)

## Conventions

- TypeScript-first. Keep code compact, no speculative abstractions.
- Never commit secrets; `.devin/mcp_config.local.json` is gitignored.
- Scoring logic is pure functions with unit tests; never hide a score's inputs.
- Sample data must be visibly labeled as sample in the UI until backed by a live feed.
- Verify with `bun run build` / `bun test` before considering work done.

## Recommended open-source startup stack

Pick per product; all have free tiers / self-hostable:

- **Backend/API**: Hono (Bun-native) — in use
- **3D/maps**: MapLibre GL + OpenFreeMap (free OSM vector tiles, no key, commercial use allowed); self-host tiles later via OpenFreeMap's open setup
- **DB**: Supabase (Postgres + auth + storage) or Neon + Drizzle ORM
- **Auth**: Better Auth or Supabase Auth / Clerk (hosted)
- **Background jobs / scraping pipelines**: Trigger.dev or Inngest (event-driven, generous free tier)
- **Payments**: Stripe (or Polar.sh / Lemon Squeezy for MoR simplicity)
- **Email**: Resend
- **Analytics**: PostHog (product analytics + session replay + flags, open source)
- **Feature flags / experiments**: PostHog or Flagsmith (self-host)
- **Search**: Typesense or Meilisearch (self-host, fast)
- **AI features**: Vercel AI SDK + provider keys; Inngest/Trigger for agentic workflows
- **Deploy**: Vercel/Cloudflare (front), Railway/Fly.io (back), Supabase (data)
- **Error tracking**: Sentry
- **Docs**: Mintlify or Nextra
- **Monorepo** (if it grows): Turborepo + Bun workspaces
- **E2E/QA**: Playwright (MCP already configured)

Rule of thumb: ship on managed free tiers first, self-host only when costs or compliance demand it.
