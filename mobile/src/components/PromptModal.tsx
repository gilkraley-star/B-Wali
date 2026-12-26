import React, { useEffect, useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, View } from "react-native";
import { colors, spacing } from "../theme/colors";
import { PrimaryButton, TextInput } from "../theme/ui";
import { useI18n } from "../i18n";

// Petite fenêtre avec un champ de texte. Remplace Alert.prompt, qui n'existe que sur iPhone
// (sur Android, le bouton ne faisait rien du tout).
export default function PromptModal({ visible, title, hint, okLabel, onCancel, onSubmit }: {
  visible: boolean; title: string; hint?: string; okLabel: string; onCancel: () => void; onSubmit: (text: string) => void;
}) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  useEffect(() => { if (visible) setText(""); }, [visible]);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <KeyboardAvoidingView style={s.back} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={s.card}>
          <Text style={s.title}>{title}</Text>
          {hint ? <Text style={s.hint}>{hint}</Text> : null}
          <TextInput value={text} onChangeText={setText} multiline maxLength={500} autoFocus style={{ minHeight: 90, textAlignVertical: "top" }} />
          <PrimaryButton title={okLabel} disabled={!text.trim()} onPress={() => onSubmit(text.trim())} />
          <PrimaryButton title={t("cancel")} variant="secondary" onPress={onCancel} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  back: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "center", padding: spacing.lg },
  card: { backgroundColor: colors.background, borderRadius: 24, padding: spacing.lg },
  title: { fontFamily: "Poppins_700Bold", fontSize: 17, color: colors.prune },
  hint: { color: "#6E5C68", marginTop: 4, marginBottom: spacing.sm, lineHeight: 19 },
});
