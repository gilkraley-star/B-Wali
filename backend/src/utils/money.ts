import { countryInfo } from "./countries";

// Les montants sont écrits en F CFA dans les contenus, puis affichés dans la monnaie de la fille.
// Monnaies à parité fixe avec l'euro : calcul exact. Les autres : cours du jour, relu une fois par jour.
const EUR = 655.957;
const FIXED: Record<string, number> = { XAF: 1, XOF: 1, KMF: 491.96775 / EUR, CVE: 110.265 / EUR, STN: 24.5 / EUR };
let live: Record<string, number> = {}, at = 0, busy = false;
async function refresh() {
  if (busy || Date.now() - at < 24 * 3600 * 1000) return; busy = true;
  try { const r = await fetch("https://open.er-api.com/v6/latest/XAF", { signal: AbortSignal.timeout(8000) }); const j: any = await r.json(); if (j?.rates?.XOF) { live = j.rates; at = Date.now(); } } catch { at = Date.now() - 23 * 3600 * 1000; } // on réessaie dans une heure
  busy = false;
}
export function startRates() { refresh(); setInterval(refresh, 3600 * 1000).unref(); }
export function rateOf(country: string): number | null { const cur = countryInfo(country).cur; return FIXED[cur] ?? live[cur] ?? null; }
/** Arrondi facile à lire : 1 234 -> 1 200 ; 15 870 -> 16 000. */
function soft(n: number) { if (n <= 0) return 0; const p = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); const v = Math.round(n / p) * p; return n < 10 ? Math.round(n * 10) / 10 : v; }
const fmt = (n: number) => String(n).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, " ");
export function money(cfa: number, country: string): string { const c = countryInfo(country), r = rateOf(country); return r === null ? `${fmt(cfa)} F CFA` : FIXED[c.cur] === 1 ? `${fmt(cfa)} F CFA` : `${fmt(soft(cfa * r))} ${c.money}`; }
/** Remplace les montants et les repères centrafricains d'un texte par ceux du pays. */
export function localize(text: string, country: string): string {
  const c = countryInfo(country);
  let t = text.replace(/(\d[\d ]*\d|\d) ?(?:F ?CFA|FCFA|F)(?![A-Za-zÀ-ÿ])/g, (_, n) => money(parseInt(n.replace(/\D/g, ""), 10), c.code));
  t = t.replace(/\{pays\}/g, c.name).replace(/\{capitale\}/g, c.capital).replace(/\{momo\}/g, c.momo).replace(/\{local\}/g, c.local);
  if (c.code !== "CF") t = t.replace(/\(Orange, Moov, Telecel\)/g, `(${c.momo})`).replace(/église ou mosquée, FAFECA/g, "église ou mosquée, association de femmes").replace(/\bBangui\b/g, c.capital);
  return t;
}
