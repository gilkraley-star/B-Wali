import React, { useEffect, useRef, useState } from "react";
import { Animated, Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { THEMES } from "../../games/vocab";
import { play as snd } from "../../games/sounds";
import { submitPlay } from "../../games/gamesStore";
import { Choice, EndSheet, F, GBtn, Hero, Pop, useTimers } from "../../games/kit";

interface Card { id: number; pair: number; big: string; small?: string }
const mix = <T,>(a: T[]) => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const SETS = ["Animaux", "Nourriture", "Maison", "Nature", "Vêtements"];
function Tile({ c, up, ok, w, h, onPress }: { c: Card; up: boolean; ok: boolean; w: number; h: number; onPress: () => void }) {
  const v = useRef(new Animated.Value(0)).current; const [face, setFace] = useState(false);
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 110, useNativeDriver: true }).start(() => { setFace(up); Animated.timing(v, { toValue: 0, duration: 130, useNativeDriver: true }).start(); }); }, [up]);
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} disabled={up} accessibilityLabel={up ? c.small || c.big : "Carte cachée"}>
      <Animated.View style={{ width: w, height: h, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: face ? (ok ? "#DDF5E8" : "#fff") : "rgb(142,92,255)", borderWidth: 3, borderColor: face ? (ok ? "#2FB872" : "#F3C9CF") : "rgb(176,140,255)", transform: [{ scaleX: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.02] }) }] }}>
        {face ? <Text style={c.small ? { fontFamily: F.b, color: "#3B1D33", fontSize: Math.min(17, (w * 1.55) / Math.max(4, c.small.length)), textAlign: "center" } : { fontSize: w * 0.5 }}>{c.small || c.big}</Text> : <Text style={{ fontSize: w * 0.34, opacity: 0.9 }}>💗</Text>}
      </Animated.View>
    </TouchableOpacity>);
}
export default function MemoryScreen({ navigation }: any) {
  const [mode, setMode] = useState<"img" | "en">("img"); const [size, setSize] = useState(8); const [cards, setCards] = useState<Card[] | null>(null);
  const [up, setUp] = useState<number[]>([]); const [ok, setOk] = useState<number[]>([]); const [tries, setTries] = useState(0); const [sec, setSec] = useState(0); const [earned, setEarned] = useState(0); const [done, setDone] = useState(false); const [learn, setLearn] = useState(""); const { after, clear } = useTimers();
  useEffect(() => { navigation.setOptions({ title: "Mémoire 🎴" }); }, []);
  useEffect(() => { if (!cards || done) return; const t = setInterval(() => setSec((x) => x + 1), 1000); return () => clearInterval(t); }, [!!cards, done]);
  function start() {
    clear(); const pool = mix(THEMES.filter((t) => SETS.includes(t.name)).flatMap((t) => t.words)).filter((w, i, a) => a.findIndex((x) => x.e === w.e) === i).slice(0, size);
    setCards(mix(pool.flatMap((w, i) => [{ id: i * 2, pair: i, big: w.e }, { id: i * 2 + 1, pair: i, big: w.e, small: mode === "en" ? w.en : undefined }])));
    names.current = pool.map((w) => `${w.e} ${w.en} = ${w.fr}`); setUp([]); setOk([]); setTries(0); setSec(0); setDone(false); setLearn("");
  }
  const names = useRef<string[]>([]); const st = tries <= size * 1.6 ? 3 : tries <= size * 2.3 ? 2 : 1;
  function flip(i: number) {
    if (up.length >= 2 || up.includes(i) || !cards || ok.includes(cards[i].pair)) return; snd("tap"); const n = [...up, i]; setUp(n); if (n.length < 2) return; const t = tries + 1; setTries(t); const [a, b] = n.map((x) => cards[x].pair);
    if (a === b) { const o = [...ok, a]; after(420, () => { snd("found"); setOk(o); setUp([]); if (mode === "en") setLearn(names.current[a]); if (o.length === size) after(600, () => { const st = (t <= size * 1.6 ? 3 : t <= size * 2.3 ? 2 : 1) as 1 | 2 | 3; snd("win"); setDone(true); submitPlay("memory", st).then(setEarned); }); }); } else after(850, () => setUp([]));
  }
  if (!cards) return (
    <ScrollView style={s.c} contentContainerStyle={{ padding: 18 }}><Hero e="🎴" colors={["#8E5CFF", "#4C8DFF"]} title="Mémoire" text="Retourne deux cartes et retrouve toutes les paires." />
      <Text style={s.h}>Je joue avec</Text><Choice value={mode} onChange={setMode} items={[["img", "🖼️ Images"], ["en", "🇬🇧 Image + anglais"]]} />
      <Text style={s.h}>Nombre de paires</Text><Choice value={size} onChange={setSize} items={[[6, "6"], [8, "8"], [10, "10"], [12, "12"]]} /><GBtn title="▶ Jouer" onPress={start} /></ScrollView>);
  const col = size > 6 ? 4 : 3, w = (Math.min(Dimensions.get("window").width, 460) - 36 - 8 * (col - 1)) / col, h = Math.min(w * 1.15, 104);
  return (
    <View style={s.c}><ScrollView contentContainerStyle={{ padding: 18, alignItems: "center" }}>
      <View style={s.top}><Text style={s.topT}>🎴 {ok.length}/{size}</Text><Text style={s.topT}>👆 {tries} essais</Text><Text style={s.topT}>⏱️ {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, "0")}</Text></View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, width: w * col + 8 * (col - 1) + 1 }}>{cards.map((c, i) => <Tile key={c.id + "-" + cards[0].id} c={c} w={w} h={h} up={up.includes(i) || ok.includes(c.pair)} ok={ok.includes(c.pair)} onPress={() => flip(i)} />)}</View>
      <View style={{ minHeight: 40, marginTop: 14 }}>{learn ? <Pop key={learn}><Text style={s.topT}>{learn}</Text></Pop> : null}</View>
      <TouchableOpacity onPress={() => { clear(); setCards(null); }}><Text style={s.quit}>‹ Quitter</Text></TouchableOpacity></ScrollView>
      <EndSheet visible={done} win stars={st} earned={earned} title="Toutes les paires !" text={`${tries} essais en ${sec} secondes.`} main="Rejouer" onMain={start} second="Changer" onSecond={() => { setDone(false); setCards(null); }} /></View>);
}
const s = StyleSheet.create({ c: { flex: 1, backgroundColor: "#FFF6F0" }, h: { fontFamily: F.hb, fontSize: 15, color: "#3B1D33", marginTop: 18 }, top: { flexDirection: "row", justifyContent: "space-between", alignSelf: "stretch", backgroundColor: "#fff", borderRadius: 18, padding: 13, marginBottom: 14 }, topT: { fontFamily: F.b, color: "#3B1D33", fontSize: 13.5 }, quit: { color: "#6E5C68", fontFamily: F.s, marginTop: 6 } });
