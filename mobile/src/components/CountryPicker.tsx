import React, { useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { AFRICA } from "../config/africa";
import { africaOf } from "../config/countries";
import { TextInput } from "../theme/ui";

const plain = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const SORTED = [...AFRICA].sort((a, b) => plain(a.name).localeCompare(plain(b.name)));

// Choix du pays : une seule ligne (drapeau + nom), qui ouvre une liste avec recherche.
export default function CountryPicker({ value, onChange, note }: { value: string; onChange: (code: string) => void; note?: string | null }) {
  const [open, setOpen] = useState(false); const [q, setQ] = useState("");
  const c = africaOf(value);
  const list = useMemo(() => SORTED.filter((x) => !q || plain(x.name).includes(plain(q.trim())) || x.dial.startsWith(q.replace(/\D/g, "") || "x")), [q]);
  return (
    <View>
      <TouchableOpacity style={s.row} onPress={() => { setQ(""); setOpen(true); }} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel={"Pays : " + c.name + ". Changer"}>
        <Text style={{ fontSize: 28 }}>{c.flag}</Text>
        <View style={{ flex: 1 }}><Text style={s.name}>{c.name}</Text>{note ? <Text style={s.note}>{note}</Text> : null}</View>
        <Text style={s.change}>Changer</Text>
      </TouchableOpacity>
      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView style={s.back} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={s.sheet}>
            <View style={s.head}><Text style={s.h}>Ton pays</Text><TouchableOpacity onPress={() => setOpen(false)} hitSlop={12}><Text style={s.x}>✕</Text></TouchableOpacity></View>
            <TextInput value={q} onChangeText={setQ} placeholder="🔎 Chercher un pays" autoCorrect={false} />
            <FlatList data={list} keyExtractor={(x) => x.code} keyboardShouldPersistTaps="handled" style={{ marginTop: 8 }} initialNumToRender={16}
              ListEmptyComponent={<Text style={s.note}>Aucun pays trouvé.</Text>}
              renderItem={({ item }) => (
                <TouchableOpacity style={[s.item, item.code === value && s.on]} onPress={() => { onChange(item.code); setOpen(false); }}>
                  <Text style={{ fontSize: 24 }}>{item.flag}</Text><Text style={s.itemT}>{item.name}</Text><Text style={s.note}>+{item.dial}</Text>
                </TouchableOpacity>)} />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: 20, borderWidth: 1.5, borderColor: "#F3DEE1", paddingHorizontal: 14, paddingVertical: 11 },
  name: { fontFamily: "Inter_700Bold", color: "#3B1D33", fontSize: 15.5 }, note: { color: "#8C7A86", fontSize: 12.5, marginTop: 1 }, change: { color: "#FF5470", fontFamily: "Inter_700Bold", fontSize: 13 },
  back: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" }, sheet: { backgroundColor: "#FFF6F0", borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 18, height: "82%" },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }, h: { fontFamily: "Poppins_700Bold", fontSize: 19, color: "#3B1D33" }, x: { fontSize: 20, color: "#8C7A86", padding: 4 },
  item: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11, paddingHorizontal: 10, borderRadius: 14 }, on: { backgroundColor: "#FFE3E8" }, itemT: { flex: 1, color: "#3B1D33", fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
