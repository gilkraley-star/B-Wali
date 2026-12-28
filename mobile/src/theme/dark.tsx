import React, { createContext, useContext } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import AsyncStorage from "@react-native-async-storage/async-storage";

// MODE SOMBRE. Les écrans gardent leurs couleurs claires dans le code ; en mode sombre, elles sont
// converties ici, au moment de l'affichage : fonds clairs -> foncés, textes foncés -> clairs. Un nouvel
// écran marche donc tout seul. Pour GARDER une couleur telle quelle (plateau de jeu, pion…), l'écrire
// en rgb(…) : seules les couleurs #hex sont converties.
export type ThemeMode = "clair" | "sombre" | "auto";
const KEY = "wali.theme";
let mode: ThemeMode = "clair";
let dark = false;
const subs = new Set<() => void>();

const nightNow = () => { const h = new Date().getHours(); return h >= 19 || h < 6; };
const compute = () => mode === "sombre" || (mode === "auto" && nightNow());
export const isDark = () => dark;
export const themeMode = () => mode;
export const onTheme = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
/** Recalcule (utile en mode auto quand la nuit tombe ou que l'appli revient au premier plan). */
export function refreshTheme() { const d = compute(); if (d !== dark) { dark = d; subs.forEach((f) => f()); } }
export async function loadTheme() {
  try { const v = await AsyncStorage.getItem(KEY); if (v === "sombre" || v === "auto" || v === "clair") mode = v; } catch {}
  dark = compute();
}
export async function setThemeMode(m: ThemeMode) { mode = m; refreshTheme(); try { await AsyncStorage.setItem(KEY, m); } catch {} }

export const DARK_BG = "#170F16", DARK_CARD = "#261B25", DARK_TEXT = "#F6EAF1", DARK_MUTED = "#BDADB8", DARK_LINE = "#43323F";

function parse(c: string): [number, number, number] | null {
  let h = c.slice(1);
  if (h.length === 3) h = h.split("").map((x) => x + x).join("");
  if (h.length !== 6 || /[^0-9a-f]/i.test(h)) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
}
function lum([r, g, b]: number[]) { const f = (x: number) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); }
function hsl([r, g, b]: number[]) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hex(h: number, s: number, l: number) {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0"); };
  return "#" + f(0) + f(8) + f(4);
}
const memo = (fn: (c: string) => string) => { const m = new Map<string, string>(); return (c: any) => { if (typeof c !== "string") return c; let v = m.get(c); if (v === undefined) { v = fn(c); m.set(c, v); } return v; }; };

export const bgDark = memo((c) => {
  const w = /^rgba\(255, ?255, ?255, ?([\d.]+)\)$/.exec(c);
  if (w) return parseFloat(w[1]) >= 0.6 ? `rgba(38,27,37,${w[1]})` : c;
  if (c === "white") return DARK_CARD;
  if (c[0] !== "#") return c;
  const p = parse(c); if (!p) return c;
  const up = c.toUpperCase();
  if (c === DARK_BG || c === DARK_CARD || c === DARK_LINE) return c; // déjà sombre (en-têtes de navigation)
  if (up === "#FFF6F0") return DARK_BG;
  if (up === "#FFF" || up === "#FFFFFF") return DARK_CARD;
  const L = lum(p); const [h, s, l] = hsl(p);
  if (L > 0.45) return l > 0.8 ? hex(h, Math.min(s, 0.32), 0.21) : hex(h, Math.min(s, 0.5), 0.27);
  if (L < 0.03) return "#5C3A52"; // prune (bouton choisi) : reste visible sur fond noir
  return c;
});
export const textDark = memo((c) => {
  if (c === "black") return DARK_TEXT;
  if (c[0] !== "#") return c;
  const p = parse(c); if (!p) return c;
  if (lum(p) >= 0.3) return c;
  const [h, s, l] = hsl(p);
  if (s < 0.38 || l < 0.2) return l < 0.37 ? DARK_TEXT : DARK_MUTED;
  return hex(h, Math.min(s, 0.85), 0.74);
});
export const lineDark = memo((c) => {
  if (c[0] !== "#") return c;
  const p = parse(c); if (!p) return c;
  const L = lum(p);
  return L > 0.6 ? DARK_LINE : L < 0.05 ? DARK_TEXT : c;
});
const LINES = ["borderColor", "borderTopColor", "borderBottomColor", "borderLeftColor", "borderRightColor"];

function mapStyle(style: any, text: boolean, defColor?: string) {
  const f: any = StyleSheet.flatten(style) || {};
  const o: any = { ...f };
  if (f.backgroundColor) o.backgroundColor = bgDark(f.backgroundColor);
  for (const k of LINES) if (f[k]) o[k] = lineDark(f[k]);
  if (text) { if (f.color) o.color = textDark(f.color); else if (defColor) o.color = defColor; }
  return o;
}

const InText = createContext(false);
function patch(C: any, wrap: (orig: any) => any) {
  if (!C || typeof C.render !== "function" || C.__waliDark) return;
  C.__waliDark = true; const orig = C.render; C.render = wrap(orig);
}
patch(View, (orig) => function (this: any, props: any, ref: any) { return orig.call(this, dark && props.style ? { ...props, style: mapStyle(props.style, false) } : props, ref); });
patch(ScrollView, (orig) => function (this: any, props: any, ref: any) {
  if (!dark) return orig.call(this, props, ref);
  return orig.call(this, { ...props, style: mapStyle(props.style, false), contentContainerStyle: props.contentContainerStyle ? mapStyle(props.contentContainerStyle, false) : props.contentContainerStyle }, ref);
});
patch(TextInput, (orig) => function (this: any, props: any, ref: any) { return orig.call(this, dark ? { ...props, style: mapStyle(props.style, true, DARK_TEXT), keyboardAppearance: "dark" } : props, ref); });
patch(Text, (orig) => function (this: any, props: any, ref: any) {
  const nested = useContext(InText); // un mot dans une phrase garde la couleur de la phrase
  if (!dark) return orig.call(this, props, ref);
  return <InText.Provider value>{orig.call(this, { ...props, style: mapStyle(props.style, true, nested ? undefined : DARK_TEXT) }, ref)}</InText.Provider>;
});
// Un dégradé vif porte du texte blanc : on ne le touche pas. Seuls les dégradés pâles deviennent sombres.
const pale = (cs: any[]) => cs.every((c) => typeof c === "string" && bgDark(c) !== c);
const LG: any = (LinearGradient as any)?.prototype;
if (LG?.render && !LG.__waliDark) {
  LG.__waliDark = true; const orig = LG.render;
  LG.render = function () { return orig.call(dark ? Object.assign(Object.create(this), { props: { ...this.props, colors: pale(this.props.colors) ? this.props.colors.map(bgDark) : this.props.colors } }) : this); };
}
