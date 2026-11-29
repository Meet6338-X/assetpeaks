import type { DealLabel, MarketSnapshot, ScoredArea, ScoredProperty } from "../src/shared/types";

type Maplibre = typeof import("maplibre-gl");
// Prebuilt vendor module (served unmodified — see scripts/build.ts). Non-literal
// specifier keeps bundlers/typecheckers out of a runtime URL import.
const MAPLIBRE_URL = "/vendor/maplibre-gl.mjs";

// --- helpers ---------------------------------------------------------------
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const fmtINR = (n: number) =>
  n >= 1e7 ? `₹${(n / 1e7).toFixed(2).replace(/\.00$/, "")} Cr` : `₹${(n / 1e5).toFixed(1).replace(/\.0$/, "")} L`;

const DEAL_COLOR: Record<DealLabel, string> = { "great-deal": "#22c55e", fair: "#f59e0b", overpriced: "#ef4444" };
const DEAL_TEXT: Record<DealLabel, string> = { "great-deal": "Great deal", fair: "Fair price", overpriced: "Overpriced" };
const TYPE_TEXT: Record<string, string> = { apartment: "Apartment", villa: "Villa", plot: "Plot", penthouse: "Penthouse" };

const scoreColor = (s: number) => (s >= 70 ? "var(--great)" : s >= 45 ? "var(--fair)" : "var(--over)");

const bar = (label: string, val: number, max = 100) => `
  <div class="brow">
    <span class="lbl">${label}</span>
    <span class="bar"><i style="width:${Math.round((val / max) * 100)}%"></i></span>
    <span class="val">${Math.round(val)}</span>
  </div>`;

const ring = (score: number) => {
  const r = 18;
  const c = 2 * Math.PI * r;
  return `<div class="score">
    <svg viewBox="0 0 44 44">
      <circle class="track" cx="22" cy="22" r="${r}" fill="none" stroke-width="4"/>
      <circle cx="22" cy="22" r="${r}" fill="none" stroke="${scoreColor(score)}" stroke-width="4"
        stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - score / 100)}" stroke-linecap="round"/>
    </svg>
    <span class="num">${score}</span>
  </div>`;
};

const dealBadge = (p: ScoredProperty) =>
  `<span class="badge badge-${p.dealLabel}">${DEAL_TEXT[p.dealLabel]} · ${p.pctVsMedian > 0 ? "+" : ""}${p.pctVsMedian}%</span>`;

// --- boot -------------------------------------------------------------------
// Listings render first and independently of the 3D map: if WebGL is
// unavailable, buyers can still browse areas, scores and prices in the sidebar.
async function boot() {
  const snap = (await fetch("/api/snapshot").then((r) => r.json())) as MarketSnapshot;

  if (snap.sampleData) $("sampleChip").classList.add("on");
  $("cityChip").textContent = snap.city;

  // --- state ---------------------------------------------------------------
  const byArea = new Map<string, ScoredProperty[]>();
  for (const p of snap.properties) {
    const arr = byArea.get(p.areaId) ?? [];
    arr.push(p);
    byArea.set(p.areaId, arr);
  }
  const areaById = new Map(snap.areas.map((a) => [a.id, a]));
  const propById = new Map(snap.properties.map((p) => [p.id, p]));
  const markerEls = new Map<string, import("maplibre-gl").Marker>();
  let popup: import("maplibre-gl").Popup | null = null;
  let activeArea: string | null = null;
  // Property chosen before the map module finishes loading; replayed once it's up.
  let pendingProp: string | null = null;
  let map: import("maplibre-gl").Map | null = null;
  let maplibregl: Maplibre | null = null;
  let is3D = true;

  const narrow = () => matchMedia("(max-width: 900px)").matches;
  const pitchFor = (base: number) => (is3D ? base : 0);
  const flyHome = () => map?.flyTo({ center: [72.5714, 23.0225], zoom: 11.3, pitch: pitchFor(55), bearing: -15, duration: 1200 });

  // On phones the sidebar overlays the map; it can slide away to reveal popups.
  const asideEl = document.querySelector("aside")!;
  const peekEl = $("peek") as unknown as HTMLButtonElement;
  const setSidebar = (open: boolean) => {
    asideEl.classList.toggle("hidden", !open);
    peekEl.style.display = narrow() && !open ? "block" : "none";
  };
  peekEl.addEventListener("click", () => setSidebar(true));
  window.addEventListener("resize", () => {
    if (!narrow()) setSidebar(true);
    else peekEl.style.display = asideEl.classList.contains("hidden") ? "block" : "none";
  });

  // --- sidebar: area ranking ------------------------------------------------
  const sorted = [...snap.areas].sort((a, b) => b.investmentScore - a.investmentScore);
  $("areas").innerHTML = sorted
    .map(
      (a) => `
    <button type="button" class="acard" data-area="${a.id}">
      <div class="row1">
        <div>
          <div class="name">${a.name}</div>
          <div class="med">median ₹${a.stats.medianPricePerSqft.toLocaleString("en-IN")}/sqft · ${(a.stats.priceCagr5y * 100).toFixed(1)}%/yr</div>
        </div>
        ${ring(a.investmentScore)}
      </div>
      <div class="row2">
        <span class="bar green"><i style="width:${a.locationScore}%"></i></span>
        <span style="color:var(--dim);font-size:12px">location ${a.locationScore}</span>
      </div>
    </button>`,
    )
    .join("");

  document.querySelectorAll<HTMLElement>(".acard").forEach((el) =>
    el.addEventListener("click", () => selectArea(el.dataset.area!)),
  );

  // --- detail panel ----------------------------------------------------------
  const detail = $("detail");
  const areasList = $("areas");

  function showDetail(html: string) {
    detail.innerHTML = `<button class="back">← all areas</button>` + html;
    detail.classList.add("on");
    areasList.style.display = "none";
    detail.querySelector(".back")!.addEventListener("click", () => {
      detail.classList.remove("on");
      areasList.style.display = "";
      document.querySelectorAll(".acard").forEach((x) => x.classList.remove("active"));
      markerEls.forEach((m) => m.getElement().classList.remove("active"));
      popup?.remove();
      activeArea = null;
      pendingProp = null;
      setSidebar(true);
      flyHome();
    });
  }

  function selectArea(id: string) {
    const a = areaById.get(id);
    if (!a) return;
    activeArea = id;
    pendingProp = null;
    setSidebar(true);
    document.querySelectorAll<HTMLElement>(".acard").forEach((x) => x.classList.toggle("active", x.dataset.area === id));
    map?.flyTo({ center: [a.lng, a.lat], zoom: 14.1, pitch: pitchFor(60), bearing: -20, duration: 1400 });
    const s = a.stats;
    const props = byArea.get(id) ?? [];
    showDetail(`
      <div class="dtitle">${a.name}</div>
      <div class="dsub">${a.city} · ${props.length} listed propert${props.length === 1 ? "y" : "ies"}</div>
      <div class="brow"><span class="lbl">Investment</span><span class="bar"><i style="width:${a.investmentScore}%"></i></span><span class="val">${a.investmentScore}</span></div>
      <div class="brow"><span class="lbl">Location</span><span class="bar green"><i style="width:${a.locationScore}%"></i></span><span class="val">${a.locationScore}</span></div>
      <div class="dgrid">
        <div class="dstat"><div class="k">Median price</div><div class="v">₹${s.medianPricePerSqft.toLocaleString("en-IN")}/sqft</div></div>
        <div class="dstat"><div class="k">5y growth</div><div class="v">${(s.priceCagr5y * 100).toFixed(1)}%/yr</div></div>
        <div class="dstat"><div class="k">Rent yield</div><div class="v">${(s.grossRentYield * 100).toFixed(1)}%</div></div>
        <div class="dstat"><div class="k">Days to sell</div><div class="v">${s.daysOnMarket}</div></div>
      </div>
      <h2>Investment breakdown</h2>
      ${bar("Price growth", a.breakdown.cagr)}
      ${bar("Rent yield", a.breakdown.rentYield)}
      ${bar("Infrastructure", a.breakdown.infra)}
      ${bar("Liquidity", a.breakdown.liquidity)}
      ${bar("Supply risk", 100 - a.breakdown.supplyRisk)}
      <h2>Why this area</h2>
      <ul class="hl">${a.highlights.map((h) => `<li>${h}</li>`).join("")}</ul>
      <div class="plist">
        <h2>Properties</h2>
        ${props
          .map(
            (p) => `
        <button type="button" class="pcard" data-prop="${p.id}">
          <div>
            <div class="pn">${p.name}</div>
            <div class="pm">${TYPE_TEXT[p.type]}${p.bhk ? ` · ${p.bhk} BHK` : ""} · ${p.carpetSqft.toLocaleString("en-IN")} sqft</div>
            ${dealBadge(p)}
          </div>
          <div class="pp">${fmtINR(p.priceInr)}<div class="pm">₹${p.pricePerSqft.toLocaleString("en-IN")}/sqft</div></div>
        </button>`,
          )
          .join("")}
      </div>`);
    detail.querySelectorAll<HTMLElement>(".pcard").forEach((el) =>
      el.addEventListener("click", () => selectProperty(el.dataset.prop!, true)),
    );
  }

  function selectProperty(id: string, alreadyInArea = false) {
    const p = propById.get(id);
    if (!p) return;
    const a = areaById.get(p.areaId);
    if (!alreadyInArea && activeArea !== p.areaId) selectArea(p.areaId);
    markerEls.forEach((m) => m.getElement().classList.remove("active"));
    markerEls.get(id)?.getElement().classList.add("active");
    if (!map || !maplibregl) {
      pendingProp = id;
      return;
    }
    pendingProp = null;
    // On phones the sidebar overlays the map: slide it away so the popup is visible.
    if (narrow()) setSidebar(false);
    popup?.remove();
    popup = new maplibregl.Popup({ closeButton: false, offset: 14, maxWidth: "300px" })
      .setLngLat([p.lng, p.lat])
      .setHTML(`
        <div class="pop">
          <h3>${p.name}</h3>
          <div class="pm">${TYPE_TEXT[p.type]}${p.bhk ? ` · ${p.bhk} BHK` : ""} · ${p.carpetSqft.toLocaleString("en-IN")} sqft · ${p.status === "ready" ? "Ready to move" : "Under construction"}</div>
          <div class="pp">${fmtINR(p.priceInr)} <span class="pm">· ₹${p.pricePerSqft.toLocaleString("en-IN")}/sqft</span></div>
          <div class="pm">${a?.name ?? ""} median ₹${p.areaMedianPerSqft.toLocaleString("en-IN")}/sqft (${p.pctVsMedian > 0 ? "+" : ""}${p.pctVsMedian}%)</div>
          ${dealBadge(p)}
          <div class="pm" style="margin-top:6px">${p.builder}${p.reraId ? ` · ${p.reraId}` : ""}</div>
        </div>`)
      .addTo(map);
    map.flyTo({ center: [p.lng, p.lat], zoom: Math.max(map.getZoom(), 15.2), pitch: pitchFor(62), duration: 1200 });
  }

  // --- search ------------------------------------------------------------------
  const searchEl = $("search") as unknown as HTMLInputElement;
  const resultsEl = $("searchResults");
  searchEl.addEventListener("input", () => {
    const q = searchEl.value.trim().toLowerCase();
    if (q.length < 2) {
      resultsEl.style.display = "none";
      return;
    }
    const hits = [
      ...snap.areas.filter((a) => a.name.toLowerCase().includes(q)).map((a) => ({ kind: "area" as const, id: a.id, label: a.name, sub: `${a.city} · investment ${a.investmentScore}` })),
      ...snap.properties.filter((p) => p.name.toLowerCase().includes(q)).map((p) => ({ kind: "prop" as const, id: p.id, label: p.name, sub: `${areaById.get(p.areaId)?.name ?? ""} · ${fmtINR(p.priceInr)}` })),
    ].slice(0, 8);
    resultsEl.innerHTML = hits.length
      ? hits.map((h) => `<button data-kind="${h.kind}" data-id="${h.id}">${h.label}<small>${h.sub}</small></button>`).join("")
      : `<button disabled><small>no matches</small></button>`;
    resultsEl.style.display = "block";
    resultsEl.querySelectorAll<HTMLButtonElement>("button[data-id]").forEach((b) =>
      b.addEventListener("click", () => {
        resultsEl.style.display = "none";
        searchEl.value = "";
        if (b.dataset.kind === "area") selectArea(b.dataset.id!);
        else selectProperty(b.dataset.id!);
      }),
    );
  });
  document.addEventListener("click", (e) => {
    if (!resultsEl.contains(e.target as Node) && e.target !== searchEl) resultsEl.style.display = "none";
  });

  // --- 3D map ---------------------------------------------------------------
  // Everything below needs WebGL. If it fails, the sidebar/search above still work.
  try {
    maplibregl = (await import(MAPLIBRE_URL)) as Maplibre;

    // Attach lazily so maplibre's structural CSS never blocks first paint.
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "/vendor/maplibre-gl.css";
    document.head.appendChild(css);

    map = new maplibregl.Map({
      container: "map",
      style: "https://tiles.openfreemap.org/styles/bright",
      center: [72.5714, 23.0225],
      zoom: 11.3,
      pitch: 55,
      bearing: -15,
      attributionControl: { compact: true },
      canvasContextAttributes: { antialias: true },
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
    map.once("idle", () => $("mapveil").classList.add("off"));
    map.on("click", () => {
      popup?.remove();
      markerEls.forEach((m) => m.getElement().classList.remove("active"));
    });

    // Real 3D buildings from OpenStreetMap heights (roads/transit come with the base style).
    map.on("load", () => {
      if (!map) return;
      const layers = map.getStyle().layers;
      let labelLayerId: string | undefined;
      for (const l of layers) {
        if (l.type === "symbol" && l.layout?.["text-field"]) {
          labelLayerId = l.id;
          break;
        }
      }
      map.addSource("openfreemap", { url: "https://tiles.openfreemap.org/planet", type: "vector" });
      map.addLayer(
        {
          id: "3d-buildings",
          source: "openfreemap",
          "source-layer": "building",
          type: "fill-extrusion",
          minzoom: 14,
          filter: ["!=", ["get", "hide_3d"], true],
          paint: {
            "fill-extrusion-color": [
              "interpolate", ["linear"], ["get", "render_height"],
              0, "#9db4c8", 40, "#7d9bbd", 100, "#5b7fa8", 200, "#3f6390",
            ],
            "fill-extrusion-height": ["interpolate", ["linear"], ["zoom"], 14, 0, 15.5, ["get", "render_height"]],
            "fill-extrusion-base": ["interpolate", ["linear"], ["zoom"], 14, 0, 15.5, ["get", "render_min_height"]],
            "fill-extrusion-opacity": 0.92,
          },
        },
        labelLayerId,
      );
    });

    // --- markers -------------------------------------------------------------
    for (const p of snap.properties) {
      const el = document.createElement("div");
      el.className = "mk";
      el.innerHTML = `<i class="dot" style="background:${DEAL_COLOR[p.dealLabel]}"></i>${fmtINR(p.priceInr)}`;
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        selectProperty(p.id);
      });
      const marker = new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([p.lng, p.lat]).addTo(map);
      markerEls.set(p.id, marker);
    }

    // Replay whatever the buyer selected while the map module was loading.
    if (pendingProp) {
      selectProperty(pendingProp, true);
    } else if (activeArea) {
      const a = areaById.get(activeArea);
      if (a) map.flyTo({ center: [a.lng, a.lat], zoom: 14.1, pitch: pitchFor(60), bearing: -20, duration: 1400 });
    }

    // --- 3D toggle -------------------------------------------------------------
    const tgl = $("toggle3d") as unknown as HTMLButtonElement;
    tgl.addEventListener("click", () => {
      is3D = !tgl.classList.contains("on");
      tgl.classList.toggle("on", is3D);
      tgl.textContent = is3D ? "3D" : "2D";
      map?.easeTo({ pitch: pitchFor(55), duration: 700 });
      if (map?.getLayer("3d-buildings")) map.setLayoutProperty("3d-buildings", "visibility", is3D ? "visible" : "none");
    });
  } catch (err) {
    console.error(err);
    $("mapveil").textContent = "3D map unavailable on this device — browse areas and prices on the left";
    ($("toggle3d") as unknown as HTMLButtonElement).style.display = "none";
  }
}

boot().catch((err) => {
  console.error(err);
  const veil = document.getElementById("mapveil");
  if (veil) veil.textContent = "failed to load — check console";
});
