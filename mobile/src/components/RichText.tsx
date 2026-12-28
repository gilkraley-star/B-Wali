import React from "react";
import { StyleSheet, Text, View } from "react-native";
// Texte de fiche : une ligne en MAJUSCULES devient un titre, « • » une puce, « 1. » une étape.
export default function RichText({ text }: { text: string }) {
  return <View>{text.split("\n").map((raw, i) => {
    const l = raw.trim(); if (!l) return <View key={i} style={{ height: 8 }} />;
    const b = l.match(/^[•\-]\s*(.*)$/), n = l.match(/^(\d+)[.)]\s+(.*)$/);
    const title = n && n[2] === n[2].toUpperCase() && /[A-ZÀ-Ý]{3}/.test(n[2]) ? n[2] : l === l.toUpperCase() && /[A-ZÀ-Ý]{3}/.test(l) && l.length < 80 ? l : null;
    if (title) { const low = title.toLowerCase().replace(/\b(vih|hpv|ist|onu|wali)\b/g, (x) => x.toUpperCase()); return <Text key={i} style={s.h}>{low.charAt(0).toUpperCase() + low.slice(1).replace(/\s*:$/, "")}</Text>; }
    if (n) return <View key={i} style={s.row}><View style={s.num}><Text style={s.numT}>{n[1]}</Text></View><Text style={[s.p, { flex: 1 }]}>{n[2]}</Text></View>;
    if (b) return <View key={i} style={s.row}><Text style={s.dot}>●</Text><Text style={[s.p, { flex: 1 }]}>{b[1]}</Text></View>;
    return <Text key={i} style={s.p}>{l}</Text>;
  })}</View>;
}
const s = StyleSheet.create({
  h: { fontFamily: "Poppins_700Bold", fontSize: 17, color: "#FF5470", marginTop: 6, marginBottom: 6 }, p: { fontSize: 16, lineHeight: 25, color: "#3B1D33", fontFamily: "Inter_400Regular" },
  row: { flexDirection: "row", gap: 10, marginBottom: 6 }, dot: { color: "#FF8A5B", fontSize: 9, lineHeight: 25 }, num: { width: 24, height: 24, borderRadius: 12, backgroundColor: "#FF5470", alignItems: "center", justifyContent: "center" }, numT: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 12 },
});
