# assetpeaks

Blank-slate product startup repo. Runtime: **Bun 1.4.5** (also Node 24 available). Windows environment.

## Environment

- Package manager: `bun` (preferred) / `npm`
- Package installs: `bun add <pkg>`, scripts: `bun run <script>`
- MCP servers configured in `.devin/mcp_config.json` (project) and `.devin/mcp_config.local.json` (local, gitignored):
  - `fetch`, `git`, `memory`, `sequential-thinking`, `filesystem` (scoped to `C:/Users/meetc/Projects`), `playwright` (headless), `deepwiki` (remote docs), `github` (local scope, token from `gh auth token`)

## Conventions

- TypeScript-first. Keep code compact, no speculative abstractions.
- Never commit secrets; `.devin/mcp_config.local.json` is gitignored.
- Verify with `bun run build` / `bun test` before considering work done.

## Recommended open-source startup stack

Pick per product; all have free tiers / self-hostable:

- **Backend/API**: Hono or Elysia (Bun-native), tRPC for end-to-end types
- **DB**: Supabase (Postgres + auth + storage) or Neon + Drizzle ORM
- **Auth**: Better Auth or Supabase Auth / Clerk (hosted)
- **Background jobs**: Trigger.dev or Inngest (event-driven, generous free tier)
- **Payments**: Stripe (or Polar.sh / Lemon Squeezy for MoR simplicity)
- **Email**: Resend
- **Analytics**: PostHog (product analytics + session replay + flags, open source)
- **Feature flags / experiments**: PostHog or Flagsmith (self-host)
- **Search**: Typesense or Meilisearch (self-host, fast)
- **AI features**: Vercel AI SDK + provider keys; Inngest/Trigger for agentic workflows
- **Deploy**: Vercel/Cloudflare (front), Railway/Fly.io (back), Supabase (data)
- **Short links / referral**: Dub.co (open source)
- **Scheduling/booking**: Cal.com (open source)
- **Status/uptime**: Better Stack or Uptime Kuma (self-host)
- **Error tracking**: Sentry
- **Docs**: Mintlify or Nextra
- **Monorepo** (if it grows): Turborepo + Bun workspaces
- **E2E/QA**: Playwright (MCP already configured)

Rule of thumb: ship on managed free tiers first, self-host only when costs or compliance demand it.
