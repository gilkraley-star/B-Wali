import React, { useCallback, useMemo, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { ScrollView, FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { apiRequest, ApiError } from "../api/client";
import { useI18n } from "../i18n";
import { colors, spacing } from "../theme/colors";
import { ScreenTitle, TextInput } from "../theme/ui";

interface Category { id: string; slug: string; titleFr: string }
interface Article { id: string; slug: string; titleFr: string; bodyFr?: string; categoryId?: string; category?: { titleFr: string; slug?: string } }
const LOOK: Record<string, [string, string, string]> = { "cycle-menstruel": ["🩸", "#FFE3E8", "Le cycle"], "premieres-regles": ["🌸", "#FFE8F1", "Premières règles"], "hygiene-menstruelle": ["🧼", "#DDF5F0", "Hygiène"], puberte: ["🌱", "#DDF5E4", "Puberté"], contraception: ["💊", "#EBDDFF", "Contraception"], ist: ["🛡️", "#DCEBFF", "IST"], consentement: ["✋🏾", "#FFF3C4", "Consentement"], violences: ["💜", "#F3E4FF", "Violences"], "sante-mentale": ["🧠", "#FFE8D6", "Moral"], "grossesse-maternite": ["🤰🏾", "#FFE3E8", "Grossesse"] };
const plain = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const readTime = (t?: string) => Math.max(1, Math.round((t || "").split(/\s+/).length / 170));

export default function LibraryScreen({ navigation }: any) {
  const { t } = useI18n();
  const [cats, setCats] = useState<Category[]>([]);
  const [arts, setArts] = useState<Article[] | null>(null);
  const [cat, setCat] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [error, setError] = useState<string | null>(null);
  useFocusEffect(useCallback(() => {
    // apiRequest redonne la dernière version gardée sur le téléphone quand il n'y a pas internet.
    Promise.all([apiRequest<Category[]>("/content/categories", { silent: true }), apiRequest<Article[]>("/content/articles", { silent: true })])
      .then(([c, a]) => { setCats(c); setArts(a); setError(null); }).catch((e) => { setError(e instanceof ApiError && e.status === 0 ? "📴 Connecte-toi à internet une première fois pour charger les fiches." : e.message); setArts((x) => x || []); });
  }, []));
  const slugOf = (a: Article) => a.category?.slug || cats.find((c) => c.id === a.categoryId || c.titleFr === a.category?.titleFr)?.slug || "";
  const used = cats.filter((c) => (arts || []).some((a) => slugOf(a) === c.slug));
  const shown = useMemo(() => (arts || []).filter((a) => (!cat || slugOf(a) === cat) && (!q.trim() || plain(a.titleFr + " " + (a.bodyFr || "")).includes(plain(q.trim())))), [arts, cat, q, cats]);
  return (
    <FlatList style={s.c} contentContainerStyle={{ padding: spacing.lg }} data={shown} keyExtractor={(a) => a.id} keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View>
          <ScreenTitle>{t("library_title")}</ScreenTitle>
          <TextInput value={q} onChangeText={setQ} placeholder="🔎 Règles, douleur, vaccin…" autoCorrect={false} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 12, flexGrow: 0 }}>
            {[null, ...used].map((c) => { const on = cat === (c?.slug || null), l = c ? LOOK[c.slug] : null; return <TouchableOpacity key={c?.slug || "all"} onPress={() => setCat(c?.slug || null)} style={[s.chip, on && s.chipOn]}><Text style={[s.chipT, on && { color: "#fff" }]}>{c ? (l ? l[0] + " " + l[2] : c.titleFr) : "Tout"}</Text></TouchableOpacity>; })}
          </ScrollView>
          {error ? <Text style={s.mut}>{error}</Text> : null}
          {arts && !error && !shown.length ? <Text style={s.mut}>{q ? "Aucune fiche avec ce mot. Tu peux poser ta question à une professionnelle." : "Les fiches arrivent après relecture par l'équipe."}</Text> : null}
        </View>}
      renderItem={({ item: a }) => { const l = LOOK[slugOf(a)] || ["📖", "#FFE9DE", ""]; return (
        <TouchableOpacity style={s.card} activeOpacity={0.88} onPress={() => navigation.navigate("Article", { slug: a.slug })}>
          <View style={[s.ico, { backgroundColor: l[1] }]}><Text style={{ fontSize: 26 }}>{l[0]}</Text></View>
          <View style={{ flex: 1 }}><Text style={s.t}>{a.titleFr}</Text><Text style={s.mut}>{l[2] || a.category?.titleFr || ""}{a.bodyFr ? ` · ${readTime(a.bodyFr)} min` : ""}</Text></View><Text style={{ color: "#FF5470", fontSize: 22 }}>›</Text>
        </TouchableOpacity>); }} />
  );
}
const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: colors.background },
  chip: { backgroundColor: "#fff", borderRadius: 999, borderWidth: 1.5, borderColor: "#F3DEE1", paddingHorizontal: 14, paddingVertical: 9, marginRight: 8 }, chipOn: { backgroundColor: "#FF5470", borderColor: "#FF5470" }, chipT: { color: "#3B1D33", fontFamily: "Inter_600SemiBold", fontSize: 13 },
  card: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "#fff", borderRadius: 22, padding: 14, marginBottom: 10 }, ico: { width: 52, height: 52, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  t: { fontFamily: "Poppins_700Bold", fontSize: 15, lineHeight: 21, color: colors.prune }, mut: { color: colors.textMuted, marginTop: 2, fontSize: 12.5, lineHeight: 18 },
});
