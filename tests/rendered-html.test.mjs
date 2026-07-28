import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";

const expectedSha256 =
  "39b159938c12f69915fd72b4264e6c4bb5b3611ae60b641d19d3a4543394ea5a";
const visualizationUrl = new URL(
  "../public/japan-daily-map.html",
  import.meta.url,
);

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

test("serves the supplied visualization unchanged at the site root", async () => {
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
  assert.match(html, /<iframe[^>]+sandbox=["']allow-scripts["']/i);
  assert.equal((html.match(/<iframe\b/gi) ?? []).length, 1);
});
