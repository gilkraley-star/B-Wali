import React, { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import { apiRequest } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import Listen from "../../components/Listen";
import { colors, spacing } from "../../theme/colors";

interface Story { slug: string; title: string; summary: string; category: string; icon: string; readMin: number; credit: string; license?: string | null }
interface Detail extends Story { chapters: { position: number; title: string; body: string }[]; sourceUrl?: string | null }
const GRAD: Record<string, [string, string]> = { HEROINE: ["#FF8A5B", "#FF5470"], CONTE: ["#FFC857", "#FF8A5B"], EDUCATION: ["#6FA8FF", "#8E5CFF"], ICI: ["#4CC9A0", "#27AE60"], AMOUR: ["#FF7AA8", "#C23B8F"], POLAR: ["#4A3B7A", "#8E5CFF"] };
const TAG: Record<string, string> = { HEROINE: "HÉROÏNE", CONTE: "CONTE", EDUCATION: "ÉDUCATION", ICI: "D'ICI", AMOUR: "AMOUR 18+", POLAR: "ENQUÊTE" };
const CATS: [string, string][] = [["", "Toutes"], ["POLAR", "🔍 Enquêtes"], ["AMOUR", "💕 Amour 18+"], ["HEROINE", "👑 Héroïnes"], ["CONTE", "🌙 Contes"], ["EDUCATION", "📘 Éducation"], ["ICI", "🏡 D'ici"]];
const KEY = "wali.lecture.v1"; // { slug: [dernier chapitre, nombre de chapitres, finie 0/1] }
type Prog = Record<string, [number, number, number]>;
const adult = (iso?: string | null) => { if (!iso) return false; const b = new Date(iso), n = new Date(); b.setFullYear(b.getFullYear() + 18); return b <= n; };

export default function StoriesScreen({ navigation }: any) {
  const { user } = useAuth();
  const [cat, setCat] = useState("");
  const [all, setAll] = useState<Story[] | null>(null);
  const [open, setOpen] = useState<Detail | null>(null);
  const [ch, setCh] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [prog, setProg] = useState<Prog>({});
  const [size, setSize] = useState(17);
  const scroll = useRef<ScrollView>(null);
  useEffect(() => { navigation.setOptions({ title: "Histoires 📖" }); AsyncStorage.multiGet([KEY, KEY + ".size"]).then(([a, b]) => { if (a[1]) setProg(JSON.parse(a[1])); if (b[1]) setSize(+b[1] || 17); }).catch(() => {}); }, []);
  useFocusEffect(useCallback(() => {
    apiRequest<Story[]>("/stories", { silent: true }).then((l) => { setAll(l); setMsg(null); }).catch(() => { setMsg("📴 Connecte-toi à internet pour voir les histoires."); setAll((x) => x || []); });
  }, []));
  // Le bouton retour du téléphone ferme l'histoire, pas la bibliothèque.
  useFocusEffect(useCallback(() => { const h = BackHandler.addEventListener("hardwareBackPress", () => { if (open) { setOpen(null); return true; } return false; }); return () => h.remove(); }, [open]));
  const mark = (slug: string, c: number, n: number, end = 0) => setProg((p) => { const x: Prog = { ...p, [slug]: [c, n, Math.max(end, p[slug]?.[2] || 0)] }; AsyncStorage.setItem(KEY, JSON.stringify(x)).catch(() => {}); return x; });
  async function read(b: Story) {
    try { const d = await apiRequest<Detail>("/stories/" + b.slug, { silent: true }); const p = prog[b.slug], at = p && !p[2] ? Math.min(p[0], d.chapters.length - 1) : 0; setOpen(d); setCh(at); mark(b.slug, at, d.chapters.length); setMsg(null); }
    catch { setMsg("📴 Cette histoire n'est pas encore sur ton téléphone. Connecte-toi à internet pour l'ouvrir."); }
  }
  const go = (i: number) => { if (!open) return; setCh(i); mark(open.slug, i, open.chapters.length); scroll.current?.scrollTo({ y: 0, animated: false }); };
  const zoom = (d: number) => setSize((x) => { const n = Math.max(14, Math.min(24, x + d)); AsyncStorage.setItem(KEY + ".size", String(n)).catch(() => {}); return n; });

  if (open) {
    const c = open.chapters[ch], last = ch >= open.chapters.length - 1;
    return (
      <ScrollView ref={scroll} style={s.c} contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <TouchableOpacity onPress={() => setOpen(null)} hitSlop={10}><Text style={s.back}>‹ Histoires</Text></TouchableOpacity>
          <View style={{ flexDirection: "row", gap: 8 }}>{([["A−", -1], ["A+", 1]] as const).map(([l, d]) => <TouchableOpacity key={l} style={s.az} onPress={() => zoom(d)}><Text style={s.chipT}>{l}</Text></TouchableOpacity>)}</View>
        </View>
        <Text style={s.title}>{open.icon} {open.title}</Text>
        <Text style={s.credit}>{open.credit}{open.license ? " · Licence " + open.license : ""}</Text>
        {open.chapters.length > 1 ? <View style={{ flexDirection: "row", gap: 5, marginBottom: 10 }}>{open.chapters.map((_, i) => <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i <= ch ? "#FF5470" : "#F3DEE1" }} />)}</View> : null}
        <Text style={s.chap}>{open.chapters.length > 1 ? `${ch + 1}. ` : ""}{c?.title}</Text>
        <Listen text={(c?.title || "") + ".\n" + (c?.body || "")} />
        <Text style={[s.body, { fontSize: size, lineHeight: size * 1.6 }]}>{c?.body}</Text>
        <View style={{ flexDirection: "row", gap: 10, marginTop: 20 }}>
          {ch > 0 ? <TouchableOpacity style={s.ghost} onPress={() => go(ch - 1)}><Text style={s.ghostT}>‹ Avant</Text></TouchableOpacity> : null}
          <TouchableOpacity style={s.cta} onPress={() => { if (!last) return go(ch + 1); mark(open.slug, ch, open.chapters.length, 1); setOpen(null); }}><Text style={s.ctaT}>{last ? "Fin 💗" : "Suite ›"}</Text></TouchableOpacity>
        </View>
      </ScrollView>
    );
  }
  const cats = CATS.filter(([k]) => k !== "AMOUR" || adult(user?.birthDate));
  const list = (all || []).filter((x) => !cat || x.category === cat);
  const current = (all || []).find((x) => prog[x.slug] && !prog[x.slug][2]);
  return (
    <ScrollView style={s.c} contentContainerStyle={{ padding: spacing.lg }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12, flexGrow: 0 }}>
        {cats.map(([k, l]) => (<TouchableOpacity key={k} onPress={() => setCat(k)} style={[s.chip, cat === k && { backgroundColor: "#8E5CFF" }]}><Text style={[s.chipT, cat === k && { color: "#fff" }]}>{l}</Text></TouchableOpacity>))}
      </ScrollView>
      {msg ? <Text style={[s.mut, { marginBottom: 10 }]}>{msg}</Text> : null}
      {current && !cat ? <TouchableOpacity onPress={() => read(current)} activeOpacity={0.9}><LinearGradient colors={GRAD[current.category] || GRAD.HEROINE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.cont}><Text style={{ fontSize: 34 }}>{current.icon}</Text><View style={{ flex: 1 }}><Text style={s.contS}>CONTINUER MA LECTURE</Text><Text style={s.contT}>{current.title}</Text><Text style={s.contS}>Chapitre {prog[current.slug][0] + 1} sur {prog[current.slug][1]}</Text></View></LinearGradient></TouchableOpacity> : null}
      {all && !msg && list.length === 0 ? <Text style={s.mut}>Pas encore d'histoire ici. Elles sont publiées après relecture par l'équipe. Reviens vite ! 📖</Text> : null}
      {list.map((b) => (
        <TouchableOpacity key={b.slug} style={s.card} onPress={() => read(b)} activeOpacity={0.88}>
          <LinearGradient colors={GRAD[b.category] || GRAD.HEROINE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.cover}><Text style={{ fontSize: 38 }}>{b.icon}</Text></LinearGradient>
          <View style={{ flex: 1 }}><View style={s.tag}><Text style={s.tagT}>{TAG[b.category] || b.category}</Text></View><Text style={s.t}>{b.title}</Text><Text style={s.mut} numberOfLines={3}>{b.summary}</Text><Text style={s.meta}>{prog[b.slug]?.[2] ? "✓ Lue · " : ""}{b.readMin} min · {b.credit.split(" · ")[0]}</Text></View>
        </TouchableOpacity>))}
    </ScrollView>
  );
}
const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: colors.background },
  chip: { backgroundColor: "#fff", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9, marginRight: 8 }, chipT: { fontWeight: "800", color: colors.text, fontSize: 13 }, az: { backgroundColor: "#fff", borderRadius: 999, paddingHorizontal: 13, paddingVertical: 7 },
  cont: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 24, padding: 16, marginBottom: 14 }, contS: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 11.5 }, contT: { color: "#fff", fontFamily: "Poppins_700Bold", fontSize: 17, marginVertical: 2 },
  card: { flexDirection: "row", gap: 14, backgroundColor: "#fff", borderRadius: 24, padding: 12, marginBottom: 12 },
  cover: { width: 78, minHeight: 104, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  tag: { alignSelf: "flex-start", backgroundColor: "#FFD84D", borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, marginBottom: 4 }, tagT: { fontFamily: "Inter_700Bold", fontSize: 10.5, color: "#3B1D33" },
  t: { fontFamily: "Poppins_700Bold", color: colors.text, fontSize: 15 }, mut: { color: colors.textMuted, fontSize: 12.5, lineHeight: 18, marginTop: 2 }, meta: { color: colors.textMuted, fontSize: 11, marginTop: 4, fontWeight: "600" },
  back: { color: colors.rose, fontWeight: "800", fontSize: 15 }, title: { fontFamily: "Poppins_800ExtraBold", fontSize: 23, color: colors.text, marginTop: 12 }, credit: { color: colors.textMuted, fontSize: 11.5, marginTop: 4, marginBottom: 12 },
  chap: { fontFamily: "Poppins_700Bold", fontSize: 17, color: "#FF5470" }, body: { color: colors.text, marginTop: 8 },
  cta: { flex: 1.4, backgroundColor: colors.rose, borderRadius: 999, padding: 14, alignItems: "center" }, ctaT: { color: "#fff", fontWeight: "800" },
  ghost: { flex: 1, backgroundColor: "#fff", borderRadius: 999, padding: 14, alignItems: "center" }, ghostT: { fontWeight: "800", color: colors.text },
});
