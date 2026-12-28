// Moteur du « Panier de fruits » : aligner 3 fruits ou plus. Sans écran, donc testable.
export interface Piece { id: number; k: number; sp?: "row" | "col" | "all" } // k = fruit ; sp = fruit spécial
export type Board = (Piece | null)[]; // N×N, ligne par ligne
export const N = 7;
export const FRUITS = ["🥭", "🍌", "🍍", "🍉", "🥥", "🍊"];
let uid = 1;
export type Rnd = () => number;
const rc = (i: number) => [Math.floor(i / N), i % N];
const make = (kinds: number, R: Rnd): Piece => ({ id: uid++, k: Math.floor(R() * kinds) });

export function runs(b: Board): number[][] {
  const out: number[][] = [];
  const scan = (at: (a: number, c: number) => number) => {
    for (let a = 0; a < N; a++) { let s = 0; for (let c = 1; c <= N; c++) { const p = b[at(a, s)], q = c < N ? b[at(a, c)] : null; if (!(p && q && p.k === q.k && p.k >= 0)) { if (p && p.k >= 0 && c - s >= 3) out.push(Array.from({ length: c - s }, (_, x) => at(a, s + x))); s = c; } } }
  };
  scan((r, c) => r * N + c); scan((c, r) => r * N + c);
  return out;
}
export const near = (a: number, b: number) => { const [r, c] = rc(a), [x, y] = rc(b); return Math.abs(r - x) + Math.abs(c - y) === 1; };
export function swap(b: Board, i: number, j: number): Board { const n = b.slice(); [n[i], n[j]] = [n[j], n[i]]; return n; }
export function valid(b: Board, i: number, j: number) { return near(i, j) && !!b[i] && !!b[j] && (b[i]!.sp === "all" || b[j]!.sp === "all" || (!!b[i]!.sp && !!b[j]!.sp) || runs(swap(b, i, j)).length > 0); }
export function hint(b: Board): [number, number] | null { for (let i = 0; i < N * N; i++) for (const j of [i + 1, i + N]) if (j < N * N && valid(b, i, j)) return [i, j]; return null; }
export function newBoard(kinds: number, R: Rnd = Math.random): Board {
  for (;;) { const b: Board = Array.from({ length: N * N }, () => make(kinds, R)); let g = 0; while (runs(b).length && g++ < 200) for (const run of runs(b)) b[run[1]] = make(kinds, R); if (!runs(b).length && hint(b)) return b; }
}
/** Enlève les alignements (et déclenche les fruits spéciaux). `at` = case touchée, où naît le fruit spécial. */
export function clear(b: Board, at: number[] = [], extra: number[] = []): { board: Board; gone: number[]; count: Record<number, number> } | null {
  const rs = runs(b); if (!rs.length && !extra.length) return null;
  const kill = new Set<number>(extra); const born = new Map<number, Piece>();
  for (const run of rs) {
    run.forEach((i) => kill.add(i));
    if (run.length >= 4) { const spot = run.find((i) => at.includes(i)) ?? run[1]; const p = b[spot]!; if (!born.has(spot)) born.set(spot, { id: uid++, k: run.length >= 5 ? -1 : p.k, sp: run.length >= 5 ? "all" : run[1] - run[0] === 1 ? "row" : "col" }); }
  }
  const todo = [...kill], seen = new Set<number>();
  while (todo.length) {
    const i = todo.pop()!; if (seen.has(i)) continue; seen.add(i); const p = b[i]; if (!p?.sp) continue; const [r, c] = rc(i);
    for (let x = 0; x < N; x++) { const j = p.sp === "row" ? r * N + x : p.sp === "col" ? x * N + c : -1; if (j >= 0 && !kill.has(j)) { kill.add(j); todo.push(j); } }
  }
  const n = b.slice(); const count: Record<number, number> = {};
  kill.forEach((i) => { const p = n[i]; if (p && p.k >= 0) count[p.k] = (count[p.k] || 0) + 1; n[i] = born.get(i) || null; });
  return { board: n, gone: [...kill], count };
}
/** Échange avec un fruit spécial « panier » (tous les fruits de cette sorte) ou deux spéciaux : cases à vider. */
export function burst(b: Board, i: number, j: number): number[] {
  const p = b[i]!, q = b[j]!;
  if (p.sp === "all" && q.sp === "all") return b.map((_, x) => x);
  if (p.sp === "all" || q.sp === "all") { const k = p.sp === "all" ? q.k : p.k; return [i, j, ...b.flatMap((x, y) => (x && x.k === k ? [y] : []))]; }
  return p.sp && q.sp ? [i, j] : [];
}
export function fall(b: Board, kinds: number, R: Rnd = Math.random): Board {
  const n: Board = Array(N * N).fill(null);
  for (let c = 0; c < N; c++) { let w = N - 1; for (let r = N - 1; r >= 0; r--) { const p = b[r * N + c]; if (p) n[w-- * N + c] = p; } while (w >= 0) n[w-- * N + c] = make(kinds, R); }
  return n;
}
export interface Goal { kinds: number; moves: number; need: { k: number; n: number }[] }
export function goalOf(level: number): Goal {
  const kinds = level < 4 ? 4 : level < 15 ? 5 : 6; const m = 1 + (level > 2 ? 1 : 0) + (level > 9 ? 1 : 0);
  const base = Math.min(24, 9 + Math.floor(level / 2)) - (m - 1) * 1;
  return { kinds, moves: Math.max(12, (kinds === 4 ? 13 : kinds === 5 ? 17 : 25) + (m - 1) * 3 + (level % 5 === 0 ? -2 : 0)), need: Array.from({ length: m }, (_, i) => ({ k: (level + i * 2) % kinds, n: base })).filter((x, i, a) => a.findIndex((y) => y.k === x.k) === i) };
}
