# Cityguys MCP-server

Restaurants, bars, hotels, events en citytrips van [cityguys.nl](https://cityguys.nl) in je AI-assistent.
Alleen lezen, geen account of sleutel nodig.

**Endpoint:** `https://mcp.cityguys.nl/mcp` (Streamable HTTP)

| Tool | Wat |
|---|---|
| `search_cityguys` | Zoekt in artikelen, locaties en events |
| `get_page` | Leest één pagina: tekst, adres, prijsniveau |
| `latest_updates` | Laatst bijgewerkte artikelen, locaties of events |

Voorbeeldvragen: "Waar drink ik cocktails in Rotterdam?", "Wat is er te doen rond het Amsterdam Light Festival?",
"Geef me het adres van Bar Vergist."

## Ontwikkelen

    npm install
    npm test
    npm start        # http://localhost:8787/mcp

## Live zetten (DNS bij TransIP)

1. Maak op [render.com](https://render.com) een account en kies New > Blueprint met deze GitHub-repo.
   `render.yaml` regelt de rest.
2. Zet bij TransIP onder cityguys.nl > DNS een record erbij: naam `mcp`, type `CNAME`,
   waarde het adres dat Render toont, met een punt erachter (bijv. `cityguys-mcp.onrender.com.`).
   Laat de andere records en de nameservers staan.
3. Wacht tot Render het domein en certificaat heeft bevestigd en test `https://mcp.cityguys.nl/mcp`
   met `npx @modelcontextprotocol/inspector`.

Het gratis Render-plan valt na 15 minuten stilte in slaap; het eerste verzoek duurt dan ongeveer een minuut.
Ga naar een betaald plan voordat je bij Claude of ChatGPT indient.

Alternatieven: `npm start` op een eigen server, of Cloudflare Workers (`npm run deploy`, alleen op een
`workers.dev`-adres zolang de DNS niet bij Cloudflare staat).

## Aanmelden

1. Zet deze map in een openbare GitHub-repo (MIT-licentie voor de code zit erbij).
2. Officiële MCP Registry (Glama, mcp.directory en GitHub nemen dit over):
   - TransIP: `TXT`-record met naam `@` en de `v=MCPv1; ...`-waarde (bewijst dat cityguys.nl van jullie is).
   - GitHub: Settings > Secrets and variables > Actions > New repository secret, naam `MCP_PRIVATE_KEY`.
   - Pas als `https://mcp.cityguys.nl/mcp` werkt: Actions > "Publiceer in MCP Registry" > Run workflow.
3. Daarna de rest via [submitmcp.com](https://submitmcp.com/). Gratis en de moeite waard: mcpservers.org,
   MCP Market (wachtrij 4-6 weken), Smithery, cursor.directory.
4. Claude en ChatGPT: privacyverklaring online zetten (concept in `PRIVACY.md`), logo in `assets/`.
