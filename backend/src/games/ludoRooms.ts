import crypto from "crypto";
import { prisma } from "../db";
import { notify } from "../utils/realtime";
import { Ludo, Seat, botPick, canMove, doMove, doRoll, newLudo } from "./ludoCore";

// Parties de Ludo en ligne. Le SERVEUR lance les dés, vérifie chaque coup et tient le chrono : un
// téléphone ne peut pas tricher, et une fille qui perd le réseau retrouve sa partie en revenant.
// Les joueuses ne s'écrivent pas de texte libre : seulement des emojis et des phrases toutes faites.
const TURN_MS = 25000, WAIT_MS = 30000, IDLE_MS = 30 * 60000;
export const SAYS = ["😀", "👏", "😢", "😡", "🔥", "😂", "Bien joué !", "Bonne chance !", "Oh non !", "Dépêche-toi !", "Merci !", "On rejoue ?"];

interface Player { uid: string; name: string; missed: number; away: boolean }
interface Room { id: string; code: string; pub: boolean; size: number; fast: boolean; players: Player[]; g: Ludo | null; next: number; deadline: number; made: number; touched: number; v: number; say: { s: number; m: number; at: number } | null; paid: boolean; stars: Record<string, number>; started: number }
const rooms = new Map<string, Room>();
const mine = new Map<string, string>(); // compte -> code

export class LudoError extends Error { constructor(m: string, public status = 400) { super(m); } }

const newCode = () => { const A = "ABCDEFGHJKLMNPRSTUVWXYZ"; for (;;) { const c = Array.from({ length: 4 }, () => A[crypto.randomInt(A.length)]).join(""); if (!rooms.has(c)) return c; } };
const rnd = () => crypto.randomInt(1 << 30) / (1 << 30);

export function view(r: Room, uid: string) {
  return {
    code: r.code, pub: r.pub, size: r.size, fast: r.fast, v: r.v, me: r.players.findIndex((p) => p.uid === uid), host: r.players[0]?.uid === uid,
    players: r.players.map((p) => ({ name: p.name, away: p.away })), g: r.g, left: r.g && r.g.phase !== "over" ? Math.max(0, r.deadline - Date.now()) : 0,
    startIn: !r.g && r.pub ? Math.max(0, r.made + WAIT_MS - Date.now()) : 0, say: r.say && Date.now() - r.say.at < 5000 ? r.say : null, stars: r.stars[uid] ?? null,
  };
}
function send(r: Room) { r.v++; for (const p of r.players) notify([p.uid], { t: "ludo", code: r.code, s: JSON.stringify(view(r, p.uid)) }); }
export function roomOf(code: string, uid: string): Room {
  const r = rooms.get(code.toUpperCase()); if (!r || !r.players.some((p) => p.uid === uid)) throw new LudoError("Cette partie n'existe plus.", 404);
  return r;
}
export const current = (uid: string) => { const r = rooms.get(mine.get(uid) || ""); return r && r.g?.phase !== "over" ? r : null; };

function leaveOld(uid: string) { const r = current(uid); if (r) leave(r, uid); mine.delete(uid); }
function make(pub: boolean, size: number, fast: boolean): Room {
  if (rooms.size > 2000) throw new LudoError("Trop de parties en ce moment. Réessaie dans un instant.", 503);
  const now = Date.now();
  const r: Room = { id: crypto.randomUUID(), code: newCode(), pub, size, fast, players: [], g: null, next: 0, deadline: 0, made: now, touched: now, v: 0, say: null, paid: false, stars: {}, started: 0 };
  rooms.set(r.code, r); return r;
}
function add(r: Room, uid: string, name: string) { r.players.push({ uid, name, missed: 0, away: false }); mine.set(uid, r.code); r.touched = Date.now(); if (r.players.length === r.size) begin(r); else send(r); }

export function quick(uid: string, name: string, size: number, fast: boolean): Room {
  const old = current(uid); if (old?.pub && !old.g && old.size === size && old.fast === fast) return old;
  leaveOld(uid);
  const r = [...rooms.values()].find((x) => x.pub && !x.g && x.size === size && x.fast === fast && x.players.length < x.size) || make(true, size, fast);
  add(r, uid, name); return r;
}
export function create(uid: string, name: string, size: number, fast: boolean): Room { leaveOld(uid); const r = make(false, size, fast); add(r, uid, name); return r; }
export function join(code: string, uid: string, name: string): Room {
  const r = rooms.get(code.toUpperCase()); if (!r) throw new LudoError("Aucune partie avec ce code. Vérifie les 4 lettres.", 404);
  if (r.players.some((p) => p.uid === uid)) return r;
  if (r.g || r.players.length >= r.size) throw new LudoError("Cette partie est déjà complète ou commencée.", 409);
  leaveOld(uid); add(r, uid, name); return r;
}
function begin(r: Room) {
  const names: { name: string; kind: "human" | "bot" }[] = r.players.map((p) => ({ name: p.name, kind: "human" }));
  for (let k = 1; names.length < r.size; k++) names.push({ name: "Robot " + k, kind: "bot" });
  r.g = newLudo(names, r.fast); r.g.turn = crypto.randomInt(r.size); r.started = Date.now(); arm(r, 1500); send(r);
}
export function start(r: Room, uid: string) { if (r.players[0]?.uid !== uid) throw new LudoError("Seule celle qui a créé la partie peut la lancer.", 403); if (!r.g) begin(r); }
/** Prépare le prochain coup : pause pour laisser voir l'animation, puis chrono de la joueuse. */
function arm(r: Room, extra: number) { const now = Date.now(); r.touched = now; r.next = now + extra + 900; r.deadline = now + extra + TURN_MS; }
const auto = (r: Room) => { const s = r.g!.seats[r.g!.turn] as Seat; return s.kind === "bot" || !!r.players[r.g!.turn]?.away; };
function animMs(before: number, g: Ludo) { return g.ev.filter((e) => e.n > before).reduce((t, e) => t + (e.t === "roll" ? 850 : e.t === "move" ? 250 + (e.from === -1 ? 1 : e.to - e.from) * 170 + (e.eaten.length ? 500 : 0) : 250), 0); }
function after(r: Room, before: number) { arm(r, animMs(before, r.g!)); if (r.g!.phase === "over") pay(r).catch((e) => console.error("[ludo étoiles]", e)).finally(() => send(r)); else send(r); }

export function act(r: Room, uid: string, what: "roll" | "move", i = 0) {
  const g = r.g; if (!g || g.phase === "over") throw new LudoError("La partie est finie.", 409);
  const s = r.players.findIndex((p) => p.uid === uid); const p = r.players[s];
  const back = p.away; p.away = false; p.missed = 0;
  if (g.turn !== s) { if (back) send(r); throw new LudoError("Ce n'est pas ton tour.", 409); }
  if (what === "roll") { if (g.phase !== "roll") return; r.g = doRoll(g, rnd); }
  else { if (!canMove(g).includes(i)) throw new LudoError("Ce pion ne peut pas bouger.", 409); r.g = doMove(g, i); }
  after(r, g.n);
}
export function comeBack(r: Room, uid: string) { const p = r.players.find((x) => x.uid === uid); if (p?.away) { p.away = false; p.missed = 0; send(r); } }
export function say(r: Room, uid: string, m: number) { const s = r.players.findIndex((p) => p.uid === uid); if (r.say && r.say.s === s && Date.now() - r.say.at < 1500) return; r.say = { s, m, at: Date.now() }; send(r); }
export function leave(r: Room, uid: string) {
  mine.delete(uid);
  if (!r.g) { r.players = r.players.filter((p) => p.uid !== uid); if (!r.players.length) rooms.delete(r.code); else send(r); return; }
  const p = r.players.find((x) => x.uid === uid); if (p) p.away = true;
  if (r.players.every((x) => x.away)) rooms.delete(r.code); else send(r);
}
async function pay(r: Room) {
  if (r.paid || !r.g) return; r.paid = true;
  const humans = r.players.length > 1;
  const day = new Date(); day.setHours(0, 0, 0, 0);
  for (let s = 0; s < r.players.length; s++) {
    const p = r.players[s]; if (p.away) continue;
    const got = (await prisma.starEvent.aggregate({ where: { userId: p.uid, game: "ludo-online", createdAt: { gte: day } }, _sum: { stars: true } }))._sum.stars ?? 0;
    const stars = Math.min(r.g.winner === s ? (humans ? 50 : 30) : 12, Math.max(0, 200 - got));
    if (stars > 0) await prisma.starEvent.create({ data: { userId: p.uid, game: "ludo-online", refKey: r.id, stars } }).catch(() => undefined);
    r.stars[p.uid] = stars;
  }
}
/** Un battement : robots, joueuses absentes, départ automatique, ménage. */
export function tick(now = Date.now()) {
  for (const r of rooms.values()) {
    try {
      if (now - r.touched > (r.g?.phase === "over" ? 5 * 60000 : IDLE_MS)) { r.players.forEach((p) => { if (mine.get(p.uid) === r.code) mine.delete(p.uid); }); rooms.delete(r.code); continue; }
      if (!r.g) { if (r.pub && now - r.made > WAIT_MS) begin(r); continue; }
      if (r.g.phase === "over") continue;
      const bot = auto(r);
      if (bot ? now < r.next : now < r.deadline) continue;
      if (!bot) { const p = r.players[r.g.turn]; if (++p.missed >= 2) p.away = true; } // absente : un robot joue pour elle jusqu'à son retour
      const n = r.g.n; r.g = r.g.phase === "roll" ? doRoll(r.g, rnd) : doMove(r.g, botPick(r.g, 2, rnd)); after(r, n);
    } catch (e) { console.error("[ludo]", e); rooms.delete(r.code); }
  }
}
setInterval(() => tick(), 300).unref();
