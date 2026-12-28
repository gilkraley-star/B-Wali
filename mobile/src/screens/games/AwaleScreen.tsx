import React, { useEffect, useRef, useState } from "react";
import { Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { play as snd } from "../../games/sounds";
import { GameState, applyMove, botMove, newGame, playable, simulate } from "../../games/awale";
import { submitBotGame, played } from "../../games/gamesStore";
import { Choice, EndSheet, F, GBtn, Hero, HowTo, Pop, useTimers } from "../../games/kit";

const TOP = [11, 10, 9, 8, 7, 6], BOTTOM = [0, 1, 2, 3, 4, 5];
const SEED = ["rgb(233,196,140)", "rgb(214,170,112)", "rgb(245,214,164)", "rgb(196,150,94)"];
const SPOT: [number, number][] = [[50, 50], [30, 38], [70, 40], [38, 68], [64, 70], [50, 24], [22, 58], [78, 60], [50, 82], [34, 20], [68, 20], [50, 62], [20, 40], [80, 42]];

export default function AwaleScreen({ navigation }: any) {
  const [mode, setMode] = useState<"menu" | "bot" | "amie">("menu"); const [level, setLevel] = useState(2);
  const [g, setG] = useState<GameState>(newGame()); const [busy, setBusy] = useState(false); const [last, setLast] = useState(-1);
  const [msg, setMsg] = useState(""); const [earned, setEarned] = useState(0); const [show, setShow] = useState(false); const [n, setN] = useState(0);
  const { after, clear } = useTimers(); const m = useRef(mode); m.current = mode;
  useEffect(() => { navigation.setOptions({ title: "Awalé 🌰" }); }, []);
  function begin(x: "bot" | "amie") { clear(); setG(newGame()); setBusy(false); setLast(-1); setMsg(""); setShow(false); setEarned(0); setMode(x); }
  const who = (side: number) => (mode === "bot" ? (side ? "Le robot" : "Toi") : side ? "Joueuse 2" : "Joueuse 1");

  function play(i: number, st: GameState) {
    const r = simulate(st.pits, i), t = r.frames.length > 8 ? 140 : 190; setBusy(true); setMsg("");
    r.frames.forEach((fr, k) => after(t * (k + 1), () => { snd("seed"); setG((c) => ({ ...c, pits: fr.pits })); setLast(fr.idx); }));
    after(t * (r.frames.length + 1) + 200, () => {
      const { state: ns, captured } = applyMove(st, i); setG(ns); setLast(-1);
      if (captured) { snd("capture"); setN((x) => x + 1); setMsg(`${m.current === "bot" ? (st.turn ? "Le robot prend" : "Tu prends") : `Joueuse ${st.turn + 1} prend`} ${captured} graines 🌰`); }
      if (ns.over) { after(600, () => { const win = ns.score[0] > ns.score[1]; snd(m.current === "amie" || win ? "win" : "lose"); setShow(true); if (m.current === "bot") submitBotGame("awale", win ? "win" : "loss").then(setEarned); else played("board"); }); return; }
      if (m.current === "bot" && ns.turn === 1) after(650, () => { const b = botMove(ns, [1, 3, 5][level - 1]); if (b >= 0) play(b, ns); });
      else setBusy(false);
    });
  }
  if (mode === "menu") return (
    <ScrollView style={s.c} contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
      <Hero e="🌰" colors={["#C8752E", "#FF8A5B"]} title="Awalé" text="Le grand jeu de graines d'Afrique. Simple à apprendre, malin à jouer." />
      <Text style={s.h}>Force du robot</Text><Choice value={level} onChange={setLevel} items={[[1, "Facile"], [2, "Moyen"], [3, "Fort"]]} />
      <GBtn title="🤖 Contre le robot" onPress={() => begin("bot")} /><GBtn kind="soft" title="👭 À deux sur ce téléphone" style={{ marginTop: 8 }} onPress={() => begin("amie")} />
      <Text style={s.h}>Comment jouer ?</Text>
      <HowTo items={[["👆", "Choisis un trou de ton côté", "Toutes ses graines partent, une par une, dans les trous suivants."], ["🌰", "Prends des graines", "Ta dernière graine tombe en face et le trou en a maintenant 2 ou 3 ? Elles sont à toi, avec les trous d'avant s'ils ont aussi 2 ou 3."], ["🤝", "On ne vide pas l'autre", "Si l'autre n'a plus rien, tu dois lui donner des graines quand tu peux."], ["🏆", "25 graines pour gagner", "Il y a 48 graines en tout."]]} />
    </ScrollView>);
  const ok = !busy && !g.over ? playable(g.pits, g.turn) : []; const w = (Dimensions.get("window").width - 24 - 28 - 25) / 6;
  const pit = (i: number) => { const can = ok.includes(i) && (mode === "amie" || i < 6), k = g.pits[i]; return (
    <TouchableOpacity key={i} disabled={!can} onPress={() => play(i, g)} activeOpacity={0.75} accessibilityLabel={`Trou ${i + 1}, ${k} graines`} style={{ alignItems: "center" }}>
      <View style={[s.pit, { width: w, height: w * 1.35, borderRadius: w / 2 }, can && { borderColor: "rgb(255,216,77)" }, i === last && { borderColor: "rgb(255,255,255)", backgroundColor: "rgb(120,66,28)" }]}>
        {SPOT.slice(0, Math.min(k, 14)).map(([x, y], q) => <View key={q} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: w * 0.23, height: w * 0.23, marginLeft: -w * 0.115, marginTop: -w * 0.115, borderRadius: w, backgroundColor: SEED[(q + i) % 4], borderWidth: 1, borderColor: "rgb(110,62,26)" }} />)}
      </View><Text style={s.n}>{k}</Text>
    </TouchableOpacity>); };
  const bank = (side: 0 | 1) => (
    <View style={[s.bank, g.turn === side && !g.over && { borderColor: "#FF5470" }]}><Text style={s.bankT}>{side && mode === "bot" ? "🤖 " : "👧🏾 "}{who(side)}</Text>
      <View style={s.track}><View style={[s.fill, { width: `${Math.min(100, (g.score[side] / 25) * 100)}%` }]} /></View><Text style={s.score}>{g.score[side]}<Text style={{ fontSize: 12 }}>/25</Text></Text></View>);
  const win = g.score[0] > g.score[1], tie = g.score[0] === g.score[1];
  return (
    <ScrollView style={s.c} contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
      {bank(1)}
      <LinearGradient colors={["rgb(176,104,48)", "rgb(128,70,28)"]} style={s.board}><View style={s.row}>{TOP.map(pit)}</View><View style={s.line} /><View style={s.row}>{BOTTOM.map(pit)}</View></LinearGradient>
      {bank(0)}
      {msg ? <Pop key={n}><Text style={s.msg}>{msg}</Text></Pop> : <Text style={s.msg}>{g.over ? "Partie terminée" : busy ? (mode === "bot" && g.turn === 1 ? "Le robot réfléchit…" : " ") : mode === "bot" ? "À toi ! Touche un trou doré." : `Au tour de ${who(g.turn)}`}</Text>}
      <TouchableOpacity onPress={() => { clear(); setMode("menu"); }}><Text style={s.quit}>‹ Quitter la partie</Text></TouchableOpacity>
      <EndSheet visible={show} win={win || mode === "amie"} earned={earned} title={tie ? "Égalité !" : `${who(win ? 0 : 1)} ${mode === "bot" && win ? "as gagné !" : "gagne !"}`} text={`${g.score[0]} graines contre ${g.score[1]}.`} main="Rejouer" onMain={() => begin(mode as any)} second="Retour" onSecond={() => { setShow(false); setMode("menu"); }} />
    </ScrollView>);
}
const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: "#FFF6F0" }, h: { fontFamily: F.hb, fontSize: 15, color: "#3B1D33", marginTop: 18 },
  board: { borderRadius: 34, padding: 14, marginVertical: 10, borderWidth: 4, borderColor: "rgb(92,48,18)" }, row: { flexDirection: "row", justifyContent: "space-between" }, line: { height: 2, backgroundColor: "rgba(60,28,8,0.35)", marginVertical: 8 },
  pit: { backgroundColor: "rgb(84,44,16)", borderWidth: 3, borderColor: "rgb(100,54,20)", overflow: "hidden" }, n: { color: "rgb(255,233,190)", fontFamily: F.b, fontSize: 13, marginTop: 2 },
  bank: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#fff", borderRadius: 20, padding: 12, borderWidth: 2.5, borderColor: "transparent" }, bankT: { fontFamily: F.b, color: "#3B1D33", width: 104, fontSize: 13 },
  track: { flex: 1, height: 9, borderRadius: 5, backgroundColor: "#F1E0E8", overflow: "hidden" }, fill: { height: 9, borderRadius: 5, backgroundColor: "rgb(200,117,46)" }, score: { fontFamily: F.h, fontSize: 18, color: "#3B1D33" },
  msg: { textAlign: "center", fontFamily: F.hb, color: "#3B1D33", marginTop: 14, fontSize: 15 }, quit: { color: "#6E5C68", textAlign: "center", marginTop: 18, fontFamily: F.s },
});
