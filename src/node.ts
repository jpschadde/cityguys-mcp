// Voor gewone Node-hosting (Render, eigen server). Cloudflare gebruikt worker.ts.
import { createServer as createHttpServer, type IncomingMessage, type ServerResponse } from "node:http";
import worker from "./worker.js";

const MAX_BODY = 100_000;

async function handle(req: IncomingMessage, res: ServerResponse) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) return void res.writeHead(413).end();
    chunks.push(chunk);
  }
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") headers.set(k, v);
  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  const response = await worker.fetch(
    new Request(new URL(`http://localhost${req.url}`), {
      method: req.method, headers, body: hasBody ? Buffer.concat(chunks) : undefined,
    }),
  );
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}

const port = Number(process.env.PORT ?? 8787);
createHttpServer((req, res) => {
  handle(req, res).catch((error) => {
    console.error(error);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
}).listen(port, () => console.log(`Cityguys MCP-server op poort ${port}, endpoint /mcp`));
