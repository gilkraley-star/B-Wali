import React, { useEffect, useState } from "react";
import { Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Mark, judge, secretOf } from "../../games/secret";
import { play as snd } from "../../games/sounds";
import { loadLocal, setBest, submitPlay } from "../../games/gamesStore";
import { EndSheet, F, GBtn, Hero, HowTo, Pop, Shake } from "../../games/kit";
const KEYS = ["AZERTYUIOP", "QSDFGHJKLM", "⌫WXCVBN✓"]; const BG: Record<Mark, string> = { ok: "rgb(47,184,114)", near: "rgb(240,168,30)", no: "rgb(150,130,142)" };
export default function MotSecretScreen({ navigation }: any) {
  const [n, setN] = useState<number | null>(null); const [at, setAt] = useState(0); const [rows, setRows] = useState<string[]>([]); const [cur, setCur] = useState(""); const [tip, setTip] = useState(false); const [bad, setBad] = useState(0); const [end, setEnd] = useState<null | { win: boolean; st: 1 | 2 | 3; earned: number }>(null);
  useEffect(() => { navigation.setOptions({ title: "Mot secret 🔤" }); loadLocal().then((g) => setAt(g.best?.["mot"] || 0)); }, []);
  const start = (x: number) => { setN(x); setRows([]); setCur(""); setTip(false); setEnd(null); };
  if (n === null) return (<ScrollView style={s.c} contentContainerStyle={{ padding: 18 }}><Hero e="🔤" colors={["#FF5470", "#8E5CFF"]} title={`Mot n° ${at + 1}`} text="Devine le mot de 5 lettres en 6 essais." /><GBtn title="▶ Jouer" onPress={() => start(at)} /><HowTo items={[["🟩", "Lettre verte", "La bonne lettre, à la bonne place."], ["🟧", "Lettre orange", "Elle est dans le mot, mais ailleurs."], ["⬜", "Lettre grise", "Elle n'est pas dans le mot."]]} /><Text style={s.mut}>Les mots sont écrits sans accent : ÉCOLE devient ECOLE.</Text></ScrollView>);
  const { w, hint } = secretOf(n); const know: Record<string, Mark> = {}; rows.forEach((r) => judge(r, w).forEach((m, i) => { const o = know[r[i]]; if (o !== "ok" && !(o === "near" && m === "no")) know[r[i]] = m; }));
  async function key(k: string) {
    if (end) return; if (k === "⌫") { setCur(cur.slice(0, -1)); return; } if (k !== "✓") { if (cur.length < 5) { setCur(cur + k); snd("tap"); } return; }
    if (cur.length < 5) { setBad(bad + 1); return; } const r = [...rows, cur], win = cur === w; setRows(r); setCur(""); snd(win ? "win" : r.length >= 6 ? "lose" : "move");
    if (win || r.length >= 6) { const st = (tip ? 1 : r.length <= 3 ? 3 : r.length <= 5 ? 2 : 1) as 1 | 2 | 3; await setBest("mot", n! + 1); setAt((a) => Math.max(a, n! + 1)); const earned = win ? await submitPlay("mot", st) : 0; setTimeout(() => setEnd({ win, st, earned }), 700); } else if (r.length === 6) setBad(bad + 1);
  }
  const W = Math.min(Dimensions.get("window").width, 440), c = Math.min(54, (W - 90) / 5), kw = (W - 16 - 9 * 4) / 10;
  return (
    <View style={s.c}><ScrollView contentContainerStyle={{ alignItems: "center", paddingVertical: 14, paddingBottom: 30 }}>
      {Array.from({ length: 6 }, (_, r) => { const g = rows[r], m = g ? judge(g, w) : null, t = g || (r === rows.length ? cur : ""); return (
        <Shake key={r} n={r === rows.length ? bad : 0} style={{ flexDirection: "row", gap: 6, marginBottom: 6 }}>{[0, 1, 2, 3, 4].map((i) => { const box = <View style={[s.box, { width: c, height: c }, !!t[i] && !m && { borderColor: "#FF5470" }, m && { backgroundColor: BG[m[i]], borderColor: BG[m[i]] }]}><Text style={[s.let, m && { color: "#fff" }]}>{t[i] || ""}</Text></View>; return m ? <Pop key={i + "m"} delay={i * 110}>{box}</Pop> : <View key={i}>{box}</View>; })}</Shake>); })}
      {tip ? <Text style={s.tip}>💡 {hint}</Text> : <TouchableOpacity onPress={() => setTip(true)}><Text style={s.ask}>💡 Voir l'indice</Text></TouchableOpacity>}
      {KEYS.map((row) => <View key={row} style={{ flexDirection: "row", gap: 4, marginTop: 6 }}>{[...row].map((k) => { const m = know[k], wide = k === "⌫" || k === "✓"; return <TouchableOpacity key={k} onPress={() => key(k)} style={[s.key, { width: wide ? kw * 1.8 : kw }, m && { backgroundColor: BG[m], opacity: m === "no" ? 0.55 : 1 }, k === "✓" && { backgroundColor: "#FF5470" }]} accessibilityLabel={k === "⌫" ? "Effacer" : k === "✓" ? "Valider" : k}><Text style={[s.keyT, (m || k === "✓") && { color: "#fff" }]}>{k}</Text></TouchableOpacity>; })}</View>)}
      <TouchableOpacity onPress={() => setN(null)}><Text style={s.quit}>‹ Quitter</Text></TouchableOpacity></ScrollView>
      <EndSheet visible={!!end} win={!!end?.win} stars={end?.win ? end.st : 0} earned={end?.earned} title={end?.win ? "Trouvé !" : `C'était ${w}`} text={hint} main="Mot suivant ▶" onMain={() => start(n + 1)} second="Retour" onSecond={() => { setEnd(null); setN(null); }} /></View>);
}
const s = StyleSheet.create({ c: { flex: 1, backgroundColor: "#FFF6F0" }, mut: { color: "#6E5C68", marginTop: 14, textAlign: "center" }, box: { borderRadius: 14, borderWidth: 2.5, borderColor: "#EBD5DD", backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }, let: { fontFamily: F.h, fontSize: 24, color: "#3B1D33" }, ask: { color: "#8E5CFF", fontFamily: F.b, padding: 10 }, tip: { fontFamily: F.s, color: "#3B1D33", padding: 10, textAlign: "center" }, key: { height: 48, borderRadius: 10, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#F0DDE4" }, keyT: { fontFamily: F.b, fontSize: 16, color: "#3B1D33" }, quit: { color: "#6E5C68", fontFamily: F.s, marginTop: 18 } });
