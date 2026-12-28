import { CULTURE } from "./bank";
import { QUIZ_CULTURE, QUIZ_ENGLISH } from "./data";
import { THEMES } from "./vocab";

// Quiz à choix multiples. Tout est calculé à partir du numéro de niveau : le téléphone (même sans
// internet) et le serveur obtiennent exactement les mêmes questions dans le même ordre.
export type Kind2 = "culture" | "english";
export interface Q2 { e: string; theme: string; q: string; choices: string[]; right: number; why: string }
export const PER_LEVEL = 8, PASS2 = 6, MAX2 = 100, STARS2 = 5;

function rng(seed: number) {
  let a = Math.imul(seed, 2654435761) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function shuffle<T>(xs: T[], R: () => number): T[] { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/** Élément n° i d'une liste rebattue à chaque tour : aucune répétition avant d'avoir tout vu. */
function deal<T>(xs: T[], i: number, salt: number): T { const turn = Math.floor(i / xs.length); return shuffle(xs, rng(salt * 1000 + turn + 1))[i % xs.length]; }
function mc(e: string, theme: string, q: string, good: string, bad: string[], why: string, R: () => number): Q2 {
  const choices = shuffle([good, ...bad], R); return { e, theme, q, choices, right: choices.indexOf(good), why };
}
const TF = ["Vrai", "Faux"];
const f = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " F";

/** Petit calcul de marché, toujours différent. */
function market(level: number, R: () => number): Q2 {
  const hard = level > 66 ? 3 : level > 33 ? 2 : 1;
  const pick = <T,>(xs: T[]) => xs[Math.floor(R() * xs.length)];
  const step = hard === 1 ? 50 : 25;
  const wrong = (n: number, more: number[]) => { const out: number[] = []; for (const x of [...more, n + step * 2, n - step * 2, n + step * 4, n + step * 6, n + step * 10]) if (x > 0 && x !== n && !out.includes(x)) out.push(x); return out.slice(0, 3).map(f); };
  const kind = Math.floor(R() * 3);
  if (kind === 0) { const it = pick(["beignets", "savons", "mangues", "œufs"]); const p = (1 + Math.floor(R() * (hard * 4))) * step, n = 3 + Math.floor(R() * (hard * 5)); return mc("🧺", "Au marché", `Tu achètes ${n} ${it} à ${f(p)} pièce. Combien paies-tu ?`, f(p * n), wrong(p * n, [p * (n + 1), p * (n - 1)]), `${n} × ${f(p)} = ${f(p * n)}.`, R); }
  if (kind === 1) { const total = (3 + Math.floor(R() * 14 * hard)) * 50; const bill = [500, 1000, 2000, 5000, 10000].find((b) => b > total)!; return mc("💵", "Au marché", `Ça coûte ${f(total)}. Tu donnes ${f(bill)}. Combien te rend-on ?`, f(bill - total), wrong(bill - total, [bill - total + 100, total]), `${f(bill)} − ${f(total)} = ${f(bill - total)}.`, R); }
  const cost = (4 + Math.floor(R() * 20 * hard)) * 100, gain = (1 + Math.floor(R() * 8 * hard)) * 100;
  return mc("📒", "Au marché", `Tu dépenses ${f(cost)} pour tes produits et tu vends pour ${f(cost + gain)}. Quel est ton bénéfice ?`, f(gain), wrong(gain, [cost + cost + gain, cost]), `${f(cost + gain)} − ${f(cost)} = ${f(gain)}.`, R);
}

export function questions2(kind: Kind2, level: number): Q2[] {
  const R = rng(level * 131 + (kind === "english" ? 7 : 3));
  const out: Q2[] = [];
  if (kind === "culture") {
    const t = level <= 33 ? 0 : level <= 66 ? 1 : 2, idx = level - [1, 34, 67][t];
    for (let k = 0; k < 6; k++) { const m = deal(CULTURE[t], idx * 6 + k, 11 + t); out.push(mc(m.e, m.theme, m.q, m.good, m.bad, m.why, R)); }
    const v = deal(QUIZ_CULTURE[t], idx, 21 + t);
    out.splice(3, 0, { e: v[0], theme: v[1], q: v[2], choices: TF, right: v[3] ? 0 : 1, why: v[4] });
    out.splice(5, 0, market(level, R));
    return out;
  }
  // Anglais : 6 questions de vocabulaire (un thème nouveau, puis des révisions) + 2 de grammaire
  const ti = Math.min(THEMES.length - 1, Math.floor(((level - 1) * THEMES.length) / MAX2));
  const words = shuffle(THEMES[ti].words, R);
  for (let k = 0; k < 6; k++) {
    const old = k >= 4 && ti > 0;
    const th = old ? THEMES[Math.floor(R() * ti)] : THEMES[ti];
    const w = old ? th.words[Math.floor(R() * th.words.length)] : words[k];
    const others = shuffle(th.words.filter((x) => x.en !== w.en && x.fr !== w.fr), R).slice(0, 3);
    const why = `${w.en} = ${w.fr}`;
    const form = (k + level) % 4;
    if (form === 0) out.push(mc("🇬🇧", w.theme, `Que veut dire « ${w.en} » ?`, w.fr, others.map((x) => x.fr), why, R));
    else if (form === 1) out.push(mc("🗣️", w.theme, `Comment dit-on « ${w.fr} » en anglais ?`, w.en, others.map((x) => x.en), why, R));
    else if (form === 2) out.push(mc(w.e, w.theme, `Quel mot anglais correspond à l'image ?`, w.en, others.map((x) => x.en), why, R));
    else { const yes = R() < 0.5; const o = yes ? w : others[0]; out.push({ e: "🤔", theme: w.theme, q: `« ${w.en} » veut dire « ${o.fr} ».`, choices: TF, right: yes ? 0 : 1, why }); }
  }
  const g = Math.min(5, Math.floor((level - 1) / 17));
  for (let k = 0; k < 2; k++) { const v = deal(QUIZ_ENGLISH[g], (level - 1 - g * 17) * 2 + k, 31 + g); out.splice(2 + k * 4, 0, { e: v[0], theme: "Grammaire", q: v[2], choices: TF, right: v[3] ? 0 : 1, why: v[4] }); }
  return out;
}
export function right2(kind: Kind2, level: number, answers: number[]): number { return questions2(kind, level).reduce((n, q, i) => n + (answers[i] === q.right ? 1 : 0), 0); }
export const themeOf = (kind: Kind2, level: number) => kind === "english" ? THEMES[Math.min(THEMES.length - 1, Math.floor(((level - 1) * THEMES.length) / MAX2))].name : level <= 33 ? "Débutante" : level <= 66 ? "Confirmée" : "Experte";
