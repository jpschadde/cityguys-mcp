// Gesponsorde artikelen horen niet in de MCP: het beleid van de Claude-directory staat geen reclame toe.
// Nieuwe artikelen worden herkend aan de vaste zinnen waarmee Cityguys een samenwerking vermeldt.
const DISCLOSURES = [
  /dit artikel[^.\n]{0,80}\b(samenwerking|samen met|mogelijk gemaakt|aangeboden|gesponsord|betaald)/i,
  /gesponsord door/i,
  /hiervoor betaald/i,
  /op uitnodiging van/i,
  /\bdank[^.\n]{0,120}voor de uitnodiging/i,
];

// Samenwerkingen, persreizen en eigen producten zonder zo'n zin. Vul aan als er een artikel ontbreekt.
const SPONSORED = new Set([
  "/partners",
  "/cityguys-in-nieuwe-heineken-campagne-praise-the-bar",
  "/hoe-op-elk-moment-dag-limoncello-kunt-drinken",
  "/vier-het-leven-drink-champagne",
  "/voor-roe-co-naar-de-distilleerderij-in-dublin",
  "/dit-gebeurt-er-met-je-als-je-de-global-finals-van-diageos-world-class-wint",
  "/amsterdam/operation-hot-sauce",
  "/amsterdam/cityguys-lanceert-burger-met-jacks-bbq-shack",
  "/amsterdam/hotelnacht-met-cityguys-in-amsterdam-the-art-of-balance",
]);

// Pagina's die zo'n zin bevatten, maar niet gesponsord zijn.
const NOT_SPONSORED = new Set(["/reizen"]);

export function isSponsored(path: string, text: string): boolean {
  if (NOT_SPONSORED.has(path)) return false;
  return SPONSORED.has(path) || DISCLOSURES.some((d) => d.test(text));
}
