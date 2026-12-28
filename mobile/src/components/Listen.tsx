import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, TouchableOpacity } from "react-native";

// « Écouter » : la voix du téléphone lit le texte, pour celles qui lisent peu ou qui ont les mains occupées.
const lib = () => { try { return require("expo-speech"); } catch { return null; } };
export default function Listen({ text, lang = "fr-FR" }: { text: string; lang?: string }) {
  const [on, setOn] = useState(false);
  const run = useRef(0);
  const stop = () => { run.current++; setOn(false); try { lib()?.stop(); } catch {} };
  useEffect(() => stop, [text]);
  const start = () => {
    const S = lib(); if (!S) return;
    // Par petits morceaux : certains téléphones refusent les textes longs.
    const parts = (text.replace(/[^\p{L}\p{N}\p{P}\s]/gu, " ").match(/[^.!?\n]+[.!?\n]*/g) || [text]).map((x) => x.trim()).filter(Boolean);
    const me = ++run.current; let i = 0; setOn(true);
    const next = () => { if (me !== run.current) return; if (i >= parts.length) { setOn(false); return; } try { S.speak(parts[i++], { language: lang, rate: 0.95, onDone: next, onError: () => { if (me === run.current) setOn(false); } }); } catch { setOn(false); } };
    next();
  };
  return <TouchableOpacity style={[s.b, on && s.on]} onPress={on ? stop : start} activeOpacity={0.85} accessibilityRole="button"><Text style={[s.t, on && { color: "#fff" }]}>{on ? "⏹ Arrêter" : "🔊 Écouter"}</Text></TouchableOpacity>;
}
const s = StyleSheet.create({ b: { alignSelf: "flex-start", backgroundColor: "#F3E4FF", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9, marginVertical: 8 }, on: { backgroundColor: "#8E5CFF" }, t: { color: "#5B2EA6", fontFamily: "Inter_700Bold", fontSize: 13.5 } });
