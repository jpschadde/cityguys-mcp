import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createServer } from "./server.js";
import { HEADS, LOGO } from "./brand.js";
import { FONTS, HOME, HOME_EN, PRIVACY } from "./page.js";
import { BASE } from "./site.js";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type, accept, mcp-protocol-version, mcp-session-id",
};

const PAGES: Record<string, [body: string, type: string]> = {
  "/": [HOME, "text/html"],
  "/en": [HOME_EN, "text/html"],
  "/privacy": [PRIVACY, "text/html"],
  "/logo.svg": [LOGO, "image/svg+xml"],
  "/heads.svg": [HEADS, "image/svg+xml"],
};

async function web(path: string): Promise<Response> {
  const headers = { "x-content-type-options": "nosniff", "cache-control": "public, max-age=3600" };
  if (Object.hasOwn(PAGES, path)) {
    const [body, type] = PAGES[path];
    return new Response(body, { headers: { ...headers, "content-type": `${type}; charset=utf-8` } });
  }
  if (Object.hasOwn(FONTS, path)) {
    const font = await fetch(BASE + FONTS[path], { redirect: "error" });
    if (font.ok) return new Response(await font.arrayBuffer(), { headers: { ...headers, "content-type": "font/woff2" } });
  }
  return new Response("Niet gevonden", { status: 404 });
}

export default {
  async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path !== "/mcp") return web(path);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: CORS });

    // Stateless: per verzoek een nieuwe server, dus geen sessies of database nodig.
    const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true });
    await createServer().connect(transport);
    const response = await transport.handleRequest(request);
    const headers = new Headers(response.headers);
    for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
    return new Response(response.body, { status: response.status, headers });
  },
};
