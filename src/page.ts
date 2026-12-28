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
navigator.clipboard.writeText(b.previousElementSibling.textContent).then(function(){b.textContent="Gekopieerd!"})})`;

const box = (text: string) => `<div class="box"><code>${text}</code><button class="btn" data-copy type="button">Kopieer</button></div>`;

const layout = (title: string, body: string) => `<!doctype html>
<html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="Cityguys in je AI-assistent: restaurants, bars, hotels, events en citytrips.">
<link rel="icon" href="/logo.svg" type="image/svg+xml"><style>${CSS}</style></head>
<body><main><a href="https://cityguys.nl"><img class="logo" src="/logo.svg" alt="Cityguys"></a>${body}
<footer><img src="/heads.svg" alt="JP, Steven en Roger"><p>Kusjes! JP, Steven &amp; Roger<br>
<a href="https://cityguys.nl">cityguys.nl</a> · <a href="https://instagram.com/cityguysnl">Instagram</a> · <a href="https://github.com/jpschadde/cityguys-mcp">Broncode</a> · <a href="/privacy">Privacy</a></p></footer>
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
</dl>`,
);

export const PRIVACY = layout(
  "Privacy: Cityguys MCP",
  `<h1>Privacy</h1>
<p>De Cityguys MCP-server geeft AI-assistenten alleen-lezen toegang tot openbare pagina's van cityguys.nl.</p>
<ul>
<li>Geen account, geen sleutel, geen cookies.</li>
<li>De server slaat zelf geen zoekopdrachten of persoonsgegevens op.</li>
<li>Een zoekopdracht wordt doorgestuurd naar de zoekfunctie van cityguys.nl.</li>
<li>De server draait bij Render. Render en de webserver van cityguys.nl kunnen technische logs bijhouden, zoals IP-adres en tijdstip.</li>
<li>Wat je AI-assistent met je gesprek doet, valt onder het privacybeleid van die aanbieder.</li>
</ul>
<p>Vragen? <a href="mailto:tech@cityguys.nl">tech@cityguys.nl</a></p>`,
);
