import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";

const expectedSha256 =
  "c85b74ea06eee56c3ecaa157af9c812493c5cb3b5d6b0589a2d8d43c21df6e88";
const visualizationUrl = new URL(
  "../public/japan-daily-map.html",
  import.meta.url,
);
const alternatives = [
  {
    key: "alternative-1",
    url: new URL("../public/japan-alternative-1.html", import.meta.url),
    heading: "Osaka et six nuits à Tokyo, jour par jour",
    checks: [
      /&quot;id&quot;: &quot;osaka&quot;/,
      /&quot;meta&quot;: &quot;2 nuits • Jours 7–9&quot;/,
      /&quot;meta&quot;: &quot;6 nuits • Jours 16–22&quot;/,
      /&quot;id&quot;: &quot;uno-kaga&quot;/,
    ],
  },
  {
    key: "alternative-2",
    url: new URL("../public/japan-alternative-2.html", import.meta.url),
    heading: "Osaka, Naoshima et Kyoto, jour par jour",
    checks: [
      /&quot;id&quot;: &quot;osaka&quot;/,
      /&quot;meta&quot;: &quot;2 nuits • Jours 11–13&quot;/,
      /&quot;id&quot;: &quot;uno-kyoto&quot;/,
      /&quot;id&quot;: &quot;kyoto-kaga&quot;/,
    ],
  },
  {
    key: "alternative-3",
    url: new URL("../public/japan-alternative-3.html", import.meta.url),
    heading: "Osaka, Hikone et Kanazawa, jour par jour",
    checks: [
      /&quot;id&quot;: &quot;osaka&quot;/,
      /&quot;meta&quot;: &quot;1 nuit • Jours 11–12&quot;/,
      /&quot;meta&quot;: &quot;3 nuits • Jours 14–17&quot;/,
      /&quot;id&quot;: &quot;hikone-kaga-station&quot;/,
    ],
  },
];

function decodeDataSrcdoc(html) {
  const match = html.match(/data-srcdoc="([\s\S]*?)"><\/iframe>/i);
  assert.ok(match, "expected a data-srcdoc visualization");
  return match[1]
    .replaceAll("&quot;", '"')
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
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
  assert.match(srcdoc, /class="city-bubble-list"/);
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
  assert.match(srcdoc, /focusMapOnStop\(stop\)/);
  assert.match(srcdoc, /const itineraryStops = \[\.\.\.stops\]\.sort/);
  assert.match(srcdoc, /Math\.min\(\.\.\.a\.dayIds\) - Math\.min\(\.\.\.b\.dayIds\)/);
  assert.match(srcdoc, /aria-controls/);
  assert.match(srcdoc, /toggleBubble && expandedId === stop\.id \? null : stop\.id/);
  assert.match(srcdoc, /const isClosing = expandedId === stop\.id/);
  assert.match(srcdoc, /if \(!isClosing\) focusMapOnStop\(stop\)/);
  assert.doesNotMatch(srcdoc, /radial-gradient\(circle at 70% 20%/);
  assert.doesNotMatch(srcdoc, /drop-shadow\(/);
  assert.match(srcdoc, /--trip-map: #252c31/);
  assert.match(srcdoc, /--trip-terracotta: #cd8b69/);
  assert.match(srcdoc, /--trip-sidebar: #6373eb/);
  assert.match(srcdoc, /background: linear-gradient\(180deg, #7480f2 0%, #5d6ee7 100%\)/);
  assert.match(srcdoc, /border-radius: 16px/);
  assert.match(srcdoc, /background: #fbfcfe/);
  assert.match(srcdoc, /rgba\(255, 255, 255, 0\.24\)/);
  assert.match(srcdoc, /background: var\(--trip-panel\)/);
  assert.match(srcdoc, /stroke: var\(--trip-blue\)/);
  assert.match(srcdoc, /class: "map-legend-panel"/);
  assert.match(srcdoc, /id: "naoshima",[\s\S]*?dx: 10,[\s\S]*?dy: 26/);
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

test("provides a navigable page for every workbook alternative", async () => {
  const currentHtml = await readFile(visualizationUrl, "utf8");
  for (const route of ["current", ...alternatives.map((item) => item.key)]) {
    assert.match(currentHtml, new RegExp(`data-route="${route}"`));
  }
  assert.match(
    currentHtml,
    /data-route="current" aria-current="page"/,
  );
  assert.match(currentHtml, /class="route-switcher"/);

  for (const alternative of alternatives) {
    const html = await readFile(alternative.url, "utf8");
    const srcdoc = decodeDataSrcdoc(html);
    assert.match(
      html,
      new RegExp(
        `data-route="${alternative.key}" aria-current="page"`,
      ),
    );
    assert.match(srcdoc, new RegExp(alternative.heading));
    assert.match(srcdoc, /"id": 22/);
    assert.match(srcdoc, /"id": 23/);
    assert.match(srcdoc, /const transportSegments = \[/);
    assert.match(
      html,
      /sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"/,
    );
    for (const check of alternative.checks) assert.match(html, check);
  }
});
