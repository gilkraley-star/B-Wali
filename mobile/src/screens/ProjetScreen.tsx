import React, { useCallback, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import { amount, clearProjet, loadProjet, num, phasesOf, Projet, saveProjet } from "../storage/projet";
import { FieldLabel, TextInput } from "../theme/ui";
import { lines } from "./RevenusScreen";
import { play } from "../games/sounds";

const TABS = [["plan", "🗺️ Plan"], ["prix", "🧮 Prix"], ["cahier", "📒 Cahier"], ["but", "🎯 Épargne"]] as const;

// « Mon projet » : plan à cocher, calcul du prix, cahier de ventes, épargne. Tout reste sur le téléphone.
export default function ProjetScreen({ navigation }: any) {
  const [p, setP] = useState<Projet | null>(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<string>("plan");
  const [lab, setLab] = useState(""); const [amt, setAmt] = useState(""); const [add, setAdd] = useState(""); const [goal, setGoal] = useState("");
  useFocusEffect(useCallback(() => { loadProjet().then((x) => { setP(x); setReady(true); }); }, []));
  const up = (patch: Partial<Projet>) => setP((o) => { if (!o) return o; const n = { ...o, ...patch }; saveProjet(n); return n; });
  if (!ready) return <View style={s.c} />;
  if (!p) return <View style={[s.c, { padding: 24, justifyContent: "center" }]}><Text style={s.h}>Tu n'as pas encore de projet.</Text><TouchableOpacity style={s.btn} onPress={() => navigation.goBack()}><Text style={s.btnT}>Choisir une idée</Text></TouchableOpacity></View>;
  const cur = p.a.currency || "F CFA", ph = phasesOf(p.a.stepsMd), tot = ph.reduce((n, x) => n + x.steps.length, 0), done = p.done.filter((k) => ph.some((x, i) => x.steps.some((_, j) => k === i + "." + j))).length;
  const next = ph.flatMap((x, i) => x.steps.map((t, j) => ({ k: i + "." + j, t }))).find((x) => !p.done.includes(x.k));
  const toggle = (k: string) => { const on = !p.done.includes(k); if (on) play("good"); up({ done: on ? [...p.done, k] : p.done.filter((x) => x !== k) }); };
  // Prix
  const cost = num(p.calc.matos) + num(p.calc.autres), parts = num(p.calc.parts), unit = parts ? cost / parts : 0, price = num(p.calc.prix), gain = price - unit;
  const setC = (k: keyof Projet["calc"], v: string) => up({ calc: { ...p.calc, [k]: v.replace(/[^\d., ]/g, "") } });
  // Cahier
  const sales = p.entries.filter((e) => e.kind === "V").reduce((n, e) => n + e.amount, 0), spent = p.entries.filter((e) => e.kind === "D").reduce((n, e) => n + e.amount, 0);
  const write = (kind: "V" | "D") => { const n = num(amt); if (!n) return Alert.alert("Cahier", "Écris le montant."); up({ entries: [{ id: Date.now().toString(36), d: new Date().toISOString(), kind, label: lab.trim() || (kind === "V" ? "Vente" : "Dépense"), amount: n }, ...p.entries].slice(0, 1000) }); setLab(""); setAmt(""); };
  const pct = p.goal ? Math.min(100, (p.saved / p.goal) * 100) : 0;
  return (
    <KeyboardAvoidingView style={s.c} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <LinearGradient colors={["#8E5CFF", "#FF5470"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.head}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}><Text style={{ color: "#fff", fontSize: 28 }}>‹</Text></TouchableOpacity>
          <Text style={{ fontSize: 30 }}>{p.a.icon}</Text><Text style={s.title}>{p.a.title}</Text>
        </View>
        <View style={s.bar}><View style={[s.barIn, { width: `${tot ? (done / tot) * 100 : 0}%` }]} /></View>
        <Text style={s.headS}>{done === tot && tot ? "Bravo, ton plan est terminé ! 🎉" : `${done} sur ${tot} étapes`}</Text>
      </LinearGradient>
      <View style={s.tabs}>{TABS.map(([k, l]) => <TouchableOpacity key={k} onPress={() => setTab(k)} style={[s.tab, tab === k && s.tabOn]}><Text style={[s.tabT, tab === k && { color: "#fff" }]}>{l}</Text></TouchableOpacity>)}</View>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {tab === "plan" ? (<>
          {next ? <View style={s.next}><Text style={s.nextS}>TA PROCHAINE ÉTAPE</Text><Text style={s.nextT}>{next.t}</Text><TouchableOpacity style={s.btn} onPress={() => toggle(next.k)}><Text style={s.btnT}>C'est fait ✓</Text></TouchableOpacity></View> : null}
          {ph.map((x, i) => <View key={i} style={s.card}><Text style={s.h}>{x.title}</Text>{x.steps.map((t, j) => { const k = i + "." + j, on = p.done.includes(k); return (
            <TouchableOpacity key={k} style={s.step} onPress={() => toggle(k)} accessibilityRole="checkbox" accessibilityState={{ checked: on }}><View style={[s.box, on && s.boxOn]}><Text style={{ color: "#fff", fontSize: 14 }}>{on ? "✓" : ""}</Text></View><Text style={[s.body, { flex: 1 }, on && { opacity: 0.55, textDecorationLine: "line-through" }]}>{t}</Text></TouchableOpacity>); })}</View>)}
          <View style={[s.card, { backgroundColor: "#FFE3E8" }]}><Text style={s.h}>⚠️ Pour te protéger</Text>{lines(p.a.risksMd).map((x, k) => <Text key={k} style={s.body}>• {x}</Text>)}</View>
          <TouchableOpacity onPress={() => Alert.alert("Arrêter ce projet ?", "Tes étapes et ton cahier seront effacés du téléphone.", [{ text: "Garder", style: "cancel" }, { text: "Arrêter", style: "destructive", onPress: async () => { await clearProjet(); navigation.goBack(); } }])}><Text style={s.stop}>Arrêter ce projet</Text></TouchableOpacity>
        </>) : null}
        {tab === "prix" ? (
          <View style={s.card}>
            <Text style={s.h}>À quel prix vendre ?</Text><Text style={s.body}>Écris les chiffres d'une fabrication ou d'un achat. Wali calcule.</Text>
            <FieldLabel>Marchandise ou ingrédients ({cur})</FieldLabel><TextInput value={p.calc.matos} onChangeText={(v) => setC("matos", v)} keyboardType="numeric" placeholder="0" />
            <FieldLabel>Transport, charbon, emballage ({cur})</FieldLabel><TextInput value={p.calc.autres} onChangeText={(v) => setC("autres", v)} keyboardType="numeric" placeholder="0" />
            <FieldLabel>Combien de pièces ou de parts ?</FieldLabel><TextInput value={p.calc.parts} onChangeText={(v) => setC("parts", v)} keyboardType="numeric" placeholder="0" />
            <FieldLabel>Ton prix de vente pour une pièce ({cur})</FieldLabel><TextInput value={p.calc.prix} onChangeText={(v) => setC("prix", v)} keyboardType="numeric" placeholder="0" />
            {unit ? <View style={[s.res, { backgroundColor: "#FFF3C4" }]}><Text style={s.body}>Une pièce te coûte</Text><Text style={s.big}>{amount(unit, cur)}</Text></View> : <Text style={[s.body, { marginTop: 12 }]}>Remplis les trois premières cases pour voir ce que te coûte une pièce.</Text>}
            {unit && price ? <View style={[s.res, { backgroundColor: gain > 0 ? "#DDF5E4" : "#FFE3E8" }]}><Text style={s.body}>{gain > 0 ? "Tu gagnes par pièce" : gain === 0 ? "Tu ne gagnes rien" : "Tu perds par pièce"}</Text><Text style={s.big}>{amount(Math.abs(gain), cur)}</Text>
              <Text style={s.body}>{gain > 0 ? `Si tu vends tout : ${amount(gain * parts, cur)} de gain. Il faut vendre ${Math.ceil(cost / price)} pièce(s) pour récupérer ta dépense.` : "Augmente un peu ton prix, ou cherche des ingrédients moins chers."}</Text></View> : null}
            <Text style={s.small}>N'oublie pas ton temps : lui aussi a de la valeur.</Text>
          </View>) : null}
        {tab === "cahier" ? (<>
          <View style={{ flexDirection: "row", gap: 10 }}>{([["Ventes", sales, "#DDF5E4"], ["Dépenses", spent, "#FFE3E8"], [sales - spent < 0 ? "Il manque" : "Il reste", Math.abs(sales - spent), "#FFF3C4"]] as const).map(([l, n, b]) => <View key={l} style={[s.stat, { backgroundColor: b }]}><Text style={s.small}>{l}</Text><Text style={s.statN} adjustsFontSizeToFit numberOfLines={1}>{amount(n, cur)}</Text></View>)}</View>
          <View style={s.card}>
            <FieldLabel>Quoi ?</FieldLabel><TextInput value={lab} onChangeText={setLab} placeholder="Ex. 10 beignets, sac de farine…" maxLength={60} />
            <FieldLabel>Combien ? ({cur})</FieldLabel><TextInput value={amt} onChangeText={setAmt} keyboardType="numeric" placeholder="0" />
            <View style={{ flexDirection: "row", gap: 10 }}><TouchableOpacity style={[s.btn, { flex: 1, backgroundColor: "#27AE60" }]} onPress={() => write("V")}><Text style={s.btnT}>＋ Vente</Text></TouchableOpacity><TouchableOpacity style={[s.btn, { flex: 1, backgroundColor: "#C23B3B" }]} onPress={() => write("D")}><Text style={s.btnT}>− Dépense</Text></TouchableOpacity></View>
          </View>
          {p.entries.slice(0, 60).map((e) => <TouchableOpacity key={e.id} style={s.line} onLongPress={() => Alert.alert("Effacer cette ligne ?", e.label, [{ text: "Non", style: "cancel" }, { text: "Effacer", style: "destructive", onPress: () => up({ entries: p.entries.filter((x) => x.id !== e.id) }) }])}><View style={{ flex: 1 }}><Text style={s.body}>{e.label}</Text><Text style={s.small}>{new Date(e.d).toLocaleDateString("fr-FR")}</Text></View><Text style={{ color: e.kind === "V" ? "#1E8A4C" : "#C23B3B", fontFamily: "Inter_700Bold" }}>{e.kind === "V" ? "+" : "−"} {amount(e.amount, cur)}</Text></TouchableOpacity>)}
          <Text style={s.small}>{p.entries.length ? "Appui long sur une ligne pour l'effacer." : "Écris chaque vente et chaque dépense : tu sauras vraiment ce que tu gagnes."} Ton cahier reste sur ce téléphone.</Text>
        </>) : null}
        {tab === "but" ? (
          <View style={s.card}>
            <Text style={s.h}>Mon épargne</Text>
            {p.goal ? (<>
              <Text style={s.big}>{amount(p.saved, cur)}</Text><Text style={s.body}>sur {amount(p.goal, cur)}</Text>
              <View style={[s.bar, { backgroundColor: "#F3DEE1" }]}><View style={[s.barIn, { width: `${pct}%`, backgroundColor: "#27AE60" }]} /></View>
              <Text style={s.body}>{pct >= 100 ? "Objectif atteint, bravo ! 🎉" : pct >= 50 ? "Tu as fait plus de la moitié. Continue !" : "Même une petite somme compte."}</Text>
              <FieldLabel>J'ajoute ou je retire ({cur})</FieldLabel><TextInput value={add} onChangeText={setAdd} keyboardType="numeric" placeholder="0" />
              <View style={{ flexDirection: "row", gap: 10 }}><TouchableOpacity style={[s.btn, { flex: 1 }]} onPress={() => { up({ saved: p.saved + num(add) }); setAdd(""); }}><Text style={s.btnT}>＋ Je mets de côté</Text></TouchableOpacity><TouchableOpacity style={[s.btn, { flex: 1, backgroundColor: "#8C7A86" }]} onPress={() => { up({ saved: Math.max(0, p.saved - num(add)) }); setAdd(""); }}><Text style={s.btnT}>− Je retire</Text></TouchableOpacity></View>
              <TouchableOpacity onPress={() => up({ goal: 0 })}><Text style={s.stop}>Changer mon objectif</Text></TouchableOpacity>
            </>) : (<>
              <Text style={s.body}>Combien veux-tu réunir{p.a.capitalText ? ` ? Pour ce projet, il faut environ ${p.a.capitalText}.` : " pour ton premier achat ?"}</Text>
              <FieldLabel>Mon objectif ({cur})</FieldLabel><TextInput value={goal} onChangeText={setGoal} keyboardType="numeric" placeholder="0" />
              <TouchableOpacity style={s.btn} onPress={() => { const n = num(goal); if (n) up({ goal: n }); setGoal(""); }}><Text style={s.btnT}>C'est mon objectif</Text></TouchableOpacity>
            </>)}
            <Text style={s.small}>Wali note tes chiffres, mais ne garde pas ton argent. Range-le en lieu sûr : tontine, compte ou {`paiement mobile`}.</Text>
          </View>) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: "#FFF6F0" }, head: { padding: 18, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 }, title: { flex: 1, color: "#fff", fontFamily: "Poppins_800ExtraBold", fontSize: 19, lineHeight: 25 }, headS: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 13 },
  bar: { height: 9, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.35)", marginVertical: 9, overflow: "hidden" }, barIn: { height: 9, borderRadius: 5, backgroundColor: "rgb(255,255,255)" },
  tabs: { flexDirection: "row", gap: 6, paddingHorizontal: 14, paddingTop: 12 }, tab: { flex: 1, alignItems: "center", backgroundColor: "#fff", borderRadius: 999, paddingVertical: 10 }, tabOn: { backgroundColor: "#FF5470" }, tabT: { fontFamily: "Inter_700Bold", fontSize: 12, color: "#3B1D33" },
  card: { backgroundColor: "#fff", borderRadius: 24, padding: 16, marginBottom: 12, marginTop: 4 }, h: { fontFamily: "Poppins_700Bold", fontSize: 15, color: "#3B1D33", marginBottom: 6 }, body: { color: "#3B1D33", fontSize: 14, lineHeight: 21, fontFamily: "Inter_400Regular", marginBottom: 3 },
  next: { backgroundColor: "#FFF3C4", borderRadius: 24, padding: 16, marginBottom: 12 }, nextS: { color: "#8A5A00", fontFamily: "Inter_700Bold", fontSize: 11.5, letterSpacing: 0.5 }, nextT: { color: "#3B1D33", fontFamily: "Inter_600SemiBold", fontSize: 16, lineHeight: 23, marginTop: 4 },
  step: { flexDirection: "row", gap: 12, paddingVertical: 9, alignItems: "flex-start" }, box: { width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: "#FF5470", alignItems: "center", justifyContent: "center" }, boxOn: { backgroundColor: "#27AE60", borderColor: "#27AE60" },
  btn: { backgroundColor: "#FF5470", borderRadius: 999, paddingVertical: 13, alignItems: "center", marginTop: 12 }, btnT: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 14.5 }, stop: { color: "#C23B3B", textAlign: "center", padding: 14, fontFamily: "Inter_600SemiBold" },
  res: { borderRadius: 18, padding: 14, marginTop: 12 }, big: { fontFamily: "Poppins_800ExtraBold", fontSize: 24, color: "#3B1D33" }, small: { color: "#8C7A86", fontSize: 12, lineHeight: 17, marginTop: 6 },
  stat: { flex: 1, borderRadius: 18, padding: 12, marginBottom: 8 }, statN: { fontFamily: "Poppins_700Bold", fontSize: 14, color: "#3B1D33" }, line: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderRadius: 16, paddingHorizontal: 14, paddingVertical: 9, marginBottom: 7 },
});
