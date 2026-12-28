// De webpagina's op mcp.cityguys.nl, in Cityguys-huisstijl.
const ENDPOINT = "https://mcp.cityguys.nl/mcp";

// Fonts komen van cityguys.nl zelf (via deze server). Verandert de bestandsnaam daar, dan valt de pagina terug op Impact.
export const FONTS: Record<string, string> = {
  "/fonts/homestead.woff2": "/build/assets/fonts/homestead.29bcc109.woff2",
  "/fonts/karla.woff2": "/build/node_modules/@fontsource/karla/files/karla-latin-400-normal.a49dc567.woff2",
  "/fonts/karla-bold.woff2": "/build/node_modules/@fontsource/karla/files/karla-latin-700-normal.2aab0f78.woff2",
};

const CSS = `
@font-face{font-family:Homestead;src:url(/fonts/homestead.woff2) format("woff2");font-display:swap}
@font-face{font-family:Karla;src:url(/fonts/karla.woff2) format("woff2");font-display:swap}
@font-face{font-family:Karla;font-weight:700;src:url(/fonts/karla-bold.woff2) format("woff2");font-display:swap}
*{box-sizing:border-box}
body{margin:0;background:#FCF6ED;color:#201B27;font:18px/1.6 Karla,system-ui,sans-serif}
main{max-width:760px;margin:0 auto;padding:32px 20px 56px}
a{color:inherit;text-decoration-color:#EA165B;text-decoration-thickness:2px;text-underline-offset:3px}
h1,h2,h3,.btn,.badge{font-family:Homestead,Impact,sans-serif;font-weight:400;text-transform:uppercase}
h1{font-size:clamp(40px,9vw,68px);line-height:.98;margin:20px 0}
h2{font-size:34px;line-height:1.05;margin:56px 0 16px}
h3{font-size:22px;margin:28px 0 8px}
.logo{display:block;width:180px;margin:0 auto 32px}
.badge{display:inline-block;background:#FCE84A;padding:4px 12px;transform:rotate(-3deg);font-size:18px}
.box{display:flex;gap:12px;align-items:center;background:#201B27;color:#FCF6ED;border-radius:10px;padding:14px 16px}
.box code{flex:1;overflow-x:auto;white-space:pre;font-size:15px}
.btn{background:#EA165B;color:#fff;border:0;border-radius:6px;padding:8px 16px;font-size:16px;cursor:pointer}
.asks{list-style:none;padding:0;display:grid;gap:10px}
.asks li{background:#fff;border:2px solid #201B27;border-radius:18px 18px 18px 4px;padding:10px 16px}
dt{font-weight:700;margin-top:14px}dd{margin:0}
footer{text-align:center;margin-top:64px}footer img{width:220px;max-width:70%}
`;

const COPY = `document.addEventListener("click",function(e){var b=e.target.closest("button[data-copy]");if(!b)return;
navigator.clipboard.writeText(b.previousElementSibling.textContent).then(function(){b.textContent=b.dataset.copy})})`;

const box = (text: string, label = "Kopieer", done = "Gekopieerd!") => `<div class="box"><code>${text}</code><button class="btn" data-copy="${done}" type="button">${label}</button></div>`;

const layout = (title: string, body: string, lang = "nl", description = "Cityguys in je AI-assistent: restaurants, bars, hotels, events en citytrips.") => `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="icon" href="/logo.svg" type="image/svg+xml"><style>${CSS}</style></head>
<body><main><a href="https://cityguys.nl"><img class="logo" src="/logo.svg" alt="Cityguys"></a>${body}
<footer><img src="/heads.svg" alt="JP, Steven en Roger"><p>Kusjes! JP, Steven &amp; Roger<br>
<a href="https://cityguys.nl">cityguys.nl</a> · <a href="https://instagram.com/cityguysnl">Instagram</a> · <a href="https://github.com/jpschadde/cityguys-mcp">Broncode</a> · <a href="/privacy">Privacy</a> · <a href="/" lang="nl">Nederlands</a> · <a href="/en" lang="en">English</a></p></footer>
</main><script>${COPY}</script></body></html>`;

export const HOME = layout(
  "Cityguys MCP: waar moet je zijn?",
  `<span class="badge">Vers!</span>
<h1>Je AI weet nu waar je moet zijn</h1>
<p>Vraag je assistent waar je moet eten, drinken of slapen en hij zoekt het op bij Cityguys.
Geen lijstje uit het niets, maar tips van gasten die er zelf aan de bar hebben gezeten.</p>
${box(ENDPOINT)}
<p>Gratis, zonder account of sleutel. Alleen lezen.</p>

<h2>Vraag maar raak</h2>
<ul class="asks">
<li>Waar drink ik de beste cocktails in Amsterdam?</li>
<li>Waar haal ik goede ramen in Amsterdam?</li>
<li>Ik ga naar New York. Wat mag ik niet missen?</li>
<li>Een weekend Antwerpen: waar moet ik eten en drinken?</li>
<li>Wat is er te doen in Rotterdam?</li>
<li>Ik zoek een hotel in Amsterdam. Waar slaap ik?</li>
<li>Wat moet ik eten en drinken in Mexico-Stad?</li>
</ul>

<h2>Zo zet je hem aan</h2>
<h3>Claude</h3>
<p>Ga naar Instellingen, dan Connectors, kies <em>Add custom connector</em> en plak het adres hierboven.</p>
<h3>Claude Code</h3>
${box(`claude mcp add --transport http cityguys ${ENDPOINT}`)}
<h3>Cursor</h3>
<p>Zet dit in <code>.cursor/mcp.json</code>:</p>
${box(`{ "mcpServers": { "cityguys": { "url": "${ENDPOINT}" } } }`)}
<h3>ChatGPT</h3>
<p>Voeg het adres toe als eigen MCP-server, zonder authenticatie. Of dat kan hangt af van je abonnement, zie de
<a href="https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt">handleiding van ChatGPT</a>.</p>

<h2>Wat hij kan</h2>
<dl>
<dt>search_cityguys</dt><dd>Zoekt in artikelen, zaken en events.</dd>
<dt>get_page</dt><dd>Leest een pagina: het verhaal, het adres en de Kosta?</dd>
<dt>latest_updates</dt><dd>Wat er als laatste is bijgewerkt.</dd>
</dl>

<h2>Werkt het niet?</h2>
<dl>
<dt>Ik krijg geen resultaten</dt><dd>Zoek met korte Nederlandse woorden of alleen een plaatsnaam, zoals "ramen" of "Antwerpen".</dd>
<dt>Het eerste antwoord duurt lang</dt><dd>Dan moest de server even wakker worden. Probeer het na een minuut nog eens.</dd>
<dt>Mijn assistent gebruikt Cityguys niet</dt><dd>Kijk of de connector aanstaat in je gesprek en noem Cityguys in je vraag.</dd>
<dt>Klopt een tip niet meer?</dt><dd>Zaken veranderen of sluiten. Kijk voor openingstijden altijd op de site van de zaak zelf.</dd>
<dt>Kom je er niet uit?</dt><dd>Mail <a href="mailto:tech@cityguys.nl">tech@cityguys.nl</a>.</dd>
</dl>`,
);

export const HOME_EN = layout(
  "Cityguys MCP: Dutch city guide for your AI assistant",
  `<h1>Your AI now knows where to go</h1>
<p>Cityguys is a Dutch city guide on food, drinks, hotels and city trips. Connect it and your assistant can search
and read <a href="https://cityguys.nl">cityguys.nl</a>. The content is in Dutch; your assistant can answer in your own language.</p>
${box(ENDPOINT, "Copy", "Copied!")}
<p>Free, read-only, no account or key needed.</p>

<h2>Try asking</h2>
<ul class="asks">
<li>Plan a weekend in Antwerp with Cityguys: food, beer and one good cocktail bar.</li>
<li>Where does Cityguys go for cocktails in Rotterdam, and which bar is the cheapest?</li>
<li>Which upcoming events in Amsterdam does Cityguys list?</li>
</ul>

<h2>Set it up</h2>
<h3>Claude</h3>
<p>Go to Settings, then Connectors, choose <em>Add custom connector</em> and paste the address above.</p>
<h3>Claude Code</h3>
${box(`claude mcp add --transport http cityguys ${ENDPOINT}`, "Copy", "Copied!")}
<h3>Cursor</h3>
<p>Add this to <code>.cursor/mcp.json</code>:</p>
${box(`{ "mcpServers": { "cityguys": { "url": "${ENDPOINT}" } } }`, "Copy", "Copied!")}

<h2>What it does</h2>
<dl>
<dt>search_cityguys</dt><dd>Searches articles, venues and events.</dd>
<dt>get_page</dt><dd>Reads one page: the story, the address and the price level.</dd>
<dt>latest_updates</dt><dd>Lists what was updated last.</dd>
</dl>

<h2>Troubleshooting</h2>
<dl>
<dt>No results</dt><dd>Search with short Dutch words or just a place name, such as "ramen" or "Antwerpen".</dd>
<dt>The first answer is slow</dt><dd>The server had to wake up. Try again after a minute.</dd>
<dt>My assistant does not use Cityguys</dt><dd>Check that the connector is on in your conversation and mention Cityguys in your question.</dd>
<dt>Is a tip out of date?</dt><dd>Places change or close. Always check opening hours with the venue itself.</dd>
<dt>Still stuck?</dt><dd>Email <a href="mailto:tech@cityguys.nl">tech@cityguys.nl</a>.</dd>
</dl>

<h2>Privacy</h2>
<ul>
<li>No account, no key, no cookies. The server itself stores no search queries or personal data.</li>
<li>Your search is passed on to the search page of cityguys.nl. Pages, not searches, stay in memory for up to an hour.</li>
<li>The server runs at Render, which keeps technical logs such as IP address and time for 7 days.</li>
<li>Search words can appear in the server logs of cityguys.nl for 30 days, with the address of our server.</li>
<li>What your assistant does with your conversation is covered by that provider's privacy policy.</li>
</ul>
<p>The full <a href="https://cityguys.nl/privacy">privacy policy</a> is in Dutch.</p>`,
  "en",
  "Cityguys in your AI assistant: restaurants, bars, hotels, events and city trips.",
);

export const PRIVACY = layout(
  "Privacy: Cityguys MCP",
  `<h1>Privacy</h1>
<p>De Cityguys MCP-server geeft AI-assistenten alleen-lezen toegang tot openbare pagina's van cityguys.nl.</p>
<ul>
<li>Geen account, geen sleutel, geen cookies.</li>
<li>De server slaat zelf geen zoekopdrachten of persoonsgegevens op.</li>
<li>Een zoekopdracht wordt doorgestuurd naar de zoekfunctie van cityguys.nl.</li>
<li>Pagina's van cityguys.nl blijven maximaal een uur in het geheugen. Zoekopdrachten niet.</li>
<li>De server draait bij Render. Dat houdt technische logs bij, zoals IP-adres en tijdstip. Die verdwijnen na 7 dagen.</li>
<li>Je zoekwoorden kunnen in de serverlogs van cityguys.nl staan, met het adres van onze server. Die bewaren we 30 dagen.</li>
<li>Wat je AI-assistent met je gesprek doet, valt onder het privacybeleid van die aanbieder.</li>
</ul>
<p>Meer weten? Lees de <a href="https://cityguys.nl/privacy">privacyverklaring van Cityguys</a>.</p>
<p>Vragen? <a href="mailto:tech@cityguys.nl">tech@cityguys.nl</a></p>`,
);
