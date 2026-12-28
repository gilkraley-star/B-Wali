import { Color, Positions, applyMove, movable, SAFE } from "./ludo";

// Règles complètes du Ludo, communes au téléphone (partie locale) et au serveur (partie en ligne).
// Chaque action ajoute des « événements » que l'écran rejoue un par un (dé, déplacement, capture).
export type SeatKind = "human" | "bot";
export interface Seat { c: Color; name: string; kind: SeatKind }
export type Ev =
  | { n: number; t: "roll"; s: number; d: number }
  | { n: number; t: "move"; s: number; i: number; from: number; to: number; eaten: [number, number][]; home: boolean }
  | { n: number; t: "turn"; s: number; why?: "six3" | "none" };
export interface Ludo { seats: Seat[]; pos: number[][]; turn: number; phase: "roll" | "pick" | "over"; dice: number; sixes: number; tries: number; winner: number; ev: Ev[]; n: number; fast: boolean }
export const ORDER: Record<number, Color[]> = { 2: ["Y", "R"], 3: ["Y", "B", "R"], 4: ["Y", "B", "R", "G"] };
export const HOME = 56;
const START: Record<Color, number> = { R: 0, G: 13, Y: 26, B: 39 };
const cell = (c: Color, p: number) => (START[c] + p) % 52;

export function newLudo(names: { name: string; kind: SeatKind }[], fast: boolean): Ludo {
  const seats = names.map((x, i) => ({ ...x, c: ORDER[names.length][i] }));
  return { seats, pos: seats.map(() => (fast ? [0, -1] : [-1, -1, -1, -1])), turn: 0, phase: "roll", dice: 0, sixes: 0, tries: 0, winner: -1, ev: [], n: 0, fast };
}
function toPos(g: Ludo): Positions { const p: Positions = { R: [], G: [], Y: [], B: [] }; g.seats.forEach((s, i) => { p[s.c] = g.pos[i]; }); return p; }
export const canMove = (g: Ludo) => (g.phase === "pick" ? movable(toPos(g), g.seats[g.turn].c, g.dice) : []);
function push(g: Ludo, e: any) { g.n++; g.ev.push({ ...e, n: g.n }); if (g.ev.length > 14) g.ev = g.ev.slice(-14); }
function pass(g: Ludo, why?: "six3" | "none") { g.turn = (g.turn + 1) % g.seats.length; g.phase = "roll"; g.sixes = 0; g.tries = 0; push(g, { t: "turn", s: g.turn, why }); }

/** Lance le dé pour celle dont c'est le tour. */
export function doRoll(g0: Ludo, rnd: () => number = Math.random): Ludo {
  if (g0.phase !== "roll") return g0;
  const g: Ludo = { ...g0, pos: g0.pos.map((x) => x.slice()), ev: g0.ev.slice() };
  const d = 1 + Math.floor(rnd() * 6);
  g.dice = d; g.sixes = d === 6 ? g.sixes + 1 : 0; push(g, { t: "roll", s: g.turn, d });
  if (g.sixes === 3) { pass(g, "six3"); return g; } // trois 6 de suite : on passe son tour
  g.phase = "pick";
  if (canMove(g).length) return g;
  // Aucun pion dehors : jusqu'à 3 essais pour sortir, sinon la partie traîne.
  const stuck = g.pos[g.turn].every((p) => p === -1 || p === HOME);
  g.tries++;
  if (stuck && g.tries < 3) { g.phase = "roll"; return g; }
  pass(g, "none"); return g;
}
/** Avance le pion i. */
export function doMove(g0: Ludo, i: number): Ludo {
  if (!canMove(g0).includes(i)) return g0;
  const g: Ludo = { ...g0, pos: g0.pos.map((x) => x.slice()), ev: g0.ev.slice() };
  const s = g.turn, c = g.seats[s].c, from = g.pos[s][i];
  const r = applyMove(toPos(g), c, i, g.dice);
  const eaten: [number, number][] = [];
  g.seats.forEach((x, k) => { if (k !== s) r.pos[x.c].forEach((p, j) => { if (p !== g.pos[k][j]) eaten.push([k, j]); }); });
  g.pos = g.seats.map((x) => r.pos[x.c].slice());
  const to = g.pos[s][i], home = to === HOME;
  push(g, { t: "move", s, i, from, to, eaten, home });
  if (r.won) { g.phase = "over"; g.winner = s; return g; }
  g.tries = 0;
  if (g.dice === 6 || eaten.length || home) { g.phase = "roll"; return g; } // elle rejoue
  pass(g); return g;
}
/** Combien d'adversaires peuvent manger un pion posé en p au prochain coup. */
function danger(g: Ludo, s: number, p: number): number {
  if (p < 0 || p > 50) return 0; const at = cell(g.seats[s].c, p); if (SAFE.includes(at)) return 0;
  let n = 0;
  g.seats.forEach((x, k) => { if (k !== s) g.pos[k].forEach((q) => { if (q < 0 || q > 50) return; const d = (at - cell(x.c, q) + 52) % 52; if (d >= 1 && d <= 6 && q + d <= 50) n++; }); });
  return n;
}
/** Le robot : mange, met à l'abri, rentre, sort un pion, évite le danger. `level` 1 = facile, 3 = fort. */
export function botPick(g: Ludo, level = 2, rnd: () => number = Math.random): number {
  const mv = canMove(g); if (mv.length < 2) return mv[0] ?? -1;
  if (level === 1 && rnd() < 0.5) return mv[Math.floor(rnd() * mv.length)];
  let best = mv[0], bs = -1e9;
  for (const i of mv) {
    const from = g.pos[g.turn][i], a = doMove(g, i), e = a.ev[a.ev.length - 1].t === "move" ? a.ev[a.ev.length - 1] : a.ev[a.ev.length - 2];
    const to = a.pos[g.turn][i]; let v = to * 0.4 + rnd();
    if (e?.t === "move") v += e.eaten.reduce((n, [k, j]) => n + 30 + g.pos[k][j], 0);
    if (to === HOME) v += 45; else if (to > 50 && from <= 50) v += 25;
    if (from === -1) v += 28;
    if (level > 1) v += danger(g, g.turn, from) * 14 - danger(a, g.turn, to) * (level === 3 ? 18 : 10);
    if (to <= 50 && to >= 0 && SAFE.includes(cell(g.seats[g.turn].c, to))) v += 10;
    if (v > bs) { bs = v; best = i; }
  }
  return best;
}
