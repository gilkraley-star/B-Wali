import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { play as snd } from "../../games/sounds";
import { Kind2, MAX2, PASS2, PER_LEVEL, Q2, questions2, themeOf } from "../../games/quiz2";
import { loadLocal, submitQuiz2 } from "../../games/gamesStore";
import { EndSheet, F, GBtn, Hero, Pop, Shake, useTimers } from "../../games/kit";

const TIME = 25; // secondes par question (le chrono peut être coupé)
const CHEER = ["Bravo !", "Super !", "Bien joué !", "Excellent !", "Tu gères !"];
const LETTER = ["A", "B", "C", "D"];

export default function QuizScreen({ route, navigation }: any) {
  const kind: Kind2 = route.params?.kind === "english" ? "english" : "culture";
  const en = kind === "english";
  const [open, setOpen] = useState(1);
  const [best, setBest] = useState<Record<string, number>>({});
  const [level, setLevel] = useState<number | null>(null);
  const [qs, setQs] = useState<Q2[]>([]);
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<number[]>([]);
  const [combo, setCombo] = useState(0);
  const [half, setHalf] = useState<number[]>([]); // choix retirés par le joker
  const [joker, setJoker] = useState(true);
  const [timed, setTimed] = useState(true);
  const [end, setEnd] = useState<{ right: number; earned: number } | null>(null);
  const [bad, setBad] = useState(0);
  const bar = useRef(new Animated.Value(1)).current;
  const { after, clear } = useTimers();
  const list = useRef<FlatList>(null);

  const refresh = () => loadLocal().then((g) => { setOpen(Math.min(MAX2, g.open["quiz-" + kind] || 1)); setBest(g.best || {}); });
  useEffect(() => { navigation.setOptions({ title: en ? "Quiz d'anglais 🇬🇧" : "Quiz de culture 🧠" }); refresh(); }, [kind]);

  const done = ans.length > i;
  useEffect(() => { // chrono de la question
    if (level === null || end || done || !timed) { bar.stopAnimation(); return; }
    bar.setValue(1);
    const a = Animated.timing(bar, { toValue: 0, duration: TIME * 1000, easing: Easing.linear, useNativeDriver: false });
    a.start(({ finished }) => { if (finished) pick(-1); });
    return () => a.stop();
  }, [level, i, done, timed, !!end]);

  function start(n: number) { clear(); setLevel(n); setQs(questions2(kind, n)); setI(0); setAns([]); setCombo(0); setHalf([]); setJoker(true); setEnd(null); }
  function pick(c: number) {
    if (ans.length > i) return;
    const ok = c === qs[i].right;
    snd(ok ? "good" : "bad"); setAns((a) => (a.length > i ? a : [...a, c])); setCombo(ok ? combo + 1 : 0); if (!ok) setBad((n) => n + 1);
  }
  async function next() {
    if (i < PER_LEVEL - 1) { setI(i + 1); setHalf([]); return; }
    const right = ans.filter((a, k) => a === qs[k].right).length;
    const earned = await submitQuiz2(kind, level!, ans, right);
    snd(right >= PASS2 ? "win" : "lose"); setEnd({ right, earned }); refresh();
  }
  function useJoker() { const q = qs[i]; const w = q.choices.map((_, k) => k).filter((k) => k !== q.right); const keep = w[Math.floor(Math.random() * w.length)]; setHalf(w.filter((k) => k !== keep)); setJoker(false); snd("tap"); }

  if (level === null) {
    const rows = Array.from({ length: MAX2 / 4 }, (_, r) => [1, 2, 3, 4].map((c) => r * 4 + c));
    return (
      <FlatList ref={list} style={s.c} contentContainerStyle={{ padding: 18, paddingBottom: 40 }} data={rows} keyExtractor={(r) => String(r[0])}
        ListHeaderComponent={
          <View style={{ marginBottom: 14 }}>
            <Hero e={en ? "🇬🇧" : "🧠"} colors={en ? ["#4C6FFF", "#8E5CFF"] : ["#8E5CFF", "#FF5470"]} title={`Niveau ${open}`} text={`${themeOf(kind, open)} · ${PER_LEVEL} questions, ${PASS2} bonnes réponses pour passer.`} />
            <GBtn title={`▶ Jouer le niveau ${open}`} onPress={() => start(open)} />
            <TouchableOpacity onPress={() => setTimed(!timed)} style={s.timer} accessibilityRole="switch" accessibilityState={{ checked: timed }}><Text style={s.timerT}>{timed ? `⏱️ Chrono : ${TIME} s par question` : "🌿 Sans chrono, à mon rythme"}</Text><Text style={s.link}>Changer</Text></TouchableOpacity>
          </View>}
        renderItem={({ item }) => (
          <View style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}>
            {item.map((n: number) => { const lock = n > open, b = best[`q2-${kind}-${n}`] || 0, st = b >= 8 ? 3 : b === 7 ? 2 : b >= PASS2 ? 1 : 0; return (
              <TouchableOpacity key={n} disabled={lock} onPress={() => start(n)} style={[s.lv, lock && { backgroundColor: "#EFE4EA" }, n === open && { borderColor: "#FF5470" }]} accessibilityLabel={`Niveau ${n}${lock ? ", fermé" : ""}`}>
                <Text style={[s.lvN, lock && { color: "#A596A0" }]}>{lock ? "🔒" : n}</Text>
                <Text style={{ fontSize: 9, opacity: st ? 1 : 0.25 }}>{lock ? " " : "⭐".repeat(Math.max(1, st))}</Text>
              </TouchableOpacity>); })}
          </View>)} />
    );
  }
  const q = qs[i]; const ok = done && ans[i] === q.right; const score = ans.filter((a, k) => a === qs[k].right).length;
  const passed = !!end && end.right >= PASS2;
  return (
    <View style={s.c}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
        <View style={{ flexDirection: "row", gap: 5 }}>{qs.map((x, k) => <View key={k} style={[s.dot, k < ans.length && { backgroundColor: ans[k] === x.right ? "rgb(47,184,114)" : "rgb(255,84,112)" }, k === i && !done && { backgroundColor: "rgb(142,92,255)" }]} />)}</View>
        <View style={s.top}><Text style={s.mut}>Niveau {level} · {score} bonne{score > 1 ? "s" : ""}</Text>{combo >= 2 ? <Pop key={combo}><View style={s.combo}><Text style={s.comboT}>🔥 {combo} d'affilée</Text></View></Pop> : null}</View>
        {timed ? <View style={s.time}><Animated.View style={{ height: 6, borderRadius: 3, backgroundColor: "#8E5CFF", width: bar.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }} /></View> : null}
        <Shake n={bad}>
          <Pop key={i} style={s.card}><View style={s.tag}><Text style={s.tagT}>{q.theme}</Text></View><Text style={{ fontSize: 54 }}>{q.e}</Text><Text style={s.q}>{q.q}</Text></Pop>
        </Shake>
        {q.choices.map((c, k) => {
          const gone = half.includes(k), good = done && k === q.right, wrong = done && ans[i] === k && !good;
          return (
            <TouchableOpacity key={i + "-" + k} disabled={done || gone} onPress={() => pick(k)} activeOpacity={0.8} accessibilityRole="button"
              style={[s.ch, good && { backgroundColor: "#DDF5E8", borderColor: "#2FB872" }, wrong && { backgroundColor: "#FFE0E6", borderColor: "#FF5470" }, (gone || (done && !good && !wrong)) && { opacity: 0.35 }]}>
              <View style={s.let}><Text style={s.letT}>{good ? "✓" : wrong ? "✗" : LETTER[k]}</Text></View><Text style={s.chT}>{c}</Text>
            </TouchableOpacity>);
        })}
        {!done ? (joker && q.choices.length === 4 ? <TouchableOpacity onPress={useJoker} style={s.joker}><Text style={s.jokerT}>✂️ Joker : enlever deux mauvaises réponses</Text></TouchableOpacity> : null) : (
          <Pop><View style={[s.fb, { backgroundColor: ok ? "#DDF5E8" : "#FFF1CC" }]}>
            <Text style={s.fbT}>{ok ? CHEER[(level + i) % CHEER.length] + " 🎉" : ans[i] === -1 ? "Temps écoulé ⏱️" : "Pas tout à fait 💛"}</Text>
            <Text style={s.fbX}>{ok ? "" : `La bonne réponse : ${q.choices[q.right]}. `}{q.why}</Text></View>
            <GBtn title={i === PER_LEVEL - 1 ? "Voir mon résultat" : "Suivante →"} onPress={next} /></Pop>)}
        <TouchableOpacity onPress={() => { clear(); setLevel(null); }}><Text style={[s.mut, { textAlign: "center", marginTop: 18 }]}>‹ Quitter ce niveau</Text></TouchableOpacity>
      </ScrollView>
      <EndSheet visible={!!end} win={passed} stars={end ? (end.right === 8 ? 3 : end.right === 7 ? 2 : passed ? 1 : 0) : 0} earned={end?.earned}
        title={passed ? (end!.right === 8 ? "Parfait !" : "Niveau réussi !") : "Presque !"} text={end ? `${end.right} bonnes réponses sur ${PER_LEVEL}.${passed ? "" : ` Il en faut ${PASS2} : tu y es presque.`}` : ""}
        main={passed && level < MAX2 ? "Niveau suivant ▶" : "Rejouer"} onMain={() => start(passed ? Math.min(MAX2, level + 1) : level)} second="Tous les niveaux" onSecond={() => { setEnd(null); setLevel(null); }} />
    </View>
  );
}
const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: "#FFF6F0" },
  timer: { flexDirection: "row", justifyContent: "space-between", backgroundColor: "#fff", borderRadius: 18, padding: 14, marginTop: 12 }, timerT: { fontFamily: F.s, color: "#3B1D33", fontSize: 13 }, link: { fontFamily: F.b, color: "#FF5470", fontSize: 13 },
  lv: { flex: 1, backgroundColor: "#fff", borderRadius: 20, paddingVertical: 11, alignItems: "center", borderWidth: 2, borderColor: "transparent" }, lvN: { fontFamily: F.h, fontSize: 18, color: "#3B1D33" },
  dot: { flex: 1, height: 7, borderRadius: 4, backgroundColor: "#F1E0E8" },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 34, marginTop: 6 }, mut: { color: "#6E5C68", fontFamily: F.s, fontSize: 13 },
  combo: { backgroundColor: "#FFD84D", borderRadius: 999, paddingHorizontal: 11, paddingVertical: 4 }, comboT: { fontFamily: F.b, fontSize: 12, color: "#3B1D33" },
  time: { height: 6, borderRadius: 3, backgroundColor: "#F1E0E8", overflow: "hidden", marginBottom: 10 },
  card: { backgroundColor: "#fff", borderRadius: 28, padding: 20, alignItems: "center", marginBottom: 12, minHeight: 180, justifyContent: "center" }, tag: { backgroundColor: "#F3E4FF", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 6 }, tagT: { fontFamily: F.b, fontSize: 11.5, color: "#3B1D33" },
  q: { fontFamily: F.hb, fontSize: 18.5, lineHeight: 26, color: "#3B1D33", textAlign: "center", marginTop: 8 },
  ch: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#fff", borderRadius: 20, padding: 13, marginBottom: 9, borderWidth: 2, borderColor: "#F6E8EC" }, chT: { flex: 1, fontFamily: F.s, fontSize: 15.5, color: "#3B1D33", lineHeight: 21 },
  let: { width: 30, height: 30, borderRadius: 15, backgroundColor: "#F3E4FF", alignItems: "center", justifyContent: "center" }, letT: { fontFamily: F.b, color: "#3B1D33" },
  joker: { alignSelf: "center", padding: 10 }, jokerT: { color: "#8E5CFF", fontFamily: F.b, fontSize: 13 },
  fb: { borderRadius: 20, padding: 14, marginTop: 4 }, fbT: { fontFamily: F.h, fontSize: 16, color: "#3B1D33" }, fbX: { color: "#3B1D33", marginTop: 4, lineHeight: 20 },
});
