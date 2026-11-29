import path from "node:path";
import { Hono } from "hono";
import { buildSnapshot } from "./data";

const DIST = path.resolve(import.meta.dir, "../../dist");
const PORT = Number(process.env.PORT ?? 3000);

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

const app = new Hono();

app.get("/api/health", (c) => c.json({ ok: true }));
app.get("/api/snapshot", (c) => {
  // Data is tiny; recompute per request so demos always reflect code changes.
  return c.json(buildSnapshot());
});

// Static: serve pre-gzipped siblings when the client accepts gzip (built by scripts/build.ts).
app.get("*", async (c) => {
  let pathname = decodeURIComponent(new URL(c.req.url).pathname);
  if (pathname === "/") pathname = "/index.html";
  const filePath = path.join(DIST, path.normalize(pathname));
  if (!filePath.startsWith(DIST)) return c.notFound();

  const ext = path.extname(filePath);
  const type = MIME[ext] ?? "application/octet-stream";
  // Only hash-named chunks are immutable; entry files change between builds.
  const immutable = /chunk-[^/]*\.js$/.test(filePath);
  const cacheControl = immutable ? "public, max-age=31536000, immutable" : "no-cache";

  const acceptsGzip = (c.req.header("accept-encoding") ?? "").includes("gzip");
  if (acceptsGzip) {
    const gz = Bun.file(filePath + ".gz");
    if (await gz.exists()) {
      return new Response(gz, {
        headers: { "content-type": type, "content-encoding": "gzip", "cache-control": cacheControl, vary: "accept-encoding" },
      });
    }
  }
  const file = Bun.file(filePath);
  if (!(await file.exists())) return c.notFound();
  return new Response(file, { headers: { "content-type": type, "cache-control": cacheControl, vary: "accept-encoding" } });
});

export { app };

if (import.meta.main) {
  Bun.serve({ port: PORT, fetch: app.fetch });
  console.log(`assetpeaks listening on http://localhost:${PORT}`);
}
