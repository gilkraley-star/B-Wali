import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { apiRequest, ApiError } from "../api/client";
import PromptModal from "../components/PromptModal";
import { useI18n } from "../i18n";
import { PrimaryButton } from "../theme/ui";
import { colors, spacing } from "../theme/colors";
import { useRealtime } from "../realtime/realtime";

interface Msg { id: string; body: string; mine: boolean; createdAt: string }

/**
 * Fil de discussion privé entre une fille et une professionnelle. Même écran pour les deux
 * côtés : on arrive ici soit avec { proId, proName } (côté fille, démarre ou retrouve la
 * conversation), soit avec { conversationId, withName } (côté pro, depuis sa boîte de réception).
 */
export default function ConversationScreen({ route, navigation }: any) {
  const { t, lang } = useI18n();
  const { proId, proName, conversationId: initialId, withName } = route.params || {};
  const [convId, setConvId] = useState<string | null>(initialId || null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [state, setState] = useState<"loading" | "error" | "ready">("loading");
  const [sending, setSending] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [anon, setAnon] = useState(true); // au premier message, la fille choisit ; anonyme par défaut
  const [reporting, setReporting] = useState(false);
  const listRef = useRef<FlatList>(null);
  const locale = lang === "en" ? "en-US" : "fr-FR";

  const load = useCallback(async () => {
    try {
      let id = convId;
      if (!id) {
        // Rien n'est créé tant qu'aucun message n'est envoyé : on cherche juste une ancienne conversation.
        const mine = await apiRequest<{ id: string; with: { id: string } }[]>("/messages/conversations", { silent: true });
        id = mine.find((c) => c.with.id === proId)?.id || null;
        if (id) setConvId(id);
      }
      if (id) {
        const r = await apiRequest<{ messages: Msg[]; blocked: boolean }>(`/messages/conversations/${id}`, { silent: true });
        setMsgs(r.messages);
        setBlocked(r.blocked);
      }
      setState("ready");
    } catch {
      setState((s) => (s === "ready" ? s : "error")); // un raté pendant la discussion n'efface pas l'écran
    }
  }, [convId, proId]);

  useEffect(() => { load(); }, [load]);
  useRealtime((e) => { if (e.t === "dm" && e.conv === convId) load(); });

  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      let id = convId;
      if (!id) id = (await apiRequest<{ id: string }>("/messages/start", { method: "POST", body: { proId, anonymous: anon } })).id;
      const m = await apiRequest<Msg>(`/messages/conversations/${id}`, { method: "POST", body: { body } });
      setText("");
      setMsgs((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      if (id !== convId) setConvId(id);
    } catch (e) {
      // Sans réseau, l'appli affiche déjà sa notification ; le texte reste dans le champ.
      if (!(e instanceof ApiError && e.status === 0)) Alert.alert(t("dm_not_sent"), e instanceof ApiError ? e.message : t("error_generic"));
    } finally {
      setSending(false);
    }
  };

  const options = () => {
    Alert.alert(t("dm_options"), undefined, [
      { text: t("dm_report"), onPress: () => setReporting(true) },
      ...(blocked ? [] : [{ text: t("dm_block"), style: "destructive" as const, onPress: confirmBlock }]),
      { text: t("cancel"), style: "cancel" as const },
    ]);
  };
  const confirmBlock = () => Alert.alert(t("dm_block"), t("dm_block_confirm"), [
    { text: t("cancel"), style: "cancel" },
    { text: t("dm_block_yes"), style: "destructive", onPress: async () => {
      try { await apiRequest(`/messages/conversations/${convId}/block`, { method: "POST" }); setBlocked(true); }
      catch (e) { if (!(e instanceof ApiError && e.status === 0)) Alert.alert(t("oops"), t("error_generic")); }
    } },
  ]);
  const report = async (reason: string) => {
    setReporting(false);
    try {
      await apiRequest(`/messages/conversations/${convId}/report`, { method: "POST", body: { reason } });
      Alert.alert(t("dm_thanks"), t("dm_report_sent"));
    } catch (e) { if (!(e instanceof ApiError && e.status === 0)) Alert.alert(t("oops"), t("error_generic")); }
  };

  useEffect(() => {
    navigation.setOptions({
      title: proName || withName || t("dm_title"),
      headerRight: convId ? () => (
        <TouchableOpacity onPress={options} hitSlop={12} accessibilityRole="button" accessibilityLabel={t("dm_options")} style={{ paddingHorizontal: 10 }}>
          <Text style={{ fontSize: 22, color: colors.prune }}>⋮</Text>
        </TouchableOpacity>) : undefined,
    });
  }, [convId, blocked, lang]);

  if (state === "loading") return <View style={styles.center}><ActivityIndicator color={colors.rose} /></View>;
  if (state === "error") return (
    <View style={styles.center}>
      <Text style={styles.empty}>{t("dm_load_error")}</Text>
      <PrimaryButton title={t("retry")} onPress={() => { setState("loading"); load(); }} />
    </View>);

  const day = (d: string) => new Date(d).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" });
  const newConvo = !convId && !!proId;

  return (
    <KeyboardAvoidingView style={styles.c} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <FlatList
        ref={listRef}
        data={msgs}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: spacing.md }}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={<Text style={styles.empty}>{proId ? t("dm_empty") : t("dm_empty_pro")}</Text>}
        renderItem={({ item, index }) => (
          <View>
            {index === 0 || day(msgs[index - 1].createdAt) !== day(item.createdAt) ? <Text style={styles.day}>{day(item.createdAt)}</Text> : null}
            <View style={[styles.bubble, item.mine ? styles.mine : styles.theirs]}>
              <Text style={[styles.bubbleText, item.mine && { color: "#fff" }]}>{item.body}</Text>
              <Text style={[styles.time, item.mine && { color: "#FFE0E6" }]}>{new Date(item.createdAt).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}</Text>
            </View>
          </View>
        )}
      />
      {newConvo ? (
        <View style={styles.anonRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.anonT}>{t("dm_anon")}</Text>
            <Text style={styles.anonS}>{t(anon ? "dm_anon_on" : "dm_anon_off")}</Text>
          </View>
          <Switch value={anon} onValueChange={setAnon} trackColor={{ true: colors.rose, false: "#E3D3DC" }} thumbColor="#fff" />
        </View>) : null}
      {blocked ? (
        <View style={styles.blockedBar}><Text style={styles.blockedT}>{t("dm_blocked")}</Text></View>
      ) : (
        <View style={styles.inputBar}>
          <TextInput style={styles.input} value={text} onChangeText={setText} placeholder={t("dm_placeholder")} placeholderTextColor="#B59CAE" multiline maxLength={2000} />
          <TouchableOpacity style={[styles.sendBtn, (!text.trim() || sending) && { opacity: 0.5 }]} onPress={send} disabled={!text.trim() || sending} accessibilityRole="button" accessibilityLabel={t("dm_send")}>
            <Text style={{ color: "#fff", fontSize: 16 }}>{sending ? "…" : "➤"}</Text>
          </TouchableOpacity>
        </View>
      )}
      <PromptModal visible={reporting} title={t("dm_report")} hint={t("dm_report_hint")} okLabel={t("forum_report_send")} onCancel={() => setReporting(false)} onSubmit={report} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.lg, backgroundColor: colors.background },
  day: { alignSelf: "center", backgroundColor: "#fff", color: "#7A5C6B", fontSize: 12, fontWeight: "700", paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, overflow: "hidden", marginVertical: 8 },
  time: { fontSize: 10.5, color: "#8C7A86", alignSelf: "flex-end", marginTop: 2 },
  anonRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: spacing.md, paddingVertical: 10, backgroundColor: "#F3E4FF" },
  anonT: { color: colors.prune, fontWeight: "700", fontSize: 13.5 }, anonS: { color: "#6E5C68", fontSize: 12, marginTop: 1 },
  empty: { color: "#6E5C68", textAlign: "center", marginTop: 40, lineHeight: 20, paddingHorizontal: 20 },
  bubble: { maxWidth: "80%", borderRadius: 16, paddingVertical: 9, paddingHorizontal: 13, marginBottom: 8 },
  mine: { backgroundColor: colors.rose, alignSelf: "flex-end", borderBottomRightRadius: 4 },
  theirs: { backgroundColor: "#fff", alignSelf: "flex-start", borderBottomLeftRadius: 4 },
  bubbleText: { color: colors.text, fontSize: 14, lineHeight: 19 },
  inputBar: { flexDirection: "row", alignItems: "flex-end", padding: spacing.sm, gap: 8, borderTopWidth: 1, borderTopColor: "#F0E3EC", backgroundColor: "#fff" },
  input: { flex: 1, backgroundColor: "#F7EEF3", borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, maxHeight: 110, fontSize: 14, color: colors.text },
  sendBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.rose, alignItems: "center", justifyContent: "center" },
  blockedBar: { padding: spacing.md, backgroundColor: "#F0E3EC" },
  blockedT: { textAlign: "center", color: "#6E5C68" },
});
