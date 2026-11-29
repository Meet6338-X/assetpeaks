// Bundles the client into dist/: minified, code-split (maplibre-gl stays in a lazy
// chunk so the shell can paint first), with pre-gzipped siblings for zero-cost serving.
import { rmSync, copyFileSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });

const result = await Bun.build({
  entrypoints: ["client/main.ts"],
  outdir: "dist",
  target: "browser",
  minify: true,
  splitting: true,
  sourcemap: "none",
  external: ["/vendor/*"],
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

copyFileSync("client/index.html", "dist/index.html");

// Serve maplibre-gl's own prebuilt ESM + worker unmodified: rebundling breaks its
// worker bootstrap (import.meta.url resolution), so it stays a vendor asset.
import { mkdirSync } from "node:fs";
mkdirSync("dist/vendor", { recursive: true });
for (const f of ["maplibre-gl.mjs", "maplibre-gl-worker.mjs", "maplibre-gl.css"]) {
  copyFileSync(`node_modules/maplibre-gl/dist/${f}`, `dist/vendor/${f}`);
}

// Pre-compress everything so the server never pays runtime compression cost.
for await (const file of new Bun.Glob("dist/**/*").scan()) {
  if (file.endsWith(".gz")) continue;
  const bytes = await Bun.file(file).arrayBuffer();
  await Bun.write(file + ".gz", Bun.gzipSync(new Uint8Array(bytes)));
}

for (const out of result.outputs) {
  console.log(`${out.path}  ${(out.size / 1024).toFixed(1)} KB`);
}
console.log("build ok");
