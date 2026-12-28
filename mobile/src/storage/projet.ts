import AsyncStorage from "@react-native-async-storage/async-storage";
// « Mon projet » : tout reste sur le téléphone (étapes cochées, calcul de prix, cahier de ventes, épargne).
export interface Activity { id: string; slug: string; title: string; icon: string; capitalMinFcfa: number; capitalText?: string | null; currency?: string; rate?: number; country?: string; summary: string; needsMd: string; stepsMd: string; risksMd: string; courseSlug?: string | null; sources: any[] }
export interface Entry { id: string; d: string; kind: "V" | "D"; label: string; amount: number }
export interface Projet { a: Activity; startedAt: string; done: string[]; calc: { matos: string; autres: string; parts: string; prix: string }; goal: number; saved: number; entries: Entry[] }
const KEY = "wali.projet.v1";
export const loadProjet = async (): Promise<Projet | null> => { try { const r = await AsyncStorage.getItem(KEY); return r ? JSON.parse(r) : null; } catch { return null; } };
export const saveProjet = (p: Projet) => AsyncStorage.setItem(KEY, JSON.stringify(p)).catch(() => {});
export const clearProjet = () => AsyncStorage.removeItem(KEY).catch(() => {});
export const newProjet = (a: Activity): Projet => ({ a, startedAt: new Date().toISOString(), done: [], calc: { matos: "", autres: "", parts: "", prix: "" }, goal: 0, saved: 0, entries: [] });
export interface Phase { title: string; steps: string[] }
/** « TITRE : » puis « 1. étape » -> phases à cocher. */
export function phasesOf(md: string): Phase[] {
  const out: Phase[] = [];
  for (const raw of md.split("\n")) {
    const l = raw.trim(); if (!l) continue;
    const m = l.match(/^(?:\d+[.)]|[•\-])\s*(.*)$/);
    if (!m && /:$/.test(l) && l === l.toUpperCase()) { out.push({ title: l.replace(/\s*:$/, ""), steps: [] }); continue; }
    if (!out.length) out.push({ title: "MON PLAN", steps: [] });
    out[out.length - 1].steps.push(m ? m[1] : l);
  }
  return out.filter((p) => p.steps.length);
}
export const amount = (n: number, cur?: string) => (Math.round(n * 100) / 100).toString().replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " " + (cur || "F CFA");
export const num = (x: string) => { const v = parseFloat((x || "").replace(/\s/g, "").replace(",", ".")); return isFinite(v) && v >= 0 ? v : 0; };
