import React, { useCallback, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { LocalGames, loadLocal, missionsOf, streakOf, syncGames, todayOf } from "../../games/gamesStore";
import { F } from "../../games/kit";
import { FadeUp } from "../../components/anim";

type T = { e: string; t: string; s: (g: LocalGames) => string; go: string; p?: any; c: [string, string] };
const lv = (g: LocalGames, k: string) => g.open[k] || 1;
const TOP: T[] = [
  { e: "🎲", t: "Ludo", s: () => "En ligne, entre amies ou contre le robot", go: "Ludo", c: ["#8E5CFF", "#FF5470"] },
  { e: "🧺", t: "Panier de fruits", s: (g) => `Niveau ${(g.best?.fruits || 0) + 1}`, go: "Fruits", c: ["#FF8A5B", "#FFB52E"] },
];
const GRID: T[] = [
  { e: "🧠", t: "Quiz culture", s: (g) => `Niveau ${lv(g, "quiz-culture")}`, go: "Quiz", p: { kind: "culture" }, c: ["#8E5CFF", "#C16BFF"] }, { e: "🇬🇧", t: "Quiz d'anglais", s: (g) => `Niveau ${lv(g, "quiz-english")}`, go: "Quiz", p: { kind: "english" }, c: ["#4C6FFF", "#4CA8FF"] },
  { e: "🔤", t: "Mot secret", s: (g) => `Mot n° ${(g.best?.mot || 0) + 1}`, go: "MotSecret", c: ["#FF5470", "#FF7AA8"] }, { e: "🎴", t: "Mémoire", s: () => "Images ou anglais", go: "Memory", c: ["#5B6CFF", "#8E5CFF"] },
  { e: "🔎", t: "Mots mêlés", s: (g) => `Grille ${lv(g, "mm-fr")}`, go: "MotsMeles", c: ["#1FA868", "#4CC9A0"] }, { e: "🌰", t: "Awalé", s: () => "Robot ou à deux", go: "Awale", c: ["#B5642A", "#E08A45"] },
  { e: "💇🏾‍♀️", t: "Mon salon", s: () => "Gère ton commerce", go: "Salon", c: ["#E0447A", "#FF8A5B"] }, { e: "📖", t: "Histoires", s: () => "Enquêtes, amour, contes", go: "Stories", c: ["#C23B8F", "#FF7AA8"] },
];
const RANKS: [number, string, string][] = [[0, "🌱", "Graine"], [200, "🌿", "Pousse"], [600, "🌸", "Fleur"], [1500, "🌳", "Arbre"], [3500, "👑", "Reine"], [8000, "💎", "Légende"]];

export default function GamesHomeScreen({ navigation }: any) {
  const [g, setG] = useState<LocalGames | null>(null);
  useFocusEffect(useCallback(() => { loadLocal().then(setG); syncGames().then(() => loadLocal().then(setG)).catch(() => {}); }, []));
  if (!g) return <View style={s.c} />;
  const ri = RANKS.reduce((a, r, i) => (g.stars >= r[0] ? i : a), 0), r = RANKS[ri], nx = RANKS[ri + 1], st = streakOf(g), day = todayOf(g), ms = missionsOf();
  const go = (x: T) => navigation.navigate(x.go, x.p);
  return (
    <ScrollView style={s.c} contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
      <FadeUp><View style={s.me}>
        <Text style={{ fontSize: 40 }}>{r[1]}</Text>
        <View style={{ flex: 1 }}><Text style={s.rank}>{r[2]}</Text><View style={s.bar}><View style={[s.fill, { width: `${nx ? Math.min(100, ((g.stars - r[0]) / (nx[0] - r[0])) * 100) : 100}%` }]} /></View><Text style={s.mut}>{nx ? `Encore ${nx[0] - g.stars} ⭐ pour devenir ${nx[2]}` : "Tu es au sommet !"}</Text></View>
        <View style={{ alignItems: "center" }}><Text style={s.big}>⭐ {g.stars}</Text><Text style={s.mut}>🔥 {st} jour{st > 1 ? "s" : ""}</Text></View>
      </View></FadeUp>
      <FadeUp delay={60}><View style={s.card}><View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={s.h}>Missions du jour</Text><Text style={s.mut}>{day.got.length}/3</Text></View>
        {ms.map((m, i) => { const ok = day.got.includes(i); return <TouchableOpacity key={m.id} style={s.mis} disabled={ok} onPress={() => navigation.navigate(m.route, m.params)}><Text style={{ fontSize: 20 }}>{ok ? "✅" : m.e}</Text><Text style={[s.misT, ok && { textDecorationLine: "line-through", color: "#8C7A86" }]}>{m.t}</Text><Text style={s.misS}>{ok ? "" : "+20 ⭐"}</Text></TouchableOpacity>; })}</View></FadeUp>
      <View style={{ marginBottom: 7 }}>{TOP.map((x, i) => <FadeUp key={x.t} delay={120 + i * 50}><TouchableOpacity activeOpacity={0.88} onPress={() => go(x)}><LinearGradient colors={x.c} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.wide}><View style={{ flex: 1 }}><Text style={s.wT}>{x.t}</Text><Text style={s.wS}>{x.s(g)}</Text></View><Text style={{ fontSize: 58 }}>{x.e}</Text></LinearGradient></TouchableOpacity></FadeUp>)}</View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -5 }}>{GRID.map((x, i) => <FadeUp key={x.t} delay={200 + i * 35} style={{ width: "50%", padding: 5 }}><TouchableOpacity activeOpacity={0.88} onPress={() => go(x)}><LinearGradient colors={x.c} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.tile}><Text style={{ fontSize: 40 }}>{x.e}</Text><Text style={s.tT}>{x.t}</Text><Text style={s.tS}>{x.s(g)}</Text></LinearGradient></TouchableOpacity></FadeUp>)}</View>
      <TouchableOpacity style={[s.card, { flexDirection: "row", alignItems: "center", gap: 12 }]} onPress={() => navigation.navigate("Leaderboard")}><Text style={{ fontSize: 28 }}>🏆</Text><View style={{ flex: 1 }}><Text style={s.h}>Classement</Text><Text style={s.mut}>Les étoiles de la semaine</Text></View><Text style={s.big}>›</Text></TouchableOpacity>
      <Text style={[s.mut, { textAlign: "center", marginTop: 14 }]}>📴 Tout marche sans internet, sauf le Ludo en ligne et le classement.</Text>
    </ScrollView>);
}
const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: "#FFF6F0" }, me: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: 26, padding: 16 }, rank: { fontFamily: F.h, fontSize: 18, color: "#3B1D33" }, big: { fontFamily: F.h, fontSize: 18, color: "#3B1D33" }, mut: { color: "#6E5C68", fontSize: 11.5, fontFamily: F.s, marginTop: 3 },
  bar: { height: 8, borderRadius: 4, backgroundColor: "#F1E0E8", overflow: "hidden", marginTop: 4 }, fill: { height: 8, borderRadius: 4, backgroundColor: "rgb(255,190,20)" }, card: { backgroundColor: "#fff", borderRadius: 26, padding: 16, marginTop: 12 }, h: { fontFamily: F.hb, fontSize: 15.5, color: "#3B1D33" },
  mis: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 9 }, misT: { flex: 1, fontFamily: F.s, color: "#3B1D33", fontSize: 13.5 }, misS: { fontFamily: F.b, color: "#FF5470", fontSize: 12.5 },
  wide: { flexDirection: "row", alignItems: "center", borderRadius: 26, padding: 18, marginTop: 12 }, wT: { fontFamily: F.h, color: "#fff", fontSize: 21 }, wS: { fontFamily: F.s, color: "#fff", fontSize: 13, marginTop: 2 }, tile: { borderRadius: 24, padding: 15, minHeight: 138, justifyContent: "flex-end" }, tT: { fontFamily: F.h, color: "#fff", fontSize: 16, marginTop: 6 }, tS: { fontFamily: F.s, color: "#fff", fontSize: 12 },
});
