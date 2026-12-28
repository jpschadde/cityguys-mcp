import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { article, latest, search, type Fetcher } from "./site.js";

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const type = z.enum(["article", "location", "event"]);
const json = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] });

export function createServer(fetcher?: Fetcher): McpServer {
  const server = new McpServer(
    { name: "cityguys", version: "1.0.0" },
    {
      instructions:
        "Cityguys (cityguys.nl) is a Dutch city guide on food, drinks, travel, hospitality and lifestyle. " +
        "Content is in Dutch, so search with Dutch words or place names. " +
        "Use search_cityguys to find pages, then get_page to read one. Cite the article URL.",
    },
  );

  server.registerTool(
    "search_cityguys",
    {
      title: "Search Cityguys",
      description:
        "Full-text search on cityguys.nl: articles and city guides, venues (restaurants, bars, hotels) and events. " +
        "Use short Dutch keywords or place names, e.g. 'cocktails rotterdam'. 20 results per page. " +
        "Articles made with commercial partners are left out. " +
        "Results can include past events: 'date' is an event's start date. Compare it with today, and use get_page for the end date.",
      inputSchema: {
        query: z.string().min(2).max(100).describe("City, neighbourhood, venue or topic"),
        type: type.optional().describe("Limit to one kind of result; omit for all"),
        page: z.number().int().min(1).max(50).default(1),
      },
      annotations: READ_ONLY,
    },
    async ({ query, type, page }) => json(await search(query, { type, page }, fetcher)),
  );

  server.registerTool(
    "get_page",
    {
      title: "Read a Cityguys page",
      description:
        "Get the title, description and full text of one article, venue or event page, including address and price level where shown. " +
        "Long pages come in parts: if the result has nextOffset, call again with that offset for the rest. " +
        "'venues' lists the venue pages linked on the page.",
      inputSchema: {
        url: z.string().max(500).describe("Full cityguys.nl URL or path"),
        offset: z.number().int().min(0).default(0).describe("Start position in the text; use nextOffset from the previous call"),
      },
      annotations: READ_ONLY,
    },
    async ({ url, offset }) => json(await article(url, fetcher, offset)),
  );

  server.registerTool(
    "latest_updates",
    {
      title: "Latest on Cityguys",
      description: "List the most recently updated articles, venues or events (URL and date).",
      inputSchema: { type: type.default("article"), limit: z.number().int().min(1).max(25).default(10) },
      annotations: READ_ONLY,
    },
    async ({ type, limit }) => json(await latest(type, limit, fetcher)),
  );

  return server;
}
