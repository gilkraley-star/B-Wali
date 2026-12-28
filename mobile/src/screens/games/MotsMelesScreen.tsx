import React, { useEffect, useMemo, useRef, useState } from "react";
import { Dimensions, PanResponder, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { play as snd } from "../../games/sounds";
import { MM_MAX_SERIES, MmLang, buildPuzzle, matchSelection } from "../../games/motsMeles";
import { loadLocal, submitMotsMeles } from "../../games/gamesStore";
import { Choice, EndSheet, F, GBtn, Hero, Pop } from "../../games/kit";

const PAL = ["#FF9AA8", "#8FDDA5", "#FFE17A", "#9CC4FF", "#D3B5FF", "#FFB98A", "#9BE3E0", "#F5A8E0"];
const TIERS = ["Débutante", "Confirmée", "Experte", "Championne"];
type C = [number, number];

export default function MotsMelesScreen({ navigation }: any) {
  const [lang, setLang] = useState<MmLang>("fr"); const [open, setOpen] = useState(1); const [serie, setSerie] = useState(1); const [playing, setPlaying] = useState(false);
  const [found, setFound] = useState<{ word: string; cells: C[]; color: number }[]>([]); const [sel, setSel] = useState<C[]>([]); const [msg, setMsg] = useState(""); const [n, setN] = useState(0);
  const [hint, setHint] = useState<string | null>(null); const [hints, setHints] = useState(2); const [done, setDone] = useState(false); const [earned, setEarned] = useState(0); const [drag, setDrag] = useState(false);
  useEffect(() => { navigation.setOptions({ title: "Mots mêlés 🔎" }); }, []);
  useEffect(() => { loadLocal().then((g) => { const o = Math.min(MM_MAX_SERIES, g.open["mm-" + lang] || 1); setOpen(o); setSerie(o); }); }, [lang]);
  const P = useMemo(() => buildPuzzle(serie, lang), [serie, lang]);
  const box = Math.min(Dimensions.get("window").width - 36, 420), cell = (box - 16) / P.size;
  const start = (x: number) => { setSerie(x); setFound([]); setSel([]); setMsg(""); setHint(null); setHints(2); setDone(false); setPlaying(true); };

  const S = useRef<any>({}); S.current = { P, cell, found, sel, lang, serie, open };
  const from = useRef<C | null>(null);
  const cellAt = (x: number, y: number): C => { const { P, cell } = S.current; const f = (v: number) => Math.max(0, Math.min(P.size - 1, Math.floor((v - 8) / cell))); return [f(y), f(x)]; };
  /** Ligne droite (8 sens) la plus proche du doigt. */
  const line = (a: C, b: C): C[] => { const { P } = S.current; const dr = b[0] - a[0], dc = b[1] - a[1]; if (!dr && !dc) return [a]; const ang = Math.round(Math.atan2(dr, dc) / (Math.PI / 4)); const sr = Math.round(Math.sin((ang * Math.PI) / 4)), sc = Math.round(Math.cos((ang * Math.PI) / 4)); const len = Math.max(Math.abs(dr), Math.abs(dc)); const out: C[] = []; for (let k = 0; k <= len; k++) { const r = a[0] + sr * k, c = a[1] + sc * k; if (r < 0 || c < 0 || r >= P.size || c >= P.size) break; out.push([r, c]); } return out; };
  async function release() {
    const { P, found, sel, lang, serie } = S.current; from.current = null; setDrag(false); setSel([]);
    if (sel.length < 2) return;
    const a = sel[0], b = sel[sel.length - 1], w = matchSelection(P, a[0], a[1], b[0], b[1]);
    if (!w || found.some((f: any) => f.word === w.word)) { setMsg(lang === "en" ? "Not in the list. Try again!" : "Pas dans la liste. Essaie encore !"); return; }
    const nf = [...found, { word: w.word, cells: sel, color: found.length % PAL.length }];
    snd("found"); setFound(nf); setHint(null); setN((x) => x + 1); setMsg(`${w.emoji} ${w.word} : ${w.def}`);
    if (nf.length === P.words.length) { setEarned(await submitMotsMeles(lang, serie, nf.map((x) => x.word))); setOpen((o) => Math.min(MM_MAX_SERIES, Math.max(o, serie + 1))); setTimeout(() => { snd("win"); setDone(true); }, 1100); }
  }
  const rel = useRef(release); rel.current = release;
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onStartShouldSetPanResponderCapture: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => { const c = cellAt(e.nativeEvent.locationX, e.nativeEvent.locationY); from.current = c; origin.current = { x: e.nativeEvent.pageX - e.nativeEvent.locationX, y: e.nativeEvent.pageY - e.nativeEvent.locationY }; setDrag(true); setSel([c]); snd("tap"); },
    onPanResponderMove: (e) => { if (!from.current) return; const l = line(from.current, cellAt(e.nativeEvent.pageX - origin.current.x, e.nativeEvent.pageY - origin.current.y)); setSel((o) => (o.length === l.length && o[o.length - 1][0] === l[l.length - 1][0] && o[o.length - 1][1] === l[l.length - 1][1] ? o : l)); },
    onPanResponderRelease: () => rel.current(), onPanResponderTerminate: () => { from.current = null; setDrag(false); setSel([]); },
  })).current; const origin = useRef({ x: 0, y: 0 });

  if (!playing) return (
    <ScrollView style={s.c} contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
      <Hero e="🔎" colors={["#1FA868", "#4CC9A0"]} title={`Grille ${open}`} text={`${TIERS[P.tier]} · glisse ton doigt sur les lettres pour entourer un mot.`} />
      <Choice value={lang} onChange={setLang} items={[["fr", "Français"], ["en", "English"]]} />
      <GBtn title={`▶ Jouer la grille ${open}`} onPress={() => start(open)} />
      {open > 1 ? <><Text style={s.h}>Rejouer une grille</Text><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}>{Array.from({ length: Math.min(12, open - 1) }, (_, i) => open - 1 - i).map((x) => <TouchableOpacity key={x} style={s.jump} onPress={() => start(x)}><Text style={s.jumpT}>{x}</Text></TouchableOpacity>)}</View></> : null}
      <Text style={s.mut}>Chaque mot trouvé t'apprend quelque chose. Plus tu avances, plus la grille est grande et plus les mots se cachent.</Text>
    </ScrollView>);
  const col = new Map<string, number>(); found.forEach((f) => f.cells.forEach(([r, c]) => col.set(r + "," + c, f.color)));
  const on = new Set(sel.map((x) => x.join())); const hw = hint ? P.words.find((w) => w.word === hint) : null;
  return (
    <View style={s.c}>
      <ScrollView scrollEnabled={!drag} contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}><Text style={s.top}>Grille {serie} · {found.length}/{P.words.length}</Text>
          <TouchableOpacity disabled={!hints || done} onPress={() => { const w = P.words.find((w) => !found.some((f) => f.word === w.word)); if (w) { setHint(w.word); setHints(hints - 1); snd("tap"); } }} style={[s.hint, !hints && { opacity: 0.4 }]}><Text style={s.hintT}>💡 Indice ({hints})</Text></TouchableOpacity></View>
        <View style={{ width: box, height: box, alignSelf: "center" }}>
          <View style={s.grid} pointerEvents="none">{P.grid.map((row, r) => <View key={r} style={{ flexDirection: "row" }}>{row.map((ch, c) => { const k = r + "," + c, f = col.get(k), sl = on.has(k), h = hw && hw.r === r && hw.c === c; return (
            <View key={c} style={{ width: cell, height: cell, padding: 1.5 }}><View style={{ flex: 1, borderRadius: cell * 0.28, alignItems: "center", justifyContent: "center", backgroundColor: sl ? "#FF5470" : f != null ? PAL[f] : "#F7EFF4", borderWidth: h ? 3 : 0, borderColor: "rgb(255,180,0)" }}><Text style={{ fontFamily: F.h, fontSize: cell * 0.46, color: sl ? "#fff" : "#3B1D33" }}>{ch}</Text></View></View>); })}</View>)}</View>
          <View style={StyleSheet.absoluteFill} {...pan.panHandlers} accessibilityLabel="Grille de lettres" />
        </View>
        <Pop key={n} style={s.msg}><Text style={{ color: "#3B1D33", lineHeight: 20, fontFamily: F.s, textAlign: "center" }}>{msg || (lang === "en" ? "Slide your finger over a word." : "Glisse ton doigt de la première à la dernière lettre d'un mot.")}</Text></Pop>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7, justifyContent: "center" }}>{P.words.map((w) => { const f = found.find((x) => x.word === w.word); return <View key={w.word} style={[s.word, f && { backgroundColor: PAL[f.color] }]}><Text style={{ fontFamily: F.b, color: "#3B1D33", fontSize: 13, textDecorationLine: f ? "line-through" : "none" }}>{w.emoji} {w.word}</Text></View>; })}</View>
        <TouchableOpacity onPress={() => setPlaying(false)}><Text style={s.quit}>‹ Quitter cette grille</Text></TouchableOpacity>
      </ScrollView>
      <EndSheet visible={done} win stars={hints === 2 ? 3 : hints === 1 ? 2 : 1} earned={earned} title="Grille terminée !" text={`${P.words.length} mots trouvés.`} main="Grille suivante ▶" onMain={() => start(Math.min(MM_MAX_SERIES, serie + 1))} second="Retour" onSecond={() => { setDone(false); setPlaying(false); }} />
    </View>);
}
const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: "#FFF6F0" }, h: { fontFamily: F.hb, fontSize: 15, color: "#3B1D33", marginTop: 20 }, mut: { color: "#6E5C68", fontSize: 12.5, lineHeight: 18, marginTop: 16 },
  jump: { backgroundColor: "#fff", borderRadius: 14, minWidth: 48, paddingVertical: 10, alignItems: "center" }, jumpT: { fontFamily: F.b, color: "#3B1D33" }, top: { fontFamily: F.hb, color: "#3B1D33", fontSize: 15 },
  hint: { backgroundColor: "#FFD84D", borderRadius: 999, paddingHorizontal: 13, paddingVertical: 8 }, hintT: { fontFamily: F.b, color: "#3B1D33", fontSize: 13 }, grid: { flex: 1, backgroundColor: "#fff", borderRadius: 24, padding: 8 },
  msg: { backgroundColor: "#fff", borderRadius: 18, padding: 13, minHeight: 48, marginVertical: 12, justifyContent: "center" }, word: { backgroundColor: "#fff", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 }, quit: { color: "#6E5C68", textAlign: "center", marginTop: 20, fontFamily: F.s },
});
