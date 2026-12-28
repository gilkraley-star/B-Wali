// Le direct (LiveKit) a besoin de TextEncoder/TextDecoder, qui n'existent pas nativement dans
// le moteur JS de React Native (Hermes) — d'où l'erreur "Property 'TextDecoder' doesn't exist"
// qui empêchait le module vidéo de se charger. Le polyfill "fast-text-encoding" essayé d'abord
// ne gère pas l'option { fatal: true } utilisée par une dépendance de LiveKit ("the 'fatal'
// option is unsupported") : on utilise donc "text-encoding", qui implémente la norme complète.
// Ce correctif doit être la toute première chose exécutée, avant tout le reste de l'appli.
import { TextEncoder, TextDecoder } from "text-encoding";
if (typeof (global as any).TextEncoder === "undefined") (global as any).TextEncoder = TextEncoder;
if (typeof (global as any).TextDecoder === "undefined") (global as any).TextDecoder = TextDecoder;
import React, { useEffect, useState } from "react";
import "./src/theme/font";
import { isDark, loadTheme, onTheme, refreshTheme } from "./src/theme/dark";
import { useFonts } from "expo-font";
import { Poppins_600SemiBold, Poppins_700Bold, Poppins_800ExtraBold } from "@expo-google-fonts/poppins";
import { Caveat_500Medium, Caveat_700Bold } from "@expo-google-fonts/caveat";
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from "@expo-google-fonts/inter";
import { StatusBar } from "expo-status-bar";
import { AppState, Text, TextInput } from "react-native";
// La taille de police choisie dans le téléphone ne déforme plus les écrans (cartes coupées, mots cassés).
(Text as any).defaultProps = { ...((Text as any).defaultProps || {}), allowFontScaling: false };
(TextInput as any).defaultProps = { ...((TextInput as any).defaultProps || {}), allowFontScaling: false };
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "./src/context/AuthContext";
import { I18nProvider } from "./src/i18n";
import { NetProvider } from "./src/context/NetContext";
import AppNavigator from "./src/navigation/AppNavigator";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppIntro } from "./src/components/Intro";
import AppLock from "./src/components/AppLock";
import { ScrollView, FlatList } from "react-native";
import { KeyboardTapDismiss } from "./src/theme/kb";
import ErrorBoundary from "./src/components/ErrorBoundary";
import { startBubbleWatcher } from "./src/bubble";

// Filet de sécurité : une erreur JS qui survient hors du rendu (dans un callback natif, par
// exemple pendant le direct) ne passe PAS par ErrorBoundary et, en version publiée, ferme
// l'appli d'un coup sans aucun message. On intercepte ce cas précis pour ne plus jamais fermer
// l'appli toute seule : on affiche juste une alerte et on continue.
(() => {
  const g: any = global as any;
  if (g.ErrorUtils && !g.__waliErrorHandlerInstalled) {
    g.__waliErrorHandlerInstalled = true;
    const prev = g.ErrorUtils.getGlobalHandler?.();
    g.ErrorUtils.setGlobalHandler((error: any, isFatal?: boolean) => {
      try { console.warn("Erreur interceptée (appli non fermée) :", error); } catch {}
      if (!isFatal) { prev?.(error, isFatal); return; }
      try {
        const { Alert } = require("react-native");
        // Message simple ; le détail technique n'apparaît que si on le demande (pour l'envoyer à l'équipe).
        const detail = String(error?.stack || error?.message || error).slice(0, 500);
        Alert.alert("Oups, un problème est survenu", "Continue d'utiliser Wali normalement ; si l'écran reste figé, reviens en arrière.", [
          { text: "Voir le détail", onPress: () => Alert.alert("Détail pour l'équipe Wali", detail) },
          { text: "OK" },
        ]);
      } catch {}
    });
  }
})();

// Un tap n'importe où (hors du champ en cours) ferme le clavier ; faire défiler aussi.
(ScrollView as any).defaultProps = { ...(ScrollView as any).defaultProps, keyboardShouldPersistTaps: "handled", keyboardDismissMode: "on-drag" };
(FlatList as any).defaultProps = { ...(FlatList as any).defaultProps, keyboardShouldPersistTaps: "handled", keyboardDismissMode: "on-drag" };
export default function App() {
  const [fontsLoaded] = useFonts({ Poppins_600SemiBold, Poppins_700Bold, Poppins_800ExtraBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Caveat_500Medium, Caveat_700Bold });
  const [intro, setIntro] = useState<null | "long" | "short" | "done">(null);
  useEffect(() => { startBubbleWatcher(); }, []);
  // Thème clair / sombre : lu avant le premier affichage, puis revu au retour dans l'appli et chaque minute (mode auto).
  const [theme, setTheme] = useState<null | "clair" | "sombre">(null);
  useEffect(() => {
    const show = () => setTheme(isDark() ? "sombre" : "clair");
    loadTheme().then(show);
    const off = onTheme(show);
    const st = AppState.addEventListener("change", (x) => { if (x === "active") refreshTheme(); });
    const iv = setInterval(refreshTheme, 60000);
    return () => { off(); st.remove(); clearInterval(iv); };
  }, []);
  useEffect(() => { (async () => {
    let seen = null; try { seen = await AsyncStorage.getItem("wali.introSeen"); await AsyncStorage.setItem("wali.introSeen", "1"); } catch {}
    setIntro(seen ? "short" : "long");
  })(); }, []);
  if (!fontsLoaded || !theme) return null;
  return (
    <ErrorBoundary>
    <KeyboardTapDismiss>
    <SafeAreaProvider>
      <I18nProvider>
        <AuthProvider>
          <NetProvider>
            <StatusBar style={theme === "sombre" ? "light" : "dark"} />
            <AppNavigator key={theme} />
            {intro === "long" || intro === "short" ? <AppIntro long={intro === "long"} onDone={() => setIntro("done")} /> : null}
            <AppLock />
          </NetProvider>
        </AuthProvider>
      </I18nProvider>
    </SafeAreaProvider>
    </KeyboardTapDismiss>
    </ErrorBoundary>
  );
}
