// Leest publieke content van cityguys.nl (sitemap + artikelpagina's). Alleen lezen.
import { isSponsored } from "./sponsored.js";

export const BASE = "https://cityguys.nl";
const HOSTS = new Set(["cityguys.nl", "www.cityguys.nl"]);
const MAX_SITEMAPS = 40; // Workers staan een beperkt aantal subrequests toe
const MAX_TEXT = 12_000;
const HOUR = 3_600_000;
const TIMEOUT = 10_000;
const MAX_PAGES = 200;

export type Fetcher = typeof fetch;
export type Entry = { url: string; lastmod?: string };
export type Article = {
  url: string; title: string; description?: string;
  published?: string; modified?: string; image?: string; text: string; nextOffset?: number;
  venues?: { name: string; url: string }[];
};

export function assertSiteUrl(raw: string): URL {
  const url = new URL(raw, BASE);
  if (url.protocol !== "https:" || !HOSTS.has(url.hostname) || url.port || url.username || url.password) {
    throw new Error("Alleen https-adressen van cityguys.nl zijn toegestaan.");
  }
  return url;
}

// Pagina's een uur in het geheugen bewaren, want op Render werkt de cache van Cloudflare niet.
// Adressen met een query (zoekopdrachten) slaan we niet op, zie de privacyverklaring.
const pages = new Map<string, { at: number; html: string }>();

async function get(raw: string, fetcher: Fetcher): Promise<string> {
  const url = assertSiteUrl(raw);
  url.hash = "";
  if (url.search) return load(url.href, fetcher);
  const hit = pages.get(url.href);
  if (hit && Date.now() - hit.at < HOUR) return hit.html;
  const html = await load(url.href, fetcher);
  pages.delete(url.href);
  pages.set(url.href, { at: Date.now(), html });
  if (pages.size > MAX_PAGES) pages.delete(pages.keys().next().value!);
  return html;
}

async function load(raw: string, fetcher: Fetcher): Promise<string> {
  try {
    return await request(raw, fetcher, AbortSignal.timeout(TIMEOUT));
  } catch (error) {
    if ((error as Error).name === "TimeoutError") throw new Error("cityguys.nl reageert niet op tijd. Probeer het later opnieuw.");
    throw error;
  }
}

async function request(raw: string, fetcher: Fetcher, signal: AbortSignal): Promise<string> {
  let url = assertSiteUrl(raw);
  // Redirects zelf volgen, zodat we nooit buiten cityguys.nl uitkomen.
  for (let hop = 0; hop < 4; hop++) {
    const res = await fetcher(url.href, {
      redirect: "manual",
      signal,
      headers: { "user-agent": "cityguys-mcp/1.0" },
      // Cloudflare: een uur cachen, zodat de site niet bij elke vraag geraakt wordt.
      cf: { cacheTtl: 3600, cacheEverything: true },
    } as RequestInit);
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      url = assertSiteUrl(new URL(location, url).href);
      continue;
    }
    if (!res.ok) throw new Error(`cityguys.nl gaf status ${res.status} voor ${url.pathname}`);
    return await res.text();
  }
  throw new Error("Te veel redirects.");
}

const NAMED: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", euro: "€",
  eacute: "é", egrave: "è", euml: "ë", iuml: "ï", ouml: "ö", uuml: "ü",
  shy: "", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…",
};

export function decode(s: string): string {
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, e: string) => {
    if (e[0] !== "#") return NAMED[e.toLowerCase()] ?? match;
    const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1));
    return code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });
}

function parseSitemap(xml: string, tag: "url" | "sitemap"): Entry[] {
  return [...xml.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, "g"))].flatMap(([, block]) => {
    const loc = block.match(/<loc>\s*(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?\s*<\/loc>/)?.[1];
    if (!loc) return [];
    return [{ url: decode(loc), lastmod: block.match(/<lastmod>\s*(.*?)\s*<\/lastmod>/)?.[1] }];
  });
}

function isSite(raw: string): boolean {
  try { assertSiteUrl(raw); return true; } catch { return false; }
}

let cache: { at: number; entries: Entry[] } | undefined;
export function resetCache() { cache = undefined; pages.clear(); verdicts.clear(); }

export async function sitemap(fetcher: Fetcher = fetch): Promise<Entry[]> {
  if (cache && Date.now() - cache.at < HOUR) return cache.entries;
  const root = await load("/sitemap.xml", fetcher);
  const children = parseSitemap(root, "sitemap").filter((c) => isSite(c.url));
  const documents = children.length
    ? await Promise.all(children.filter((c) => !c.url.includes("categories")).slice(0, MAX_SITEMAPS).map((c) => load(c.url, fetcher)))
    : [root];
  const entries = documents
    .flatMap((xml) => parseSitemap(xml, "url"))
    .filter((e) => isSite(e.url))
    .sort((a, b) => Date.parse(b.lastmod ?? "1970") - Date.parse(a.lastmod ?? "1970"));
  if (!entries.length) throw new Error("Geen pagina's gevonden in de sitemap.");
  cache = { at: Date.now(), entries };
  return entries;
}

export const TYPES = { article: "post", location: "location", event: "event" } as const;
export type Type = keyof typeof TYPES;
export type Result = { title: string; url: string; type?: string; info?: string; date?: string; snippet?: string };

const plain = (html: string) => decode(html.replace(/<\/?mark\b[^>]*>/g, "").replace(/<[^>]+>/g, " ")).replace(/\u00ad/g, "").replace(/\s+/g, " ").trim();
const field = (block: string, name: string) =>
  plain(block.match(new RegExp(`<span class="cg-search-result__${name}">([\\s\\S]*?)</span>`))?.[1] ?? "");

export function parseResults(html: string): Result[] {
  return [...html.matchAll(/<a class="cg-search-result" href="([^"]+)">([\s\S]*?)<\/a>/g)]
    .filter(([, href]) => isSite(decode(href)))
    .map(([, href, block]) => ({
      title: field(block, "title"),
      url: decode(href),
      type: field(block, "type").split(" ")[0] || undefined,
      info: field(block, "meta") || undefined,
      // Alleen events hebben een datum: de startdatum.
      date: block.match(/<time\b[^>]*\bdatetime="(\d{4}-\d{2}-\d{2})/)?.[1],
      // De site codeert dit fragment dubbel (&amp;amp;).
      snippet: decode(field(block, "snippet")) || undefined,
    }));
}

const COUNTS = { article: "artikel(?:en)?", location: "locaties?", event: "events?" };

/** Leest "875 resultaten: 138 artikelen, 649 locaties en 88 events" van de zoekpagina. */
export function countResults(html: string, type?: Type): number | undefined {
  const line = html.match(/[\d.]+ resulta(?:at|ten)\b[^<]*/)?.[0];
  const count = line?.match(new RegExp(`([\\d.]+) ${type ? COUNTS[type] : "resulta(?:at|ten)"}\\b`))?.[1];
  return count ? Number(count.replaceAll(".", "")) : undefined;
}

/** Gebruikt de eigen zoekpagina van cityguys.nl (20 resultaten per pagina). */
export async function search(
  query: string, options: { type?: Type; page?: number } = {}, fetcher: Fetcher = fetch,
): Promise<{ total?: number; results: Result[]; page: number; hasMore: boolean }> {
  const page = options.page ?? 1;
  const params = new URLSearchParams({ q: query });
  if (options.type) params.set("type", TYPES[options.type]);
  if (page > 1) params.set("page", String(page));
  const html = await get(`/search?${params}`, fetcher);
  const results = await withoutSponsored(parseResults(html), fetcher);
  return { total: countResults(html, options.type), results, page, hasMore: html.includes(`page=${page + 1}`) };
}

/** Meest recent bijgewerkt volgens de sitemap. */
export async function latest(type: Type, limit: number, fetcher: Fetcher = fetch): Promise<Entry[]> {
  const section = (url: string) => {
    const first = new URL(url).pathname.split("/")[1];
    return first === "locations" ? "location" : first === "events" ? "event" : "article";
  };
  const overview = new Set(["/", "/over-ons", "/events", "/reizen", "/podcast"]);
  const entries = (await sitemap(fetcher))
    .filter((e) => section(e.url) === type && !overview.has(new URL(e.url).pathname));
  const kept: Entry[] = [];
  for (let i = 0; i < entries.length && kept.length < limit; i += limit) {
    kept.push(...await withoutSponsored(entries.slice(i, i + limit), fetcher));
  }
  return kept.slice(0, limit);
}

function meta(html: string, key: string): string | undefined {
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs: Record<string, string> = {};
    for (const [, k, , v] of tag.matchAll(/([\w:-]+)\s*=\s*(["'])([\s\S]*?)\2/g)) attrs[k.toLowerCase()] = v;
    if ((attrs.property ?? attrs.name) === key && attrs.content) return decode(attrs.content);
  }
}

function pageText(html: string): string {
  const clean = html.replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, " ");
  const main =
    clean.match(/<article\b[^>]*>([\s\S]*)<\/article>/i)?.[1] ??
    clean.match(/<main\b[^>]*>([\s\S]*)<\/main>/i)?.[1] ??
    clean.match(/<body\b[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? clean;
  return decode(
    main
      .replace(/<(nav|footer|aside|form|button)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<\/(p|div|h[1-6]|li|section|blockquote)>|<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/\u00ad/g, "")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n[ \n]*/g, "\n")
    .split(/\n(?:Deel deze plek met je vrienden|Doe ff sociaal joh!)/)[0]
    .trim();
}

function sponsored(html: string, url: string): boolean {
  // Het canonieke adres, zodat een oud adres dat doorverwijst ook wordt herkend.
  const canonical = html.match(/<link\b[^>]*rel="canonical"[^>]*>/i)?.[0].match(/href="([^"]+)"/)?.[1];
  const path = new URL(canonical ? decode(canonical) : url, BASE).pathname.replace(/(.)\/$/, "$1");
  return isSponsored(path, pageText(html));
}

const verdicts = new Map<string, { at: number; sponsored: boolean }>();

/** Laat gesponsorde pagina's weg. Pagina's die niet te controleren zijn ook. */
async function withoutSponsored<T extends { url: string }>(items: T[], fetcher: Fetcher): Promise<T[]> {
  const keep = await Promise.all(items.map(async ({ url }) => {
    if (new URL(url).pathname.startsWith("/locations/")) return true;
    const known = verdicts.get(url);
    if (known && Date.now() - known.at < HOUR) return !known.sponsored;
    try {
      const verdict = sponsored(await get(url, fetcher), url);
      verdicts.set(url, { at: Date.now(), sponsored: verdict });
      return !verdict;
    } catch {
      return false;
    }
  }));
  return items.filter((_, i) => keep[i]);
}

/** Zaken waar de pagina naar linkt, met hun eigen adres op cityguys.nl. */
function venues(html: string): Article["venues"] {
  const body = html.replace(/<(nav|footer|script|style|svg)\b[\s\S]*?<\/\1>/gi, " ");
  const found = new Map<string, string>();
  for (const [, href, label] of body.matchAll(/<a\b[^>]*href="([^"]*\/locations\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    if (!isSite(decode(href))) continue;
    const url = assertSiteUrl(decode(href)).href;
    const name = plain(label.match(/__name">([\s\S]*?)<\/span>/)?.[1] ?? label).replace(/^Meer over deze plek\s*:\s*/, "");
    if (name && !found.has(url)) found.set(url, name);
  }
  return found.size ? [...found].map(([url, name]) => ({ name, url })) : undefined;
}

export function extract(html: string, url: string, offset = 0): Article {
  const text = pageText(html);
  const title = meta(html, "og:title") ?? decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1].trim() ?? url);
  const end = offset + MAX_TEXT;
  return {
    url,
    title,
    description: meta(html, "og:description") ?? meta(html, "description"),
    published: meta(html, "article:published_time"),
    modified: meta(html, "article:modified_time"),
    image: meta(html, "og:image"),
    text: text.slice(offset, end),
    nextOffset: end < text.length ? end : undefined,
    venues: offset ? undefined : venues(html),
  };
}

export async function article(raw: string, fetcher: Fetcher = fetch, offset = 0): Promise<Article> {
  const { href: url, pathname } = assertSiteUrl(raw);
  if (pathname.replace(/\/$/, "") === "/search") throw new Error("Gebruik search_cityguys om te zoeken.");
  const html = await get(url, fetcher);
  if (sponsored(html, url)) throw new Error("Dit artikel is met een partner gemaakt en is daarom niet beschikbaar.");
  return extract(html, url, offset);
}
