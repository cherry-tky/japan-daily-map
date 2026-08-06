import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";

const expectedSha256 =
  "93e08326f3466c44a84f7d192dd82a5eef353f6c35308948dbdc4fc925b9f9c7";
const visualizationUrl = new URL(
  "../public/japan-daily-map.html",
  import.meta.url,
);
const removedAlternativeUrls = [1, 2, 3].map(
  (index) => new URL(`../public/japan-alternative-${index}.html`, import.meta.url),
);

function decodeDataSrcdoc(html) {
  const match = html.match(/data-srcdoc="([\s\S]*?)"><\/iframe>/i);
  assert.ok(match, "expected a data-srcdoc visualization");
  return match[1]
    .replaceAll("&quot;", '"')
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
}

function parseTransportSegments(srcdoc) {
  const match = srcdoc.match(
    /const transportSegments = (\[[\s\S]*?\]);\n  const categoryLabel/,
  );
  assert.ok(match, "expected transport segment data");
  return Function(`return ${match[1]}`)();
}

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  const visualization = await readFile(visualizationUrl);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async (request) => {
          const url = new URL(request.url);
          assert.equal(url.pathname, "/japan-daily-map.html");
          return new Response(visualization, {
            headers: { "content-type": "text/html; charset=utf-8" },
          });
        },
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("serves the interactive visualization unchanged at the site root", async () => {
  const response = await render();
  const body = Buffer.from(await response.arrayBuffer());
  const sha256 = createHash("sha256").update(body).digest("hex");

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  assert.equal(sha256, expectedSha256);
});

test("keeps the supplied CSP and sandboxed iframe", async () => {
  const html = await readFile(visualizationUrl, "utf8");

  assert.match(
    html,
    /<meta[^>]+http-equiv=["']Content-Security-Policy["'][^>]*>/i,
  );
  assert.match(
    html,
    /<iframe[^>]+sandbox=["']allow-scripts allow-popups allow-popups-to-escape-sandbox["']/i,
  );
  assert.equal((html.match(/<iframe\b/gi) ?? []).length, 1);
  assert.match(html, /rel="icon"[^>]+href="\.\/favicon\.ico"/);
  assert.match(html, /rel="shortcut icon"[^>]+href="\.\/favicon\.ico"/);
  assert.match(html, /rel="icon"[^>]+sizes="32x32"[^>]+href="\.\/favicon-32x32\.png"/);
  assert.match(html, /rel="icon"[^>]+sizes="16x16"[^>]+href="\.\/favicon-16x16\.png"/);
  assert.match(html, /rel="apple-touch-icon"[^>]+sizes="180x180"[^>]+href="\.\/apple-touch-icon-180x180\.png"/);
  assert.match(html, /rel="apple-touch-icon"[^>]+sizes="167x167"[^>]+href="\.\/apple-touch-icon-167x167\.png"/);
  assert.match(html, /rel="apple-touch-icon"[^>]+sizes="152x152"[^>]+href="\.\/apple-touch-icon-152x152\.png"/);
  assert.match(html, /rel="manifest" href="\.\/site\.webmanifest"/);
});

test("includes valid drag and zoom controls in the sandboxed map", async () => {
  const html = await readFile(visualizationUrl, "utf8");
  const srcdoc = decodeDataSrcdoc(html);

  assert.match(srcdoc, /data-map-action="zoom-in"/);
  assert.match(srcdoc, /data-map-action="zoom-out"/);
  assert.match(srcdoc, /data-map-action="reset"/);
  assert.match(srcdoc, /addEventListener\("wheel"/);
  assert.match(srcdoc, /addEventListener\("pointerdown"/);
  assert.match(srcdoc, /class: "map-viewport"/);
  assert.match(srcdoc, /const maxZoom = 14/);
  assert.match(srcdoc, /event\.deltaY \* 0\.0023/);
  assert.match(srcdoc, /Math\.pow\(zoomScale, -1\.18\)/);
  assert.match(srcdoc, /Math\.pow\(zoomScale, -0\.94\)/);
  assert.match(srcdoc, /const labelTransform = `scale/);
  assert.match(srcdoc, /class: "marker-visual"/);
  assert.match(srcdoc, /class: "label-visual"/);

  const scripts = [...srcdoc.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
  for (const [, script] of scripts) {
    if (script.trim()) {
      Function(`return (async () => {\n${script}\n});`);
    }
  }
});

test("uses a full-screen map with expandable city bubbles", async () => {
  const html = await readFile(visualizationUrl, "utf8");
  const srcdoc = decodeDataSrcdoc(html);

  assert.match(html, /iframe\{[^}]*width:100%;height:100vh/);
  assert.match(srcdoc, /class="city-sidebar"/);
  assert.match(srcdoc, /class="city-bubble-list city-route-rail"/);
  assert.match(srcdoc, /class="map-stage"/);
  assert.match(srcdoc, /grid-template-columns:\s*minmax\(330px, 420px\)/);
  assert.match(srcdoc, /function buildCityBubbles\(\)/);
  assert.match(srcdoc, /function stopDateLabel\(stop\)/);
  assert.match(srcdoc, /function formatStopMeta\(stop\)/);
  assert.match(srcdoc, /const displayMeta = formatStopMeta\(stop\)/);
  assert.match(srcdoc, /2026/);
  assert.match(srcdoc, /function focusMapOnStop\(stop\)/);
  assert.match(srcdoc, /Math\.max\(zoomScale, 7\)/);
  assert.match(srcdoc, /panX = mapWidth \/ 2 - point\.x \* zoomScale/);
  assert.match(srcdoc, /panY = mapHeight \/ 2 - point\.y \* zoomScale/);
  assert.match(srcdoc, /function cancelMapAnimation\(\)/);
  assert.match(srcdoc, /function easeInOutCubic\(value\)/);
  assert.match(srcdoc, /prefers-reduced-motion: reduce/);
  assert.match(srcdoc, /const cruiseZoom = normalizedDistance > 0\.16/);
  assert.match(srcdoc, /const duration = Math\.min\(1450, 720 \+ normalizedDistance \* 620\)/);
  assert.match(srcdoc, /mapAnimationFrame = requestAnimationFrame\(animate\)/);
  assert.match(srcdoc, /cancelMapAnimation\(\);[\s\S]*?activePointers\.set/);
  assert.match(srcdoc, /focusMapOnStop\(stop\)/);
  assert.match(srcdoc, /const itineraryStops = \[\.\.\.stops\]\.sort/);
  assert.match(srcdoc, /Math\.min\(\.\.\.a\.dayIds\) - Math\.min\(\.\.\.b\.dayIds\)/);
  assert.match(srcdoc, /aria-controls/);
  assert.match(srcdoc, /toggleBubble && expandedId === stop\.id \? null : stop\.id/);
  assert.match(srcdoc, /const isClosing = expandedId === stop\.id/);
  assert.match(srcdoc, /if \(!isClosing\) \{[\s\S]*?focusMapOnStop\(stop\)/);
  assert.doesNotMatch(srcdoc, /radial-gradient\(circle at 70% 20%/);
  assert.doesNotMatch(srcdoc, /drop-shadow\(/);
  assert.match(srcdoc, /--trip-map: #252c31/);
  assert.match(srcdoc, /--trip-terracotta: #cd8b69/);
  assert.match(srcdoc, /--trip-sidebar: #6373eb/);
  assert.match(srcdoc, /background: linear-gradient\(180deg, #7480f2 0%, #5d6ee7 100%\)/);
  assert.match(srcdoc, /\.city-route-rail::before/);
  assert.match(srcdoc, /\.city-route-rail \.city-bubble-detail \{[\s\S]*?margin: 0 0 0\.5rem 2\.78rem/);
  assert.match(srcdoc, /\.city-route-rail \.city-bubble \{[\s\S]*?background: transparent/);
  assert.match(srcdoc, /\.city-route-rail \.daily-schedule \{[\s\S]*?display: grid/);
  assert.match(srcdoc, /\.city-route-rail \.day-row\.is-current-day \{[\s\S]*?background: #f7f8ff/);
  assert.match(srcdoc, /\.city-route-rail \.day-heading \{[\s\S]*?grid-template-columns: auto minmax\(0, 1fr\)/);
  assert.match(srcdoc, /border-radius: 16px/);
  assert.match(srcdoc, /background: #fbfcfe/);
  assert.match(srcdoc, /rgba\(255, 255, 255, 0\.24\)/);
  assert.match(srcdoc, /background: var\(--trip-panel\)/);
  assert.match(srcdoc, /stroke: var\(--trip-blue\)/);
  assert.match(srcdoc, /class: "map-legend-panel"/);
  assert.match(srcdoc, /countries\/countries-10m/);
  assert.match(srcdoc, /\.country \{[\s\S]*?vector-effect: non-scaling-stroke/);
  assert.match(srcdoc, /const mapCoordinatesForStop = \(stop\) => stop\.mapCoordinates \|\| stop\.coordinates/);
  assert.match(srcdoc, /const mapCoordinatesForSegment = \(segment\) => segment\.mapCoordinates \|\| segment\.coordinates/);
  assert.match(srcdoc, /id: "hong-kong",[\s\S]*?mapCoordinates: \[114\.15820, 22\.28480\]/);
  assert.match(srcdoc, /id: "uno",[\s\S]*?coordinates: \[133\.95390, 34\.49178\],[\s\S]*?dx: -14/);
  assert.match(srcdoc, /id: "naoshima",[\s\S]*?coordinates: \[133\.97408, 34\.45697\],[\s\S]*?dx: 12,[\s\S]*?dy: 22/);
  assert.match(srcdoc, /id: "teshima",[\s\S]*?coordinates: \[134\.06090, 34\.48970\],[\s\S]*?dx: 14,[\s\S]*?dy: -12/);
  assert.match(srcdoc, /id: "odawara-kyoto",[\s\S]*?\[139\.07770, 35\.10390\][\s\S]*?\[137\.06080, 34\.96890\]/);
  assert.match(srcdoc, /id: "narita-odawara",[\s\S]*?\[140\.02010, 35\.69170\][\s\S]*?\[139\.81430, 35\.69670\]/);
  assert.match(srcdoc, /id: "kyoto-uno",[\s\S]*?\[134\.47330, 34\.81830\][\s\S]*?\[133\.95390, 34\.49178\]/);
  assert.match(srcdoc, /id: "uno-naoshima",[\s\S]*?\[133\.95390, 34\.49178\][\s\S]*?\[133\.97408, 34\.45697\]/);
  assert.match(srcdoc, /id: "naoshima-teshima",[\s\S]*?\[133\.97408, 34\.45697\][\s\S]*?\[134\.06090, 34\.48970\]/);
  assert.match(srcdoc, /id: "kanazawa-tokyo",[\s\S]*?\[137\.27800, 36\.72000\][\s\S]*?\[137\.47800, 36\.85300\][\s\S]*?\[138\.14000, 37\.10000\]/);
  assert.match(srcdoc, /id: "tokyo-narita",[\s\S]*?\[139\.81430, 35\.69670\][\s\S]*?\[140\.02010, 35\.69170\][\s\S]*?\[140\.22580, 35\.70970\]/);
});

test("adds a city-checkpoint progress bar driven by the travel day", async () => {
  const html = await readFile(visualizationUrl, "utf8");
  const srcdoc = decodeDataSrcdoc(html);

  assert.match(srcdoc, /class="trip-progress"/);
  assert.match(srcdoc, /class="sidebar-order-switch"/);
  assert.match(srcdoc, /data-sidebar-order="cities"/);
  assert.match(srcdoc, /data-sidebar-order="days"/);
  assert.match(srcdoc, /aria-label="Ordre du menu"/);
  assert.match(srcdoc, /role="progressbar"/);
  assert.match(srcdoc, /data-progress-action="previous"/);
  assert.match(srcdoc, /data-progress-action="next"/);
  assert.match(srcdoc, /id="japan-trip-progress-checkpoints"/);
  assert.match(srcdoc, /function buildProgressTimeline\(\)/);
  assert.match(srcdoc, /function setCurrentDay\(dayId, options = \{\}\)/);
  assert.match(srcdoc, /function stepProgressDay\(delta\)/);
  assert.match(srcdoc, /currentIndex \+ delta/);
  assert.match(srcdoc, /previousProgressButton\.addEventListener\("click", \(\) => stepProgressDay\(-1\)\)/);
  assert.match(srcdoc, /nextProgressButton\.addEventListener\("click", \(\) => stepProgressDay\(1\)\)/);
  assert.match(srcdoc, /document\.addEventListener\("keydown"/);
  assert.match(srcdoc, /\{ capture: true \}/);
  assert.match(srcdoc, /data\?\.type !== "japan-step-progress-day"/);
  assert.match(srcdoc, /event\.source !== globalThis\.parent/);
  assert.match(html, /frame\.contentWindow\?\.postMessage\(\{ type: "japan-step-progress-day", delta \}/);
  assert.match(srcdoc, /event\.key === "ArrowLeft"/);
  assert.match(srcdoc, /event\.key === "ArrowRight"/);
  assert.doesNotMatch(srcdoc, /panX \+= panStep/);
  assert.doesNotMatch(srcdoc, /panX -= panStep/);
  assert.match(srcdoc, /function progressPercent\(dayId\)/);
  assert.match(srcdoc, /progressFill\.style\.width = `\$\{percent\}%`/);
  assert.match(srcdoc, /progressFill\.setAttribute\("aria-valuenow", String\(day\.id\)\)/);
  assert.match(srcdoc, /stop\.category === "base" && stop\.order/);
  assert.match(srcdoc, /key: "hong-kong-return"/);
  assert.match(srcdoc, /classList\.toggle\("is-reached"/);
  assert.match(srcdoc, /classList\.toggle\("is-current"/);
  assert.match(srcdoc, /row\.classList\.toggle\("is-current-day"/);
  assert.match(srcdoc, /function buildDayOrderList\(\)/);
  assert.match(srcdoc, /function setSidebarOrder\(nextOrder\)/);
  assert.match(srcdoc, /cityBubbleList\.classList\.add\("is-day-order"\)/);
  assert.match(srcdoc, /cityBubbleList\.classList\.add\("city-route-rail"\)/);
  assert.match(srcdoc, /renderSchedule\(\{ dayIds: \[day\.id\] \}, schedule\)/);
  assert.match(srcdoc, /classList\.toggle\("is-current-day", Number\(item\.dataset\.dayId\) === day\.id\)/);
  assert.match(srcdoc, /button\.addEventListener\("click", \(\) => setSidebarOrder\(button\.dataset\.sidebarOrder\)\)/);
  assert.match(srcdoc, /updateProgressTimeline\(\{ scrollDay: true \}\)/);
  assert.match(srcdoc, /\.sidebar-order-switch button\.is-active/);
  assert.match(srcdoc, /\.city-bubble-list\.is-day-order::before/);
  assert.match(srcdoc, /\.day-order-item\.is-current-day \.day-order-content/);
  assert.match(srcdoc, /row\.tabIndex = 0/);
  assert.match(srcdoc, /row\.setAttribute\("role", "button"\)/);
  assert.match(srcdoc, /row\.setAttribute\("aria-label", `Sélectionner le jour/);
  assert.match(srcdoc, /row\.addEventListener\("click", selectDay\)/);
  assert.match(srcdoc, /row\.addEventListener\("keydown"/);
  assert.match(srcdoc, /setCurrentDay\(day\.id, \{[\s\S]*?selectCity: true,[\s\S]*?focusMap: true,[\s\S]*?scrollDay: false/);
  assert.match(srcdoc, /\.day-row\.is-current-day \{\s*background:/);
  assert.doesNotMatch(srcdoc, /\.day-row\.is-current-day \{[^}]*margin-inline:/);
  assert.doesNotMatch(srcdoc, /\.day-row\.is-current-day \{[^}]*padding:/);
  assert.match(srcdoc, /\.day-row:hover/);
  assert.match(srcdoc, /\.day-row:focus-visible/);
  assert.match(srcdoc, /function primaryStopForDay\(day\)/);
  assert.match(srcdoc, /function travelStopsForDay\(day\)/);
  assert.match(srcdoc, /function transportSegmentIdsForDay\(day\)/);
  assert.match(srcdoc, /function applyTravelHighlight\(\)/);
  assert.match(srcdoc, /function focusMapOnStops\(stopsToFrame\)/);
  assert.match(srcdoc, /const travelStops = travelStopsForDay\(day\)/);
  assert.match(srcdoc, /highlightedSegmentIds = new Set\(transportSegmentIdsForDay\(day\)\)/);
  assert.match(srcdoc, /focusMapOnStops\(travelStops\)/);
  assert.match(srcdoc, /segmentGroup\.dataset\.segmentId = segment\.id/);
  assert.match(srcdoc, /classList\.toggle\("is-travel-active"/);
  assert.match(srcdoc, /has-travel-highlight/);
  assert.match(srcdoc, /"hong-kong-to-hakone": \["hong-kong-airport-express", "hong-kong-narita-flight", "narita-odawara", "odawara-hakone"\]/);
  assert.match(srcdoc, /"kanazawa-to-tokyo": \["kanazawa-tokyo"\]/);
  assert.match(srcdoc, /mapWidth \* 0\.66 \/ Math\.max\(maxX - minX, 1\)/);
  assert.match(srcdoc, /mapHeight \* 0\.52 \/ Math\.max\(maxY - minY, 1\)/);
  assert.match(srcdoc, /setCurrentDay\(checkpoint\.dayId, \{ selectCity: true, focusMap: true, scrollDay: true \}\)/);
  assert.match(srcdoc, /buildProgressTimeline\(\)/);
  assert.doesNotMatch(srcdoc, /class="day-navigator"/);
  assert.doesNotMatch(srcdoc, /function bookingItemsForDay\(day\)/);
  assert.doesNotMatch(srcdoc, /class="mobile-view-switch"/);
  assert.match(srcdoc, /\.trip-progress \{[\s\S]*?box-shadow: none/);
  assert.match(srcdoc, /\.trip-progress \{[\s\S]*?border: 0;[\s\S]*?background: transparent/);
  assert.match(srcdoc, /\.trip-progress-header button \{[\s\S]*?border: 0;[\s\S]*?border-radius: 999px/);
});

test("turns the phone sidebar into a solid three-position bottom sheet", async () => {
  const html = await readFile(visualizationUrl, "utf8");
  const srcdoc = decodeDataSrcdoc(html);

  assert.match(html, /viewport-fit=cover/);
  assert.match(html, /height:100vh;height:100dvh/);
  assert.match(srcdoc, /data-mobile-sheet-state="normal"/);
  assert.match(srcdoc, /class="mobile-sheet-handle"/);
  assert.match(srcdoc, /aria-controls="japan-daily-map-city-list"/);
  assert.match(srcdoc, /class="mobile-sheet-summary"/);
  assert.match(srcdoc, /class="map-reset-icon"/);
  assert.match(srcdoc, /class="map-reset-label"/);
  assert.match(srcdoc, /aria-label="Recentrer la carte"/);
  assert.match(srcdoc, /data-mobile-progress-action="previous"/);
  assert.match(srcdoc, /data-mobile-progress-action="next"/);
  assert.match(srcdoc, /@media \(max-width: 680px\)/);
  assert.match(srcdoc, /data-mobile-sheet-state="minimized"/);
  assert.match(srcdoc, /data-mobile-sheet-state="expanded"/);
  assert.match(srcdoc, /height: clamp\(360px, 56dvh, 560px\)/);
  assert.match(srcdoc, /height: calc\(92px \+ env\(safe-area-inset-bottom\)\)/);
  assert.match(srcdoc, /overscroll-behavior: contain/);
  assert.match(srcdoc, /-webkit-overflow-scrolling: touch/);
  assert.match(srcdoc, /background: #6373eb/);
  assert.match(srcdoc, /touch-action: none/);
  assert.match(srcdoc, /\.map-toolbar \[data-map-action="zoom-out"\],[\s\S]*?display: none/);
  assert.match(srcdoc, /\.map-reset-icon \{[\s\S]*?display: block/);
  assert.match(srcdoc, /\.map-reset-label \{[\s\S]*?display: none/);
  assert.match(srcdoc, /\.map-legend \{[\s\S]*?display: none/);
  assert.match(srcdoc, /function mobileSheetSnapHeights\(\)/);
  assert.match(srcdoc, /function setMobileSheetState\(nextState\)/);
  assert.match(srcdoc, /function closestMobileSheetState\(height\)/);
  assert.match(srcdoc, /function endMobileSheetGesture\(event\)/);
  assert.match(srcdoc, /const snapOrder = \["minimized", "normal", "expanded"\]/);
  assert.match(srcdoc, /const mobileSheetDragZone = root\.querySelector\("\.mobile-sheet-chrome"\)/);
  assert.match(srcdoc, /mobileSheetDragZone\.addEventListener\("pointerdown"/);
  assert.match(srcdoc, /mobileSheetDragZone\.addEventListener\("pointermove"/);
  assert.match(srcdoc, /verticalDistance < 7 \|\| verticalDistance < horizontalDistance/);
  assert.match(srcdoc, /mobileSheetDragZone\.setPointerCapture\(event\.pointerId\)/);
  assert.match(srcdoc, /globalThis\.addEventListener\("pointerup", endMobileSheetGesture\)/);
  assert.match(srcdoc, /mobileSheetCurrent\.addEventListener\("click"/);
  assert.match(srcdoc, /previousMobileDayButton\.addEventListener\("click", \(\) => stepProgressDay\(-1\)\)/);
  assert.match(srcdoc, /nextMobileDayButton\.addEventListener\("click", \(\) => stepProgressDay\(1\)\)/);
  assert.doesNotMatch(srcdoc, /backdrop-filter:\s*blur/);
});

test("contains the complete 23-day Hong Kong and Japan route", async () => {
  const html = await readFile(visualizationUrl, "utf8");
  const srcdoc = decodeDataSrcdoc(html);

  assert.match(srcdoc, /Hong Kong \+ Japon • 23 jours • 2 voyageurs/);
  assert.equal((srcdoc.match(/\bid: \d+,/g) ?? []).length, 23);
  assert.match(srcdoc, /Bruxelles → Hong Kong — CX294/);
  assert.match(srcdoc, /Hong Kong → Narita → Hakone — CX520/);
  assert.match(srcdoc, /Arrivée tardive à Hakone et installation à l’hôtel/);
  assert.match(srcdoc, /Hôtel comme base pour le musée en plein air/);
  assert.match(srcdoc, /Hakone → Kyoto/);
  assert.match(srcdoc, /Kyoto → Naoshima/);
  assert.match(srcdoc, /Naoshima → Hikone/);
  assert.match(srcdoc, /Hikone → Kaga Onsen/);
  assert.match(srcdoc, /Kanazawa → Tokyo/);
  assert.match(srcdoc, /5 nuits • Jours 17–22/);
  assert.match(srcdoc, /Tokyo → Narita → Hong Kong — CX505/);
  assert.match(srcdoc, /Hong Kong → Bruxelles — CX275/);
  assert.match(srcdoc, /Terminal 2/);
  assert.match(srcdoc, /23 kg/);
  assert.match(srcdoc, /routeIds = \["hkg-airport", "hong-kong"/);
  assert.match(srcdoc, /const transportSegments = \[/);
  assert.match(srcdoc, /id: "narita-odawara"/);
  assert.match(srcdoc, /id: "odawara-kyoto"/);
  assert.match(srcdoc, /id: "kyoto-uno"/);
  assert.match(srcdoc, /id: "uno-hikone"/);
  assert.match(srcdoc, /id: "kanazawa-tokyo"/);
  assert.match(srcdoc, /id: "tokyo-narita"/);
  assert.doesNotMatch(srcdoc, /tokyo-haneda/);
  assert.match(srcdoc, /route-train/);
  assert.match(srcdoc, /route-local/);
  assert.match(srcdoc, /route-ferry/);
  assert.match(srcdoc, /route-flight/);
  assert.match(srcdoc, /transportSegments\.forEach\(\(segment\)/);
  assert.match(srcdoc, /class: "transport-segment"/);
  assert.match(srcdoc, /class: "transport-hit"/);
  assert.match(srcdoc, /segmentGroup\.addEventListener\("pointerenter", activateSegment\)/);
  assert.match(srcdoc, /transportGroup\.classList\.add\("is-hovering"\)/);
  assert.match(srcdoc, /function googleMapsDirectionsUrl\(segment\)/);
  assert.match(srcdoc, /https:\/\/www\.google\.com\/maps\/dir\/\?\$\{parameters\}/);
  assert.match(srcdoc, /api: "1"/);
  assert.match(srcdoc, /parameters\.set\("travelmode", segment\.travelMode\)/);
  assert.match(srcdoc, /globalThis\.open\(googleMapsDirectionsUrl\(segment\), "_blank", "noopener,noreferrer"\)/);
  assert.match(srcdoc, /closest\("\.stop-link, \.transport-segment"\)/);
  assert.equal((srcdoc.match(/destination: "/g) ?? []).length, 14);
  assert.doesNotMatch(srcdoc, /"data-tooltip": segment\.label/);
  assert.doesNotMatch(srcdoc, /tabindex: 0,\s*"aria-label": segment\.label/);
  assert.doesNotMatch(srcdoc, /segmentGroup\.addEventListener\("focus"/);
  assert.doesNotMatch(srcdoc, /const segmentTitle = svgElement\("title"\)/);
  assert.doesNotMatch(srcdoc, /Trajet interactif Hong Kong et Japon/);
  assert.doesNotMatch(html, /Trajet Cassandra/);
  assert.match(srcdoc, /Hong Kong et Japon, jour par jour/);
  assert.doesNotMatch(srcdoc, /coordinates: routeIds\.map/);
  assert.doesNotMatch(srcdoc, /mapName: "4 Osaka"/);
  assert.doesNotMatch(srcdoc, /mapName: "5 Okayama"/);
  assert.doesNotMatch(srcdoc, /Shirakawa-go/);
  assert.doesNotMatch(srcdoc, /Takayama/);
  assert.match(srcdoc, /sideLinks = \[\["naoshima", "teshima"\]\]/);
});

test("keeps every train corridor detailed enough to follow its railway geography", async () => {
  const html = await readFile(visualizationUrl, "utf8");
  const srcdoc = decodeDataSrcdoc(html);
  const trainSegments = parseTransportSegments(srcdoc).filter(
    (segment) => segment.mode === "train",
  );
  const expectedMinimumPoints = new Map([
    ["hong-kong-airport-express", 12],
    ["narita-odawara", 19],
    ["odawara-kyoto", 20],
    ["kyoto-uno", 9],
    ["uno-hikone", 13],
    ["hikone-kaga-station", 7],
    ["kaga-kanazawa", 3],
    ["kanazawa-tokyo", 30],
    ["tokyo-narita", 16],
  ]);

  assert.deepEqual(
    trainSegments.map((segment) => segment.id),
    [...expectedMinimumPoints.keys()],
  );
  for (const segment of trainSegments) {
    assert.ok(
      segment.coordinates.length >= expectedMinimumPoints.get(segment.id),
      `${segment.id} needs more railway waypoints`,
    );
    for (let index = 1; index < segment.coordinates.length; index += 1) {
      const previous = segment.coordinates[index - 1];
      const current = segment.coordinates[index];
      assert.ok(
        Math.hypot(current[0] - previous[0], current[1] - previous[1]) < 0.65,
        `${segment.id} contains an oversized straight-line shortcut`,
      );
    }
  }
});

test("keeps only the current itinerary without a burger switcher", async () => {
  const currentHtml = await readFile(visualizationUrl, "utf8");
  assert.doesNotMatch(currentHtml, /class="route-switcher"/);
  assert.doesNotMatch(currentHtml, /class="menu-icon"/);
  assert.doesNotMatch(currentHtml, /Ouvrir le menu des itinéraires/);
  assert.doesNotMatch(currentHtml, />Plan actuel</);
  assert.doesNotMatch(currentHtml, /data-route="current"/);
  assert.doesNotMatch(currentHtml, /data-route="alternative-/);
  assert.doesNotMatch(currentHtml, /\/japan-alternative-/);
  for (const url of removedAlternativeUrls) {
    await assert.rejects(readFile(url, "utf8"), { code: "ENOENT" });
  }
});
