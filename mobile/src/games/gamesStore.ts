// Progression des jeux : tout marche SANS internet. Les résultats attendent dans une file et partent au serveur
// dès qu'il y a du réseau ; c'est le SERVEUR qui calcule et donne les étoiles.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "../api/client";

const K_QUEUE = "bewali.games.queue";
const K_LOCAL = "bewali.games.local";

export interface LocalGames {
  stars: number; // estimation affichée hors ligne ; remplacée par le total du serveur dès qu'on est connectée
  streak?: number; lastDay?: string; // jours de jeu d'affilée
  today?: { day: string; n: Record<string, number>; got: number[] }; // ce qui a été joué aujourd'hui, missions déjà payées
  best?: Record<string, number>; // records et niveaux des petits jeux
  open: Record<string, number>; // quiz-culture, quiz-english, mm-fr, mm-en → niveau le plus haut ouvert
}
const DEFAULT: LocalGames = { stars: 0, open: { "quiz-culture": 1, "quiz-english": 1, "mm-fr": 1, "mm-en": 1 } };

export async function loadLocal(): Promise<LocalGames> {
  try {
    const raw = await AsyncStorage.getItem(K_LOCAL);
    return raw ? { ...DEFAULT, ...JSON.parse(raw) } : DEFAULT;
  } catch { return DEFAULT; }
}
async function saveLocal(g: LocalGames) { await AsyncStorage.setItem(K_LOCAL, JSON.stringify(g)); }

type Job = { path: string; body: any };
async function getQueue(): Promise<Job[]> {
  try { return JSON.parse((await AsyncStorage.getItem(K_QUEUE)) || "[]"); } catch { return []; }
}
async function setQueue(q: Job[]) { await AsyncStorage.setItem(K_QUEUE, JSON.stringify(q)); }

// Une seule opération à la fois : un résultat ajouté pendant un envoi n'est plus perdu.
let chain: Promise<any> = Promise.resolve();
function lock<T>(f: () => Promise<T>): Promise<T> { const r = chain.then(f, f); chain = r.catch(() => undefined); return r; }

/** Envoie ce qui attend. S'arrête au premier échec réseau (on réessaiera plus tard). */
export function syncGames(): Promise<void> { return lock(doSync); }
async function doSync(): Promise<void> {
  const q = await getQueue();
  const rest: Job[] = [];
  let failed = false;
  for (const job of q) {
    if (failed) { rest.push(job); continue; }
    try { await apiRequest(job.path, { method: "POST", body: job.body, silent: true }); }
    catch (e: any) {
      if (e?.status === 404) { rest.push(job); continue; } // serveur pas encore à jour : on garde le résultat
      if (e?.status && e.status < 500 && e.status !== 401 && e.status !== 429) continue; /* refus définitif : on abandonne ce résultat */ failed = true; rest.push(job); }
  }
  await setQueue(rest);
  try {
    const me = await apiRequest<{ totalStars: number; open: Record<string, number> }>("/games/me", { silent: true });
    const local = await loadLocal();
    const open = { ...local.open };
    for (const k of Object.keys(me.open)) open[k] = Math.max(open[k] || 1, me.open[k]);
    await saveLocal({ ...local, stars: Math.max(me.totalStars, queueIsEmpty(rest) ? me.totalStars : local.stars), open });
  } catch { /* hors ligne */ }
}

async function enqueue(job: Job) { await lock(async () => { const q = await getQueue(); q.push(job); await setQueue(q.slice(-200)); }); syncGames().catch(() => {}); }

/** Fin d'un niveau de quiz. Renvoie les étoiles estimées (le serveur confirmera). */
export async function submitQuiz(kind: "culture" | "english", level: number, answers: boolean[], right: number): Promise<number> {
  const key = "quiz-" + kind;
  const local = await loadLocal();
  const earned = right * 6;
  local.stars += earned;
  if (right >= 4) local.open[key] = Math.max(local.open[key] || 1, level + 1);
  await saveLocal(local);
  await enqueue({ path: "/games/quiz", body: { kind, level, answers } });
  return earned;
}

export async function submitMotsMeles(lang: "fr" | "en", serie: number, found: string[]): Promise<number> {
  const key = "mm-" + lang;
  const local = await loadLocal();
  local.stars += 20;
  local.open[key] = Math.max(local.open[key] || 1, serie + 1);
  await saveLocal(local);
  await enqueue({ path: "/games/mots-meles", body: { lang, serie, found } });
  await played("mm");
  return 20;
}

export async function submitBotGame(game: "awale" | "ludo", result: "win" | "loss"): Promise<number> {
  const local = await loadLocal();
  const earned = result === "win" ? 30 : 10;
  local.stars += earned;
  await saveLocal(local);
  const clientId = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  await enqueue({ path: "/games/bot", body: { game, result, clientId } });
  await played("board");
  return earned;
}

const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

/** Quiz à choix multiples. L'étoile estimée ne compte que les bonnes réponses au-delà du meilleur score. */
export async function submitQuiz2(kind: "culture" | "english", level: number, answers: number[], right: number): Promise<number> {
  const key = "quiz-" + kind, bk = `q2-${kind}-${level}`;
  const g = await loadLocal(); g.best = { ...g.best };
  const earned = Math.max(0, right - (g.best[bk] || 0)) * 5;
  g.best[bk] = Math.max(g.best[bk] || 0, right); g.stars += earned;
  if (right >= 6) g.open = { ...g.open, [key]: Math.max(g.open[key] || 1, level + 1) };
  await saveLocal(g); await enqueue({ path: "/games/quiz2", body: { kind, level, answers } });
  await played(kind === "english" ? "english" : "quiz");
  return earned;
}
/** Petit jeu terminé avec 1 à 3 étoiles. */
export async function submitPlay(game: "fruits" | "memory" | "mot" | "salon", stars: 1 | 2 | 3): Promise<number> {
  const g = await loadLocal(); g.stars += stars * 8; await saveLocal(g);
  await enqueue({ path: "/games/play", body: { game, stars, clientId: newId() } });
  await played(game);
  return stars * 8;
}
export async function setBest(key: string, v: number) { const g = await loadLocal(); if (v > (g.best?.[key] || 0)) { g.best = { ...g.best, [key]: v }; await saveLocal(g); } }

// --- Missions du jour et jours d'affilée ---
export interface Mission { id: string; e: string; t: string; route: string; params?: any; n: number }
const MISSIONS: Mission[] = [
  { id: "quiz", e: "🧠", t: "Finis un quiz de culture", route: "Quiz", params: { kind: "culture" }, n: 1 },
  { id: "english", e: "🇬🇧", t: "Finis un quiz d'anglais", route: "Quiz", params: { kind: "english" }, n: 1 },
  { id: "mm", e: "🔎", t: "Finis une grille de mots mêlés", route: "MotsMeles", n: 1 },
  { id: "fruits", e: "🥭", t: "Gagne un niveau du Panier de fruits", route: "Fruits", n: 1 },
  { id: "memory", e: "🎴", t: "Finis une partie de Mémoire", route: "Memory", n: 1 },
  { id: "mot", e: "🔤", t: "Trouve un mot secret", route: "MotSecret", n: 1 },
  { id: "salon", e: "💇🏾‍♀️", t: "Termine une journée au salon", route: "Salon", n: 1 },
  { id: "board", e: "🎲", t: "Joue une partie de Ludo ou d'Awalé", route: "Awale", n: 1 },
];
export function missionsOf(day = dayKey()): Mission[] {
  let h = 0; for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const a = MISSIONS.slice(); for (let i = a.length - 1; i > 0; i--) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; const j = (h >>> 8) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, 3);
}
export function todayOf(g: LocalGames) { return g.today?.day === dayKey() ? g.today : { day: dayKey(), n: {}, got: [] }; }
export function streakOf(g: LocalGames) { const y = new Date(); y.setDate(y.getDate() - 1); return g.lastDay === dayKey() || g.lastDay === dayKey(y) ? g.streak || 0 : 0; }
/** À appeler à la fin de chaque partie : jours d'affilée et missions. */
export async function played(id: string) {
  const g = await loadLocal(); const t = todayOf(g);
  if (g.lastDay !== t.day) { g.streak = streakOf(g) + 1; g.lastDay = t.day; }
  const today = { day: t.day, n: { ...t.n, [id]: (t.n[id] || 0) + 1 }, got: t.got.slice() };
  const paid: Job[] = [];
  missionsOf(t.day).forEach((m, i) => { if (!today.got.includes(i) && (today.n[m.id] || 0) >= m.n) { today.got.push(i); g.stars += 20; paid.push({ path: "/games/play", body: { game: "mission", stars: 1, clientId: `mission-${t.day}-${i}` } }); } });
  g.today = today; await saveLocal(g);
  for (const j of paid) await enqueue(j);
}

function queueIsEmpty(q: Job[]) { return q.length === 0; }
