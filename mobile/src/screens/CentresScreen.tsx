import React, { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../api/client";
import { ActivityIndicator, FlatList, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useAuth } from "../context/AuthContext";
import { getCountry } from "../config/countries";
import { TextInput } from "../theme/ui";

interface C { nom: string; type: string; ville: string; quartier?: string; lat?: number; lng?: number; tel?: string }
const conv = (c: any): C => ({ nom: c.name, type: c.kind, ville: c.city, quartier: c.district || undefined, lat: c.lat ?? undefined, lng: c.lng ?? undefined, tel: c.phone || undefined });
const plain = (x: string) => (x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Centres de santé du pays de la fille : 10 grands centres (gardés dans l'appli), puis tous les autres par région.
export default function CentresScreen() {
  const { user } = useAuth();
  const country = getCountry(user?.country);
  const [remote, setRemote] = useState<C[] | null>(null);
  const [regions, setRegions] = useState<string[]>([]);
  const [region, setRegion] = useState<string | null>(null);
  const [more, setMore] = useState<C[] | null>(null);
  const [err, setErr] = useState(false);
  const [q, setQ] = useState("");
  useEffect(() => {
    setRegion(null); setMore(null);
    apiRequest<any[]>("/catalog/health-centers", { silent: true }).then((l) => setRemote(l.map(conv))).catch(() => {});
    apiRequest<{ regions: string[] }>("/catalog/health-centers/more", { silent: true }).then((r) => setRegions(r.regions)).catch(() => {});
  }, [user?.country]);
  const pick = (r: string | null) => {
    setRegion(r); setMore(null); setErr(false); setQ("");
    if (r) apiRequest<{ list: any[] }>("/catalog/health-centers/more?region=" + encodeURIComponent(r), { silent: true }).then((x) => setMore(x.list.map(conv))).catch(() => { setMore([]); setErr(true); });
  };
  const base: C[] | null = region ? more : remote && remote.length ? remote : country.centres;
  const list = useMemo(() => (base || []).filter((c) => !q || plain(c.nom + " " + c.ville).includes(plain(q.trim()))), [base, q]);
  const maps = (c: C) => Linking.openURL(c.lat && c.lng ? `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}` : "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent([c.nom, c.ville, country.name].filter(Boolean).join(" "))).catch(() => {});
  return (
    <FlatList style={{ flex: 1, backgroundColor: "#FFF6F0" }} contentContainerStyle={{ padding: 20 }} data={list} keyExtractor={(c, i) => c.nom + i} initialNumToRender={12} keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View>
          <Text style={s.h}>{country.flag} {country.name}</Text>
          {regions.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 10 }}>
              {[null, ...regions].map((r) => <TouchableOpacity key={r || "top"} onPress={() => pick(r)} style={[s.chip, region === r && s.chipOn]}><Text style={[s.chipT, region === r && { color: "#fff" }]}>{r || "⭐ Grands centres"}</Text></TouchableOpacity>)}
            </ScrollView>) : null}
          <TextInput value={q} onChangeText={setQ} placeholder="🔎 Chercher un centre ou une ville" autoCorrect={false} />
          {region && !more ? <ActivityIndicator color="#FF5470" style={{ margin: 24 }} /> : null}
          {err ? <Text style={s.t}>📴 Connecte-toi à internet pour voir cette région.</Text> : null}
          {base && !err && !list.length ? <Text style={[s.t, { marginTop: 14 }]}>Aucun centre trouvé. Essaie un autre mot.</Text> : null}
        </View>}
      renderItem={({ item: c }) => (
        <View style={s.card}>
          <Text style={s.n}>{c.nom}</Text>{c.type ? <Text style={s.t}>{c.type}</Text> : null}{c.quartier || c.ville ? <Text style={s.t}>📍 {[c.quartier, c.ville].filter(Boolean).join(", ")}</Text> : null}
          <View style={s.row}>
            <TouchableOpacity style={s.btn} onPress={() => maps(c)}><Text style={s.btnT}>{c.lat && c.lng ? "📍 Itinéraire" : "🗺️ Chercher sur la carte"}</Text></TouchableOpacity>
            {c.tel ? <TouchableOpacity style={s.tel} onPress={() => Linking.openURL("tel:" + c.tel!.replace(/\s/g, "")).catch(() => {})}><Text style={s.telT}>📞 Appeler</Text></TouchableOpacity> : null}
          </View>
        </View>)}
      ListFooterComponent={
        <View>
          <View style={s.help}><Text style={s.n}>Avant de te déplacer</Text><Text style={s.t}>Demande à quelqu'un du quartier si le centre est ouvert et à quelle heure : ces informations peuvent changer. En urgence, va au plus proche.</Text></View>
          {country.code !== "CF" ? <Text style={s.src}>Liste établie à partir des données publiques des ministères de la Santé (Maina et al., Scientific Data, 2019) et de sources en ligne. Une erreur ? Dis-le à l'équipe.</Text> : null}
        </View>}
    />
  );
}
const s = StyleSheet.create({
  h: { fontFamily: "Poppins_700Bold", fontSize: 20, color: "#3B1D33", marginBottom: 6 },
  chip: { backgroundColor: "#fff", borderRadius: 999, borderWidth: 1.5, borderColor: "#F3DEE1", paddingHorizontal: 14, paddingVertical: 8, marginRight: 8 }, chipOn: { backgroundColor: "#FF5470", borderColor: "#FF5470" }, chipT: { color: "#3B1D33", fontFamily: "Inter_600SemiBold", fontSize: 13 },
  card: { backgroundColor: "#fff", borderRadius: 22, padding: 16, marginTop: 12, shadowColor: "#3B1D33", shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  n: { fontFamily: "Inter_700Bold", fontSize: 15, color: "#3B1D33" }, t: { fontSize: 12.5, color: "#6E5C68", marginTop: 3, lineHeight: 17 },
  row: { flexDirection: "row", gap: 10, marginTop: 12 }, btn: { backgroundColor: "#FF5470", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9 }, btnT: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 12.5 },
  tel: { backgroundColor: "#F3E4FF", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9 }, telT: { color: "#3B1D33", fontSize: 12.5, fontFamily: "Inter_600SemiBold" },
  help: { backgroundColor: "#E8F7E4", borderRadius: 22, padding: 16, marginTop: 16 }, src: { color: "#8C7A86", fontSize: 11, lineHeight: 16, marginTop: 12 },
});
