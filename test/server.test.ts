import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "../src/server.js";
import { isSponsored } from "../src/sponsored.js";
import { assertSiteUrl, article, countResults, extract, latest, parseResults, resetCache, search } from "../src/site.js";

// Nagemaakte pagina's: dit test de code, niet de echte site.
const pages: Record<string, string> = {
  "/sitemap.xml": `<sitemapindex><sitemap><loc>https://cityguys.nl/sm-1.xml</loc></sitemap></sitemapindex>`,
  "/sm-1.xml": `<urlset>
    <url><loc>https://cityguys.nl/rotterdam/test-cocktailbar</loc><lastmod>2026-01-02</lastmod></url>
    <url><loc>https://cityguys.nl/antwerpen/test-restaurant</loc><lastmod>2026-03-04</lastmod></url>
    <url><loc>https://evil.example/rotterdam</loc></url></urlset>`,
  "/search": `<ol><li><a class="cg-search-result" href="https://cityguys.nl/rotterdam/test-cocktailbar">
    <span class="cg-search-result__body"><span class="cg-search-result__type">
      Artikel </span><span class="cg-search-result__title">Test&shy;bar &amp; co</span>
    <span class="cg-search-result__meta">JP</span></span></a></li></ol><a href="?page=2">Meer</a>`,
  "/rotterdam/test-cocktailbar": `<html><head><meta content="Test &amp; bar" property="og:title"></head>
    <body><nav>menu</nav><article><h1>Kop</h1><script>x()</script><p>Bestel d&#233; negroni.</p></article></body></html>`,
  "/antwerpen/test-restaurant": "<article>Lekker.</article>",
  "/lang": `<article>${"a".repeat(12_000)}${"b".repeat(500)}</article>`,
};
const fake = (async (input: string) => {
  const body = pages[new URL(input).pathname];
  return new Response(body ?? "", { status: body ? 200 : 404 });
}) as unknown as typeof fetch;

async function connect() {
  resetCache();
  const [a, b] = InMemoryTransport.createLinkedPair();
  await createServer(fake).connect(a);
  const client = new Client({ name: "test", version: "1" });
  await client.connect(b);
  return client;
}
const call = async (c: Client, name: string, args: Record<string, unknown>) =>
  (await c.callTool({ name, arguments: args })) as { isError?: boolean; content: { text: string }[] };

test("drie alleen-lezen tools", async () => {
  const { tools } = await (await connect()).listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), ["get_page", "latest_updates", "search_cityguys"]);
  assert.ok(tools.every((t) => t.annotations?.readOnlyHint));
});

test("zoeken, nieuwste en artikel lezen", async () => {
  const c = await connect();
  const found = JSON.parse((await call(c, "search_cityguys", { query: "cocktailbar" })).content[0].text);
  assert.deepEqual(found.results, [
    { title: "Testbar & co", url: "https://cityguys.nl/rotterdam/test-cocktailbar", type: "Artikel", info: "JP" },
  ]);
  assert.equal(found.hasMore, true);
  const latest = JSON.parse((await call(c, "latest_updates", {})).content[0].text);
  assert.equal(latest.length, 2);
  assert.match(latest[0].url, /antwerpen/);
  const read = JSON.parse((await call(c, "get_page", { url: found.results[0].url })).content[0].text);
  assert.equal(read.title, "Test & bar");
  assert.equal(read.text, "Kop\nBestel dé negroni.");
});

test("fragment en nette titel in de zoekresultaten", () => {
  const [r] = parseResults(`<a class="cg-search-result" href="https://cityguys.nl/x"><span class="cg-search-result__title"><mark class="cg-hit">Partner</mark>ships</span>
    <span class="cg-search-result__snippet">Kip &amp;amp; <mark class="cg-hit">bier</mark>.</span></a>`);
  assert.equal(r.title, "Partnerships");
  assert.equal(r.snippet, "Kip & bier.");
});

test("aantal resultaten, per soort", () => {
  const html = "<div>1.875 resultaten: 1.138 artikelen, 1 locatie en 88 events.</div>";
  assert.equal(countResults(html), 1875);
  assert.equal(countResults(html, "article"), 1138);
  assert.equal(countResults(html, "location"), 1);
  assert.equal(countResults(html, "event"), 88);
  assert.equal(countResults("<p>Niks gevonden</p>"), undefined);
});

test("zaken op een pagina met naam en adres", () => {
  const html = `<nav><a href="/locations/menu">Menu</a></nav><main>
    <a href="https://cityguys.nl/locations/bar"> Meer over deze plek<span class="visuallyhidden">: Bar &amp; co</span></a>
    <a href="/locations/bar">nog een keer</a><a href="https://evil.example/locations/x">X</a>
    <a href="/locations/cafe"><span class="cg-location-sticker__icon"><svg></svg></span> <span>Café</span></a></main>`;
  assert.deepEqual(extract(html, "https://cityguys.nl/x").venues, [
    { name: "Bar & co", url: "https://cityguys.nl/locations/bar" },
    { name: "Café", url: "https://cityguys.nl/locations/cafe" },
  ]);
  assert.equal(extract(html, "https://cityguys.nl/x", 12_000).venues, undefined);
});

test("startdatum bij events in de zoekresultaten", () => {
  const [event, zaak] = parseResults(`<a class="cg-search-result" href="https://cityguys.nl/events/test">
    <time class="cg-search-result__date" datetime="2023-11-24"><span class="cg-search-result__day">24</span></time>
    <span class="cg-search-result__title">Test</span></a>
    <a class="cg-search-result" href="https://cityguys.nl/locations/test"><span class="cg-search-result__title">Bar</span></a>`);
  assert.equal(event.date, "2023-11-24");
  assert.equal(zaak.date, undefined);
});

test("niets buiten cityguys.nl, ook niet via redirect", async () => {
  for (const url of ["https://evil.example/x", "http://cityguys.nl/x", "//evil.example/x", "https://cityguys.nl.evil.example/"]) {
    assert.throws(() => assertSiteUrl(url));
  }
  const redirect = (async () =>
    new Response(null, { status: 302, headers: { location: "https://evil.example/" } })) as unknown as typeof fetch;
  await assert.rejects(article("/x", redirect), /cityguys/);
  assert.equal((await call(await connect(), "get_page", { url: "https://evil.example/" })).isError, true);
});

test("pagina's een uur bewaren, zoekopdrachten niet", async (t) => {
  t.mock.timers.enable({ apis: ["Date"] });
  resetCache();
  let calls = 0;
  const counting = (async () => { calls++; return new Response("<article>Hoi</article>"); }) as unknown as typeof fetch;
  await article("/a", counting);
  assert.equal((await article("/a", counting)).text, "Hoi");
  assert.equal(calls, 1);
  t.mock.timers.tick(3_600_000);
  await article("/a", counting);
  assert.equal(calls, 2);
  await search("geheim", {}, counting);
  await search("geheim", {}, counting);
  assert.equal(calls, 4);
});

test("oudste pagina's vervallen als de cache vol is", async () => {
  resetCache();
  let calls = 0;
  const counting = (async () => { calls++; return new Response("<article>Hoi</article>"); }) as unknown as typeof fetch;
  for (let i = 0; i <= 200; i++) await article(`/p${i}`, counting);
  await article("/p200", counting);
  assert.equal(calls, 201);
  await article("/p0", counting);
  assert.equal(calls, 202);
});

test("duidelijke fout als cityguys.nl te traag is", async () => {
  resetCache();
  let signal: unknown;
  const slow = (async (_: string, init: RequestInit) => {
    signal = init.signal;
    throw new DOMException("timeout", "TimeoutError");
  }) as unknown as typeof fetch;
  await assert.rejects(article("/traag", slow), /reageert niet op tijd/);
  assert.ok(signal instanceof AbortSignal);
});

test("gesponsorde artikelen herkennen", () => {
  for (const text of [
    "Dit artikel is tot stand gekomen in samenwerking met Merk.",
    "Daarom is dit artikel in samenwerking met Merk gemaakt.",
    "Dit artikel kwam tot stand door een samenwerking met Merk.",
    "Dit artikel is mede mogelijk gemaakt door Merk.",
    "Dit artikel maakten we samen met Merk.",
    "Cityguys is hiervoor betaald.",
    "De podcast wordt gesponsord door Merk.",
  ]) assert.equal(isSponsored("/x", text), true, text);
  for (const text of [
    "Dank gaat uit naar Merk voor de uitnodiging om deze stad te bezoeken.",
    "Cityguys was op uitnodiging van Merk op pad.",
    "Een atrium in samenwerking met Hortus Botanicus.",
    "Zoals in deze artikelen in samenwerking met Merk.",
    "Lees dit artikel.\nWe werken samen met geweldige mensen.",
  ]) assert.equal(isSponsored("/x", text), false, text);
  assert.equal(isSponsored("/partners", "Tekst"), true);
  assert.equal(isSponsored("/reizen", "Vaak op uitnodiging van toerismebureaus."), false);
});

test("gesponsorde artikelen nergens tonen", async () => {
  resetCache();
  const hit = (path: string) => `<a class="cg-search-result" href="https://cityguys.nl${path}"><span class="cg-search-result__title">${path}</span></a>`;
  const site: Record<string, string> = {
    "/search": ["/betaald", "/eigen", "/stuk", "/locations/bar"].map(hit).join(""),
    "/sitemap.xml": ["/betaald", "/eigen", "/stuk"].map((p, i) => `<url><loc>https://cityguys.nl${p}</loc><lastmod>2026-01-0${9 - i}</lastmod></url>`).join(""),
    "/betaald": "<article>Dit artikel is gemaakt in samenwerking met Merk.</article>",
    "/oud-adres": `<link rel="canonical" href="https://cityguys.nl/partners"><article>Tekst</article>`,
    "/eigen": "<article>Zelf betaald.</article>",
  };
  const requested: string[] = [];
  const fetcher = (async (input: string) => {
    const path = new URL(input).pathname;
    requested.push(path);
    return new Response(site[path] ?? "", { status: site[path] ? 200 : 500 });
  }) as unknown as typeof fetch;
  // "/stuk" is niet te controleren en blijft dus ook weg.
  assert.deepEqual((await search("test", {}, fetcher)).results.map((r) => r.title), ["/eigen", "/locations/bar"]);
  assert.ok(!requested.includes("/locations/bar"));
  assert.deepEqual((await latest("article", 1, fetcher)).map((e) => e.url), ["https://cityguys.nl/eigen"]);
  await assert.rejects(article("/betaald", fetcher), /partner/);
  await assert.rejects(article("/oud-adres", fetcher), /partner/);
  await assert.rejects(article("/search?q=test", fetcher), /search_cityguys/);
});

test("webpagina's", async () => {
  const { default: worker } = await import("../src/worker.js");
  const get = (p: string) => worker.fetch(new Request(`http://x${p}`));
  for (const p of ["/", "/privacy", "/logo.svg", "/heads.svg"]) assert.equal((await get(p)).status, 200, p);
  assert.match(await (await get("/")).text(), /mcp\.cityguys\.nl\/mcp/);
  assert.equal((await get("/constructor")).status, 404);
  assert.match(await (await get("/")).text(), /Werkt het niet\?/);
  assert.match(await (await get("/en")).text(), /<html lang="en">[\s\S]*Troubleshooting/);
  assert.match(await (await get("/privacy")).text(), /7 dagen[\s\S]*30 dagen/);
});

test("lange pagina in delen lezen", async () => {
  const c = await connect();
  const read = async (args: object) => JSON.parse((await call(c, "get_page", { url: "/lang", ...args })).content[0].text);
  const first = await read({});
  assert.equal(first.text, "a".repeat(12_000));
  assert.equal(first.nextOffset, 12_000);
  const rest = await read({ offset: first.nextOffset });
  assert.equal(rest.text, "b".repeat(500));
  assert.equal(rest.nextOffset, undefined);
});
