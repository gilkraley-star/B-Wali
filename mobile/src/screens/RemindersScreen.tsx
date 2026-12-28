import React, { useEffect, useState } from "react";
import { Alert, FlatList, StyleSheet, Switch, Text, TouchableOpacity, View } from "react-native";
import { ApiError, apiRequest } from "../api/client";
import { useI18n } from "../i18n";
import { colors, spacing } from "../theme/colors";
import { Card, FieldLabel, PrimaryButton, ScreenTitle, TextInput } from "../theme/ui";
import { CustomReminder, nextStart, saveCustomReminders } from "../notifications";

const IDEAS = ["Préparer mes protections", "Acheter des serviettes", "Mettre une bouillotte dans mon sac", "Boire et me reposer"];
const DAYS = [0, 1, 2, 3, 5, 7];
const when = (n: number) => (n === 0 ? "le jour même" : n === 1 ? "la veille" : `${n} jours avant`);

// Rappels écrits par la fille. Ils sonnent sur le téléphone, à 9 h, avant ses prochaines règles estimées.
export default function RemindersScreen() {
  const { t } = useI18n();
  const [list, setList] = useState<CustomReminder[]>([]);
  const [label, setLabel] = useState(""); const [days, setDays] = useState(2);
  const [start, setStart] = useState<string | null>(null); const [msg, setMsg] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const load = async (ask = false) => {
    try {
      const l = await apiRequest<CustomReminder[]>("/cycle/reminders", { silent: true }); setList(l); setMsg(null);
      const ok = await saveCustomReminders(l);
      if (!ok && ask) Alert.alert("Rappels", "Autorise les notifications de Wali dans les réglages du téléphone, sinon le rappel ne sonnera pas.");
    } catch (e) { setMsg(e instanceof ApiError ? e.message : "Erreur de chargement."); }
  };
  useEffect(() => { load(); nextStart().then(setStart).catch(() => {}); }, []);
  const act = async (f: () => Promise<unknown>) => { setBusy(true); try { await f(); await load(true); } catch (e) { if (e instanceof ApiError && e.status) Alert.alert("Rappels", e.message); } setBusy(false); };
  const add = () => act(async () => { await apiRequest("/cycle/reminders", { method: "POST", body: { label: label.trim(), daysBefore: days } }); setLabel(""); });
  const dateOf = (n: number) => { if (!start) return null; const [y, m, d] = start.split("-").map(Number); return new Date(y, m - 1, d - n); };
  return (
    <FlatList style={s.c} contentContainerStyle={{ padding: spacing.lg }} data={list} keyExtractor={(r) => r.id} keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View>
          <ScreenTitle>{t("cycle_reminders")}</ScreenTitle>
          <Text style={s.p}>{start ? "Tes rappels sonnent à 9 h, avant la date estimée de tes prochaines règles." : "Note d'abord le début de tes dernières règles dans Mon Cycle : Wali saura quand te rappeler."}</Text>
          <Card>
            <FieldLabel>De quoi veux-tu te souvenir ?</FieldLabel>
            <TextInput value={label} onChangeText={setLabel} placeholder="Ex. Préparer mes protections" maxLength={80} />
            <View style={s.wrap}>{IDEAS.map((x) => <TouchableOpacity key={x} style={s.chip} onPress={() => setLabel(x)}><Text style={s.chipT}>{x}</Text></TouchableOpacity>)}</View>
            <FieldLabel>Quand ?</FieldLabel>
            <View style={s.wrap}>{DAYS.map((n) => <TouchableOpacity key={n} style={[s.chip, days === n && s.on]} onPress={() => setDays(n)}><Text style={[s.chipT, days === n && { color: "#fff" }]}>{when(n)}</Text></TouchableOpacity>)}</View>
            <PrimaryButton title="Ajouter ce rappel" onPress={add} loading={busy} disabled={!label.trim()} />
            <Text style={s.small}>Le texte s'affichera sur ton écran : écris-le comme tu veux qu'on le voie.</Text>
          </Card>
          {msg ? <Text style={s.p}>{msg}</Text> : null}
        </View>}
      renderItem={({ item: r }) => { const d = dateOf(r.daysBefore); return (
        <Card style={s.row}><Text style={{ fontSize: 22 }}>⏰</Text>
          <View style={{ flex: 1 }}><Text style={s.t}>{r.label}</Text><Text style={s.small}>{when(r.daysBefore)}{d && d.getTime() > Date.now() ? " · " + d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) : ""}</Text></View>
          <Switch value={r.active} onValueChange={() => act(() => apiRequest(`/cycle/reminders/${r.id}`, { method: "PATCH", body: { active: !r.active } }))} trackColor={{ false: "#E5D9DD", true: colors.rose }} thumbColor="#fff" />
        </Card>); }} />
  );
}
const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: colors.background }, p: { color: "#6E5C68", lineHeight: 20, marginBottom: spacing.sm }, row: { flexDirection: "row", alignItems: "center", gap: 12 },
  t: { color: colors.text, fontFamily: "Inter_700Bold", fontSize: 15 }, small: { color: colors.textMuted, fontSize: 12, marginTop: 3, lineHeight: 17 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 8 }, chip: { backgroundColor: "#FFF0E9", borderRadius: 999, paddingHorizontal: 13, paddingVertical: 8 }, on: { backgroundColor: "#FF5470" }, chipT: { color: "#3B1D33", fontSize: 13, fontFamily: "Inter_600SemiBold" },
});
