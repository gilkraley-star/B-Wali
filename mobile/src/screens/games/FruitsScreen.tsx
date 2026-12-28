import React, { useEffect, useRef, useState } from "react";
import { Animated, Dimensions, Easing, PanResponder, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Board, FRUITS, Goal, N, Piece, burst, clear, fall, goalOf, hint, newBoard, swap, valid } from "../../games/match3";
import { play as snd } from "../../games/sounds";
import { loadLocal, setBest, submitPlay } from "../../games/gamesStore";
import { EndSheet, F, GBtn, Hero, HowTo, Pop } from "../../games/kit";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Un fruit : il glisse tout seul vers sa case ; un nouveau fruit tombe du haut. */
const Fruit = React.memo(function Fruit({ p, i, u, sel, wig }: { p: Piece; i: number; u: number; sel: boolean; wig: boolean }) {
  const x = (i % N) * u, y = Math.floor(i / N) * u;
  const v = useRef(new Animated.ValueXY({ x, y: p.sp ? y : y - u * 3 })).current, z = useRef(new Animated.Value(p.sp ? 0.3 : 1)).current;
  useEffect(() => { Animated.timing(v, { toValue: { x, y }, duration: 210, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(); }, [x, y]);
  useEffect(() => { if (wig) { Animated.sequence([0.8, 1.15, 0.9, 1].map((t) => Animated.timing(z, { toValue: t, duration: 130, useNativeDriver: true }))).start(); } else Animated.spring(z, { toValue: sel ? 1.18 : 1, useNativeDriver: true, speed: 30 }).start(); }, [sel, wig]);
  return (
    <Animated.View style={{ position: "absolute", width: u, height: u, alignItems: "center", justifyContent: "center", transform: [{ translateX: v.x }, { translateY: v.y }, { scale: z }] }}>
      <View style={{ width: u - 4, height: u - 4, borderRadius: u * 0.3, alignItems: "center", justifyContent: "center", backgroundColor: p.sp ? "rgb(255,232,150)" : sel ? "rgb(255,214,222)" : "rgba(255,255,255,0.55)", borderWidth: p.sp ? 2.5 : 0, borderColor: "rgb(255,150,30)" }}>
        <Text style={{ fontSize: u * 0.56 }}>{p.sp === "all" ? "🧺" : FRUITS[p.k]}</Text>
        {p.sp === "row" || p.sp === "col" ? <Text style={{ position: "absolute", bottom: -3, right: 0, fontSize: u * 0.3 }}>{p.sp === "row" ? "↔️" : "↕️"}</Text> : null}
      </View>
    </Animated.View>);
});

export default function FruitsScreen({ navigation }: any) {
  const [open, setOpen] = useState(1); const [lv, setLv] = useState<number | null>(null); const [goal, setGoal] = useState<Goal>(goalOf(1));
  const [b, setB] = useState<Board>([]); const [need, setNeed] = useState<number[]>([]); const [moves, setMoves] = useState(0); const [sel, setSel] = useState(-1); const [tip, setTip] = useState<[number, number] | null>(null);
  const [end, setEnd] = useState<null | { win: boolean; st: 1 | 2 | 3; earned: number }>(null); const [cheer, setCheer] = useState({ n: 0, t: "" }); const [round, setRound] = useState(0);
  const busy = useRef(false), alive = useRef(true); const S = useRef<any>({}); S.current = { b, need, moves, goal, lv, end, sel };
  const u = Math.min(Dimensions.get("window").width - 40, 420) / N;
  const refresh = () => loadLocal().then((g) => setOpen((g.best?.["fruits"] || 0) + 1));
  useEffect(() => { navigation.setOptions({ title: "Panier de fruits 🥭" }); refresh(); return () => { alive.current = false; }; }, []);
  useEffect(() => { if (lv === null || end) return; setTip(null); const t = setTimeout(() => setTip(hint(S.current.b)), 7000); return () => clearTimeout(t); }, [b, lv, end]);
  function start(n: number) { const g = goalOf(n); setLv(n); setGoal(g); setB(newBoard(g.kinds)); setNeed(g.need.map((x) => x.n)); setMoves(g.moves); setSel(-1); setEnd(null); busy.current = false; setRound((x) => x + 1); }

  async function tryMove(i: number, j: number) {
    const st = S.current; if (busy.current || st.end || j < 0 || j >= N * N) return; busy.current = true; setSel(-1); setTip(null);
    let bd: Board = st.b;
    if (!valid(bd, i, j)) { setB(swap(bd, i, j)); snd("bad"); await wait(210); if (alive.current) setB(bd); busy.current = false; return; }
    let extra = burst(bd, i, j), at = [i, j], nd: number[] = st.need.slice(), chain = 0; const mv = st.moves - 1; setMoves(mv);
    bd = swap(bd, i, j); setB(bd); snd("tap"); await wait(210);
    for (;;) {
      const c = clear(bd, at, extra); if (!c || !alive.current) break; chain++;
      nd = nd.map((x, q) => Math.max(0, x - (c.count[st.goal.need[q].k] || 0))); setNeed(nd);
      snd(chain > 1 || extra.length || c.gone.length > 4 ? "capture" : "found"); if (chain >= 2 || c.gone.length >= 6) setCheer((x) => ({ n: x.n + 1, t: c.gone.length >= 10 ? "Incroyable ! 🤩" : chain >= 3 ? `Combo ×${chain} 🔥` : "Super ! ✨" }));
      setB(c.board); await wait(150); bd = fall(c.board, st.goal.kinds); setB(bd); await wait(260); at = []; extra = [];
    }
    if (!alive.current) return;
    if (nd.every((x) => x === 0)) { const st3 = (mv >= st.goal.moves * 0.35 ? 3 : mv >= st.goal.moves * 0.15 ? 2 : 1) as 1 | 2 | 3; snd("win"); await setBest("fruits", st.lv); const earned = await submitPlay("fruits", st3); refresh(); setEnd({ win: true, st: st3, earned }); }
    else if (mv <= 0) { snd("lose"); setEnd({ win: false, st: 1, earned: 0 }); }
    else if (!hint(bd)) { setCheer((x) => ({ n: x.n + 1, t: "On mélange ! 🔀" })); await wait(500); setB(newBoard(st.goal.kinds)); }
    busy.current = false;
  }
  const mv = useRef(tryMove); mv.current = tryMove; const from = useRef(-1);
  const cell = (x: number, y: number) => { const c = Math.floor(x / u), r = Math.floor(y / u); return r >= 0 && c >= 0 && r < N && c < N ? r * N + c : -1; };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => { const i = cell(e.nativeEvent.locationX, e.nativeEvent.locationY); const o = S.current.sel; from.current = i; if (o >= 0 && i >= 0 && Math.abs(Math.floor(o / N) - Math.floor(i / N)) + Math.abs((o % N) - (i % N)) === 1) { from.current = -1; mv.current(o, i); } else setSel(i); },
    onPanResponderMove: (_, g) => { const i = from.current; if (i < 0 || Math.max(Math.abs(g.dx), Math.abs(g.dy)) < u * 0.4) return; from.current = -1; const h = Math.abs(g.dx) > Math.abs(g.dy), c = i % N; if (h && ((g.dx > 0 && c === N - 1) || (g.dx < 0 && c === 0))) return; mv.current(i, h ? i + Math.sign(g.dx) : i + N * Math.sign(g.dy)); },
  })).current;

  if (lv === null) return (
    <ScrollView style={s.c} contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
      <Hero e="🧺" colors={["#FF8A5B", "#FFB52E"]} title={`Niveau ${open}`} text="Aligne 3 fruits pareils et remplis ton panier avant la fin des coups." />
      <GBtn title={`▶ Jouer le niveau ${open}`} onPress={() => start(open)} />{open > 1 ? <GBtn kind="soft" style={{ marginTop: 8 }} title={`Refaire le niveau ${open - 1}`} onPress={() => start(open - 1)} /> : null}
      <HowTo items={[["👉", "Glisse un fruit", "Échange-le avec son voisin pour en aligner 3 ou plus."], ["↔️", "4 alignés", "Un fruit spécial qui vide toute une ligne ou une colonne."], ["🧺", "5 alignés", "Le panier magique : il ramasse tous les fruits d'une sorte."]]} />
    </ScrollView>);
  return (
    <LinearGradient colors={["#FFF1CC", "#FFD9CC"]} style={{ flex: 1 }}>
      <ScrollView scrollEnabled={false} contentContainerStyle={{ padding: 20, alignItems: "center" }}>
        <View style={s.bar}><View><Text style={s.lab}>Niveau {lv}</Text><Text style={[s.mv, moves <= 5 && { color: "#E0344F" }]}>{moves}</Text><Text style={s.lab}>coups</Text></View>
          <View style={{ flex: 1, flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>{goal.need.map((x, q) => <View key={q} style={[s.goal, need[q] === 0 && { backgroundColor: "#DDF5E8" }]}><Text style={{ fontSize: 26 }}>{FRUITS[x.k]}</Text><Text style={s.goalT}>{need[q] ? need[q] : "✓"}</Text></View>)}</View></View>
        <View style={{ width: u * N, height: u * N, backgroundColor: "rgba(255,255,255,0.45)", borderRadius: 20, overflow: "hidden" }}>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>{b.map((p, i) => (p ? { p, i } : null)).filter((x): x is { p: Piece; i: number } => !!x).sort((a, c) => a.p.id - c.p.id).map(({ p, i }) => <Fruit key={round + "-" + p.id} p={p} i={i} u={u} sel={sel === i} wig={!!tip?.includes(i)} />)}</View>
          <View style={StyleSheet.absoluteFill} {...pan.panHandlers} accessibilityLabel="Plateau de fruits" />
        </View>
        <View style={{ height: 44, marginTop: 10 }}>{cheer.n ? <Pop key={cheer.n}><Text style={s.cheer}>{cheer.t}</Text></Pop> : null}</View>
        <TouchableOpacity onPress={() => setLv(null)}><Text style={s.quit}>‹ Quitter ce niveau</Text></TouchableOpacity>
      </ScrollView>
      <EndSheet visible={!!end} win={!!end?.win} stars={end?.win ? end.st : 0} earned={end?.earned} title={end?.win ? "Panier rempli !" : "Plus de coups !"} text={end?.win ? `Il te restait ${moves} coup${moves > 1 ? "s" : ""}.` : "Tu y étais presque. On recommence ?"} main={end?.win ? "Niveau suivant ▶" : "Réessayer"} onMain={() => start(end?.win ? lv + 1 : lv)} second="Retour" onSecond={() => { setEnd(null); setLv(null); }} />
    </LinearGradient>);
}
const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: "#FFF6F0" }, bar: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderRadius: 24, padding: 12, alignSelf: "stretch", marginBottom: 14 }, lab: { fontFamily: F.s, color: "#6E5C68", fontSize: 11.5, textAlign: "center" }, mv: { fontFamily: F.h, fontSize: 30, lineHeight: 38, color: "#3B1D33", textAlign: "center" },
  goal: { backgroundColor: "#FFF6F0", borderRadius: 18, paddingHorizontal: 12, paddingVertical: 6, alignItems: "center" }, goalT: { fontFamily: F.h, color: "#3B1D33", fontSize: 16 }, cheer: { fontFamily: F.h, fontSize: 24, color: "#FF5470" }, quit: { color: "#6E5C68", fontFamily: F.s },
});
