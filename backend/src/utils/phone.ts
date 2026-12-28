import { AFRICA } from "../data/africa";
// Numéros de téléphone : rangés tous de la même façon (+indicatif + numéro), pour qu'un même numéro écrit
// "70 12 34 56", "0023670123456" ou "+236 70 12 34 56" soit reconnu, dans les 54 pays.
// Dans ces pays, le premier 0 fait partie du numéro : on le garde aussi à l'international.
const KEEP_ZERO = ["CI", "CG", "GA", "BJ"];
export function normalizePhone(raw: string, country = "CF"): string | null {
  let s = (raw || "").trim().replace(/[\s.\-()/]/g, "");
  if (!s) return null;
  if (s.startsWith("00")) s = "+" + s.slice(2);
  if (s.startsWith("+")) return /^\+\d{8,15}$/.test(s) ? s : null;
  if (!/^\d+$/.test(s)) return null;
  const c = AFRICA.find((x) => x.code === country) || AFRICA[0];
  if (c.code === "CF") return s.length === 8 ? "+236" + s : s.startsWith("236") && s.length === 11 ? "+" + s : null;
  if (s.startsWith(c.dial) && s.length >= c.dial.length + 7 && s.length > 9) return "+" + s;
  if (s.startsWith("0") && !KEEP_ZERO.includes(c.code)) s = s.slice(1);
  return s.length >= 6 && s.length <= 11 ? "+" + c.dial + s : null;
}
/** À la connexion on ne connaît pas encore le pays : toutes les écritures possibles du numéro (Centrafrique d'abord). */
export function phoneCandidates(raw: string): string[] {
  return [...new Set(AFRICA.map((c) => normalizePhone(raw, c.code)).filter(Boolean) as string[])];
}
export const looksLikeEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
