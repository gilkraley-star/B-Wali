import React, { useState } from "react";
import { Alert, StyleSheet, Text } from "react-native";
import * as Clipboard from "expo-clipboard";
import { ApiError, apiRequest } from "../api/client";
import { Card, FieldLabel, PrimaryButton, TextInput } from "../theme/ui";

// Payer une formation : elle envoie l'argent avec son Mobile Money, puis recopie le numéro de transaction.
// Wali ne demande JAMAIS le code secret.
export default function PayCard({ slug, e, onChange }: { slug: string; e: any; onChange: (e: any) => void }) {
  const [ref, setRef] = useState(""); const [phone, setPhone] = useState(""); const [busy, setBusy] = useState(false); const [again, setAgain] = useState(false);
  const price = String(e.payAmount || 0).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " F CFA";
  const send = async () => {
    setBusy(true);
    try { const r = await apiRequest<any>(`/catalog/courses/${slug}/pay`, { method: "POST", body: { ref, phone } }); setAgain(false); onChange({ ...e, ...r, payNote: null }); }
    catch (x) { if (x instanceof ApiError && x.status) Alert.alert("Paiement", x.message); }
    setBusy(false);
  };
  if (e.payStatus === "A_VERIFIER" && !again) return <Card><Text style={s.h}>⏳ Paiement en vérification</Text><Text style={s.p}>L'équipe compare avec l'argent reçu. Ton accès s'ouvre juste après : reviens voir dans « Formations ».</Text><Text style={s.link} onPress={() => setAgain(true)}>Je me suis trompée de numéro de transaction</Text></Card>;
  return (
    <Card>
      <Text style={s.h}>💳 Payer {price}</Text>
      {e.payStatus === "REFUSE" ? <Text style={s.bad}>{e.payNote || "Paiement non retrouvé."}</Text> : null}
      <Text style={s.step}>1. Envoie {price} à :</Text>
      <Text style={s.to} selectable>{e.payInfo || "Les informations arrivent bientôt."}</Text>
      {e.payInfo ? <Text style={s.link} onPress={() => { Clipboard.setStringAsync((String(e.payInfo).match(/\+?\d[\d ]{6,}\d/) || [e.payInfo])[0]).catch(() => {}); Alert.alert("Copié", "Le numéro est copié."); }}>Copier le numéro</Text> : null}
      <Text style={s.step}>2. Recopie ici ce qui est écrit dans le SMS reçu :</Text>
      <FieldLabel>Numéro de transaction</FieldLabel><TextInput value={ref} onChangeText={setRef} autoCapitalize="characters" autoCorrect={false} />
      <FieldLabel>Numéro qui a envoyé l'argent</FieldLabel><TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <PrimaryButton title="J'ai payé" onPress={send} loading={busy} disabled={ref.trim().length < 4 || phone.trim().length < 6} />
      <Text style={s.p}>🔒 Wali ne te demandera jamais ton code secret. Si tu as moins de 18 ans, fais ce paiement avec un adulte de confiance.</Text>
    </Card>
  );
}
const s = StyleSheet.create({ h: { fontFamily: "Poppins_700Bold", fontSize: 17, color: "#3B1D33", marginBottom: 6 }, p: { color: "#6E5C68", lineHeight: 20, fontSize: 13.5 }, step: { color: "#3B1D33", fontFamily: "Inter_700Bold", marginTop: 12, marginBottom: 6 }, to: { backgroundColor: "#FFF3C4", color: "#3B1D33", borderRadius: 14, overflow: "hidden", padding: 14, fontFamily: "Inter_700Bold", fontSize: 16, lineHeight: 23 }, link: { color: "#FF5470", fontFamily: "Inter_700Bold", paddingVertical: 10 }, bad: { color: "#C23B3B", fontFamily: "Inter_700Bold", marginBottom: 6 } });
