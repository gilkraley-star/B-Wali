import React, { useCallback, useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import { apiRequest, ApiError } from "../api/client";
import { SourcesBlock } from "../components/Sources";
import { useAuth } from "../context/AuthContext";
import { africaOf } from "../config/countries";
import { Activity, loadProjet, newProjet, phasesOf, Projet, saveProjet } from "../storage/projet";

// Gagner un revenu : idées d'activités chiffrées dans la monnaie de la fille, puis « Mon projet » pour passer à l'action.
const FILTERS = [["all", "Tout"], ["zero", "💚 Sans argent"], ["low", "🪙 Petit budget"], ["high", "🚀 Plus grand projet"]] as const;
const TINTS = ["#FFE8D6", "#DDF5F0", "#EBDDFF", "#FFE3E8", "#FFF3C4", "#DCEBFF"];
export const lines = (md: string) => md.split("\n").map((x) => x.replace(/^\s*[•\-]\s*/, "").trim()).filter(Boolean);

export default function RevenusScreen({ navigation }: any) {
  const { user } = useAuth();
  const c = africaOf(user?.country);
  const [list, setList] = useState<Activity[] | null>(null);
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mine, setMine] = useState<Projet | null>(null);
  useFocusEffect(useCallback(() => {
    loadProjet().then(setMine);
    apiRequest<Activity[]>("/catalog/income").then((l) => { setList(l); setError(null); }).catch((e) => { setError(e instanceof ApiError ? e.message : "Erreur de chargement."); setList((x) => x || []); });
  }, []));
  const shown = useMemo(() => (list || []).filter((a) => (filter === "zero" ? a.capitalMinFcfa === 0 : filter === "low" ? a.capitalMinFcfa > 0 && a.capitalMinFcfa < 25000 : filter === "high" ? a.capitalMinFcfa >= 25000 : true)), [list, filter]);
  const converted = !!list?.length && list[0].currency !== "F CFA" && list.some((a) => a.rate && a.rate !== 1);

  const start = (a: Activity) => {
    const go = async () => { await saveProjet(newProjet(a)); navigation.navigate("Projet"); };
    if (mine && mine.a.slug === a.slug) return navigation.navigate("Projet");
    if (mine) return Alert.alert("Changer de projet ?", `Tu as déjà « ${mine.a.title} ». Si tu changes, ses étapes et son cahier seront effacés.`, [{ text: "Garder", style: "cancel" }, { text: "Changer", style: "destructive", onPress: go }]);
    go();
  };
  const tot = mine ? phasesOf(mine.a.stepsMd).reduce((n, p) => n + p.steps.length, 0) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: "#FFF6F0" }}>
      <View style={s.head}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}><Text style={{ fontSize: 28, color: "#3B1D33" }}>‹</Text></TouchableOpacity>
          <View style={{ flex: 1 }}><Text style={s.h1}>Gagner de l'argent</Text><Text style={s.hSub}>{c.flag} Des idées pour toi · {c.name}</Text></View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
          {FILTERS.map(([id, l]) => <TouchableOpacity key={id} onPress={() => setFilter(id)} style={[s.chip, filter === id && s.chipOn]}><Text style={[s.chipT, filter === id && { color: "#fff" }]}>{l}</Text></TouchableOpacity>)}
        </ScrollView>
      </View>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
        {mine ? (
          <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate("Projet")}>
            <LinearGradient colors={["#8E5CFF", "#FF5470"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.mine}>
              <Text style={{ fontSize: 34 }}>{mine.a.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={s.mineS}>MON PROJET</Text><Text style={s.mineT}>{mine.a.title}</Text>
                <View style={s.bar}><View style={[s.barIn, { width: `${tot ? Math.min(100, (mine.done.length / tot) * 100) : 0}%` }]} /></View>
                <Text style={s.mineS}>{Math.min(mine.done.length, tot)} étape{mine.done.length > 1 ? "s" : ""} sur {tot}</Text>
              </View><Text style={{ color: "#fff", fontSize: 24 }}>›</Text>
            </LinearGradient>
          </TouchableOpacity>
        ) : (
          <View style={s.tip}><Text style={s.tipB}>Comment ça marche ?</Text><Text style={s.tipT}>1. Choisis une idée qui te ressemble.{"\n"}2. Appuie sur « Je me lance ».{"\n"}3. Wali te guide étape par étape : ton plan, ton prix, tes ventes, ton épargne.</Text></View>
        )}
        {error ? <Text style={{ color: "#C23B3B", marginBottom: 8 }}>{error}</Text> : null}
        {list && !error && shown.length === 0 ? <Text style={s.empty}>Pas encore d'idées ici. Elles sont publiées après relecture par l'équipe.</Text> : null}
        {shown.map((a, i) => {
          const isOpen = open === a.id, ph = isOpen ? phasesOf(a.stepsMd) : [];
          return (
            <View style={s.card} key={a.id}>
              <TouchableOpacity activeOpacity={0.85} onPress={() => setOpen(isOpen ? null : a.id)} style={{ flexDirection: "row", gap: 12 }}>
                <View style={[s.ico, { backgroundColor: TINTS[i % TINTS.length] }]}><Text style={{ fontSize: 26 }}>{a.icon}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={s.t}>{a.title}</Text>
                  <Text style={s.sum}>{a.summary}</Text>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                    <Text style={[s.pill, a.capitalMinFcfa ? { backgroundColor: "#FCEFD0", color: "#8A5A00" } : { backgroundColor: "#DDF5E4", color: "#1E6B3E" }]}>{a.capitalMinFcfa ? "environ " + (a.capitalText || a.capitalMinFcfa + " F CFA") : "sans argent"}</Text>
                    <Text style={s.more}>{isOpen ? "Réduire ▲" : "Voir le plan ▼"}</Text>
                  </View>
                </View>
              </TouchableOpacity>
              {isOpen ? (
                <View style={{ marginTop: 6 }}>
                  <View style={[s.sec, { backgroundColor: "#FFF3C4" }]}><Text style={s.secT}>🧰 Il te faut</Text>{lines(a.needsMd).map((x, k) => <Text key={k} style={s.body}>• {x}</Text>)}</View>
                  <View style={[s.sec, { backgroundColor: "#E6F4EC" }]}><Text style={s.secT}>🗺️ Ton plan</Text>
                    {ph.map((p, k) => <View key={k} style={{ marginBottom: 8 }}><Text style={s.sub}>{p.title}</Text>{p.steps.map((x, j) => <Text key={j} style={s.body}>• {x}</Text>)}</View>)}</View>
                  <View style={[s.sec, { backgroundColor: "#FFE3E8" }]}><Text style={s.secT}>⚠️ Pour te protéger</Text>{lines(a.risksMd).map((x, k) => <Text key={k} style={s.body}>• {x}</Text>)}</View>
                  <TouchableOpacity activeOpacity={0.9} onPress={() => start(a)}><LinearGradient colors={["#FF5470", "#FF8A5B"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.cta}><Text style={s.ctaT}>{mine?.a.slug === a.slug ? "Ouvrir mon projet" : "Je me lance 🚀"}</Text></LinearGradient></TouchableOpacity>
                  {a.courseSlug ? <TouchableOpacity style={s.ghost} onPress={() => navigation.navigate("Formations")}><Text style={s.ghostT}>🎓 Voir les formations</Text></TouchableOpacity> : null}
                  <SourcesBlock sources={a.sources} />
                </View>) : null}
            </View>);
        })}
        <TouchableOpacity style={s.ghost} onPress={() => navigation.navigate("Forum")}><Text style={s.ghostT}>💬 En parler dans Entre Nous</Text></TouchableOpacity>
        <Text style={s.foot}>Les montants sont des ordres de grandeur : vérifie les prix sur ton marché.{converted ? " Conversion : Rates By Exchange Rate API (exchangerate-api.com)." : ""}</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  head: { backgroundColor: "#fff", paddingHorizontal: 20, paddingTop: 14, paddingBottom: 12, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, shadowColor: "#3B1D33", shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  h1: { fontFamily: "Poppins_800ExtraBold", fontSize: 22, color: "#3B1D33" }, hSub: { color: "#8C7A86", marginTop: 2, fontFamily: "Inter_400Regular" },
  chip: { backgroundColor: "#fff", borderWidth: 1.5, borderColor: "#F3DEE1", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9, marginRight: 8 }, chipOn: { backgroundColor: "#FF5470", borderColor: "#FF5470" }, chipT: { color: "#3B1D33", fontFamily: "Inter_600SemiBold", fontSize: 13 },
  mine: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 24, padding: 18, marginBottom: 14 }, mineS: { color: "#fff", fontSize: 11.5, fontFamily: "Inter_700Bold", opacity: 0.92 }, mineT: { color: "#fff", fontFamily: "Poppins_700Bold", fontSize: 17 },
  bar: { height: 8, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.35)", marginVertical: 6 }, barIn: { height: 8, borderRadius: 4, backgroundColor: "rgb(255,255,255)" },
  tip: { backgroundColor: "#FFE9DE", borderRadius: 20, padding: 16, marginBottom: 14 }, tipB: { fontFamily: "Poppins_700Bold", color: "#3B1D33", marginBottom: 4 }, tipT: { color: "#3B1D33", lineHeight: 21, fontSize: 13.5, fontFamily: "Inter_400Regular" },
  empty: { color: "#8C7A86", textAlign: "center", marginVertical: 20, lineHeight: 20 },
  card: { backgroundColor: "#fff", borderRadius: 24, padding: 16, marginBottom: 12, shadowColor: "#3B1D33", shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  ico: { width: 52, height: 52, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  t: { fontFamily: "Poppins_700Bold", fontSize: 15.5, color: "#3B1D33", lineHeight: 21 }, sum: { color: "#6E5C68", marginTop: 3, lineHeight: 19, fontSize: 13.5, fontFamily: "Inter_400Regular" },
  pill: { borderRadius: 999, overflow: "hidden", paddingHorizontal: 10, paddingVertical: 5, fontFamily: "Inter_700Bold", fontSize: 11.5 }, more: { color: "#FF5470", fontFamily: "Inter_700Bold", fontSize: 12.5 },
  sec: { borderRadius: 18, padding: 14, marginTop: 10 }, secT: { fontFamily: "Poppins_700Bold", fontSize: 14, color: "#3B1D33", marginBottom: 6 }, sub: { fontFamily: "Inter_700Bold", color: "#3B1D33", marginBottom: 3, fontSize: 12.5 },
  body: { color: "#3B1D33", lineHeight: 20, fontSize: 13.5, fontFamily: "Inter_400Regular", marginBottom: 4 },
  cta: { borderRadius: 999, paddingVertical: 15, alignItems: "center", marginTop: 12 }, ctaT: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 15 },
  ghost: { borderRadius: 999, paddingVertical: 14, alignItems: "center", marginTop: 10, backgroundColor: "#fff", borderWidth: 1.5, borderColor: "#F3C9CF" }, ghostT: { color: "#3B1D33", fontFamily: "Inter_700Bold", fontSize: 14 },
  foot: { color: "#8C7A86", fontSize: 11.5, lineHeight: 17, marginTop: 14, textAlign: "center" },
});
