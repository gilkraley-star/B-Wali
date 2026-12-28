import React, { useCallback, useState } from "react";
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { ApiError, apiRequest } from "../api/client";
import { useI18n } from "../i18n";
import { colors, spacing } from "../theme/colors";
import { Card, PrimaryButton, ScreenTitle } from "../theme/ui";

interface Symptom { id: string; date: string; type: string; intensity: number }
const TYPES: [string, string, string][] = [["douleur", "🤕", "Mal au ventre"], ["dos", "🧍🏾‍♀️", "Mal au dos"], ["tete", "🤯", "Mal à la tête"], ["seins", "🎈", "Seins sensibles"], ["fatigue", "😴", "Fatigue"], ["humeur", "🌧️", "Humeur"], ["abondant", "🩸", "Règles abondantes"], ["pertes", "💧", "Pertes"], ["nausee", "🤢", "Nausée"], ["boutons", "🌋", "Boutons"], ["sommeil", "🌙", "Mal dormi"], ["autre", "✏️", "Autre"]];
const LEVEL = ["", "un peu", "léger", "moyen", "fort", "très fort"];
const look = (t: string) => TYPES.find((x) => x[0] === t) || ["autre", "✏️", t];

export default function SymptomsScreen({ navigation }: any) {
  const { t } = useI18n();
  const [list, setList] = useState<Symptom[]>([]);
  const [sel, setSel] = useState<string[]>([]); const [level, setLevel] = useState(3); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<string | null>(null);
  const load = () => apiRequest<Symptom[]>("/cycle/symptoms", { silent: true }).then((l) => { setList(l); setMsg(null); }).catch((e) => setMsg(e instanceof ApiError ? e.message : "Erreur."));
  useFocusEffect(useCallback(() => { load(); }, []));
  const add = async () => {
    setBusy(true);
    try { const date = new Date().toISOString(); for (const type of sel) await apiRequest("/cycle/symptoms", { method: "POST", body: { date, type, intensity: level } }); setSel([]); await load(); }
    catch (e) { if (e instanceof ApiError && e.status) Alert.alert("Symptômes", e.message); }
    setBusy(false);
  };
  const del = (x: Symptom) => Alert.alert("Effacer ?", look(x.type)[2], [{ text: "Non", style: "cancel" }, { text: "Effacer", style: "destructive", onPress: async () => { try { await apiRequest(`/cycle/symptoms/${x.id}`, { method: "DELETE" }); load(); } catch {} } }]);
  const month = list.filter((x) => Date.now() - new Date(x.date).getTime() < 30 * 864e5);
  const top = Object.entries(month.reduce((o, x) => ({ ...o, [x.type]: (o[x.type] || 0) + 1 }), {} as Record<string, number>)).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const strong = month.filter((x) => ["douleur", "dos", "abondant"].includes(x.type) && x.intensity >= 4).length;
  return (
    <FlatList style={s.c} contentContainerStyle={{ padding: spacing.lg }} data={list} keyExtractor={(x) => x.id}
      ListHeaderComponent={
        <View>
          <ScreenTitle>{t("cycle_symptoms")}</ScreenTitle>
          <Card>
            <Text style={s.h}>Comment te sens-tu aujourd'hui ?</Text>
            <View style={s.wrap}>{TYPES.map(([k, e, l]) => { const on = sel.includes(k); return <TouchableOpacity key={k} style={[s.tile, on && s.on]} onPress={() => setSel(on ? sel.filter((x) => x !== k) : [...sel, k])} accessibilityRole="checkbox" accessibilityState={{ checked: on }}><Text style={{ fontSize: 26 }}>{e}</Text><Text style={[s.tileT, on && { color: "#fff" }]} numberOfLines={2}>{l}</Text></TouchableOpacity>; })}</View>
            <Text style={s.h}>C'est fort comment ? <Text style={{ color: "#FF5470" }}>{LEVEL[level]}</Text></Text>
            <View style={{ flexDirection: "row", gap: 8, marginBottom: 6 }}>{[1, 2, 3, 4, 5].map((i) => <TouchableOpacity key={i} onPress={() => setLevel(i)} style={[s.dot, i <= level && { backgroundColor: ["", "#FFD84D", "#FFC04D", "#FF9A4D", "#FF7350", "#E5344F"][level] }]}><Text style={[s.dotT, i <= level && { color: "rgb(59,29,51)" }]}>{i}</Text></TouchableOpacity>)}</View>
            <PrimaryButton title={t("save")} onPress={add} loading={busy} disabled={!sel.length} />
          </Card>
          {msg ? <Text style={s.p}>{msg}</Text> : null}
          {top.length ? <Card style={{ backgroundColor: "#FFF3C4" }}><Text style={s.h}>Ces 30 derniers jours</Text><Text style={s.p}>{top.map(([k, n]) => `${look(k)[1]} ${look(k)[2]} : ${n} fois`).join("\n")}</Text></Card> : null}
          {strong >= 3 ? <TouchableOpacity onPress={() => navigation.navigate("Professionnelles")}><Card style={{ backgroundColor: "#FFE3E8" }}><Text style={s.h}>Tu as souvent très mal</Text><Text style={s.p}>Une douleur forte qui revient mérite un avis. Montre cette page à une sage-femme, ou écris à une professionnelle ici ›</Text></Card></TouchableOpacity> : null}
          {list.length ? <Text style={[s.h, { marginTop: 10 }]}>Mon historique</Text> : null}
        </View>}
      renderItem={({ item: x }) => <TouchableOpacity style={s.row} onLongPress={() => del(x)}><Text style={{ fontSize: 22 }}>{look(x.type)[1]}</Text><View style={{ flex: 1 }}><Text style={s.t}>{look(x.type)[2]}</Text><Text style={s.small}>{new Date(x.date).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "long" })}</Text></View><Text style={s.small}>{LEVEL[x.intensity]}</Text></TouchableOpacity>}
      ListFooterComponent={list.length ? <Text style={s.small}>Appui long sur une ligne pour l'effacer.</Text> : null} />
  );
}
const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: colors.background }, h: { fontFamily: "Poppins_700Bold", fontSize: 15, color: "#3B1D33", marginBottom: 8 }, p: { color: "#3B1D33", lineHeight: 21 }, small: { color: "#8C7A86", fontSize: 12, marginTop: 2 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 }, tile: { width: "31%", minHeight: 78, backgroundColor: "#FFF0E9", borderRadius: 18, alignItems: "center", justifyContent: "center", padding: 6 }, on: { backgroundColor: "#FF5470" }, tileT: { color: "#3B1D33", fontSize: 11.5, fontFamily: "Inter_600SemiBold", textAlign: "center", marginTop: 3 },
  dot: { flex: 1, height: 42, borderRadius: 14, backgroundColor: "#F3E9EC", alignItems: "center", justifyContent: "center" }, dotT: { color: "#8C7A86", fontFamily: "Inter_700Bold" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 8 }, t: { color: "#3B1D33", fontFamily: "Inter_600SemiBold", fontSize: 14.5 },
});
