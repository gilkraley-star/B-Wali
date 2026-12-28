import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity } from "react-native";
import { ApiError, apiRequest } from "../api/client";
import Listen from "../components/Listen";
import RichText from "../components/RichText";
import { readTime } from "./LibraryScreen";
import { useI18n } from "../i18n";
import { colors, spacing } from "../theme/colors";
import { PrimaryButton } from "../theme/ui";
import { Source, SourcesBlock, CertifiedBadge } from "../components/Sources";

interface Article {
  id: string;
  titleFr: string;
  bodyFr: string;
  reviewedBy?: string | null;
  sources?: Source[];
  author?: { fullName: string | null; profession: string | null; certified: boolean } | null;
}

export default function ArticleScreen({ route, navigation }: any) {
  const { slug } = route.params;
  const { t } = useI18n();
  const [article, setArticle] = useState<Article | null>(null);
  const [saved, setSaved] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const load = () => { setError(null); apiRequest<Article>(`/content/articles/${slug}`).then(setArticle).catch((e) => setError(e instanceof ApiError ? e.message : "Erreur de chargement.")); };
  useEffect(load, [slug]);

  const handleSave = async () => {
    try { await apiRequest(`/content/articles/${slug}/save`, { method: "POST" }); setSaved(true); } catch { /* le message « pas de connexion » s'affiche déjà */ }
  };

  if (!article) return <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg }}>{error ? <><Text style={styles.body}>{error}</Text><PrimaryButton title="Réessayer" onPress={load} /></> : <ActivityIndicator color={colors.rose} style={{ marginTop: 40 }} />}</ScrollView>;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg }}>
      <Text style={styles.title}>{article.titleFr}</Text>
      <Text style={styles.reviewed}>Lecture : {readTime(article.bodyFr)} min</Text>
      <Listen text={article.titleFr + ".\n" + article.bodyFr} />
      <RichText text={article.bodyFr} />
      {article.author?.fullName ? (
        <Text style={styles.reviewed}>
          Rédigé par {article.author.fullName}
          {article.author.profession ? `, ${article.author.profession}` : ""}
        </Text>
      ) : null}
      {article.author?.certified ? <CertifiedBadge /> : null}
      {article.reviewedBy && <Text style={styles.reviewed}>{t("library_reviewed_by")}: {article.reviewedBy}</Text>}
      <SourcesBlock sources={article.sources} />
      <TouchableOpacity style={styles.ask} activeOpacity={0.85} onPress={() => navigation.navigate("Professionnelles")}><Text style={styles.askT}>👩🏾‍⚕️ J'ai une question : écrire à une professionnelle</Text></TouchableOpacity>
      <PrimaryButton
        title={saved ? t("library_saved") : t("library_save_offline")}
        variant="secondary"
        onPress={handleSave}
        disabled={saved}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  title: { fontSize: 22, fontWeight: "700", color: colors.prune, marginBottom: spacing.md },
  body: { fontSize: 16, color: colors.text, lineHeight: 24, marginBottom: spacing.md },
  ask: { backgroundColor: "#F3E4FF", borderRadius: 20, padding: 16, marginTop: spacing.md }, askT: { color: "#5B2EA6", fontFamily: "Inter_700Bold", fontSize: 14, textAlign: "center" },
  reviewed: { fontSize: 12, color: colors.textMuted, marginBottom: spacing.md, fontStyle: "italic" },
});
