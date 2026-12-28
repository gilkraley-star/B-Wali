import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Dimensions, Easing, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, Path, Polygon, RadialGradient, Rect, Stop } from "react-native-svg";
import { Color, SAFE, TRACK, coord } from "./ludo";
import { HOME, Ludo, canMove } from "./ludoCore";
import { play as snd } from "./sounds";
import { F, Pop } from "./kit";

export const PAL: Record<Color, { m: string; d: string; l: string }> = {
  R: { m: "rgb(240,56,75)", d: "rgb(168,24,44)", l: "rgb(255,205,210)" }, G: { m: "rgb(33,179,94)", d: "rgb(14,112,56)", l: "rgb(200,240,214)" },
  Y: { m: "rgb(255,190,20)", d: "rgb(184,122,0)", l: "rgb(255,236,180)" }, B: { m: "rgb(47,123,246)", d: "rgb(18,70,168)", l: "rgb(204,224,255)" },
};
const TURNS: Record<Color, number> = { Y: 0, G: 1, R: 2, B: 3 }; // quarts de tour pour mettre sa couleur en bas à droite
const CORNER: Record<Color, [number, number]> = { R: [0, 0], G: [0, 9], Y: [9, 9], B: [9, 0] };
const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Dé à points : il tourne et rebondit, puis montre la vraie valeur. */
export function Die({ value, rolling, size = 74, ring }: { value: number; rolling: boolean; size?: number; ring?: string }) {
  const v = useRef(new Animated.Value(0)).current; const [face, setFace] = useState(value || 6);
  useEffect(() => {
    if (!rolling) { setFace(value || 6); return; }
    v.setValue(0);
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: 420, easing: Easing.linear, useNativeDriver: true })); a.start();
    const iv = setInterval(() => setFace((f) => 1 + ((f + 1 + Math.floor(Math.random() * 4)) % 6)), 80);
    return () => { a.stop(); clearInterval(iv); v.setValue(0); };
  }, [rolling, value]);
  return (
    <Animated.View style={{ width: size, height: size, borderRadius: size * 0.24, backgroundColor: "rgb(255,255,255)", padding: size * 0.13, flexDirection: "row", flexWrap: "wrap", borderWidth: 4, borderColor: ring || "rgb(243,222,225)", elevation: 7, shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 7, shadowOffset: { width: 0, height: 4 },
      transform: [{ translateY: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -20, 0] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) }] }}>
      {Array.from({ length: 9 }, (_, i) => <View key={i} style={{ width: "33.33%", height: "33.33%", alignItems: "center", justifyContent: "center" }}>{PIPS[face].includes(i) ? <View style={{ width: size * 0.15, height: size * 0.15, borderRadius: size, backgroundColor: face === 1 ? "rgb(240,56,75)" : "rgb(59,29,51)" }} /> : null}</View>)}
    </Animated.View>
  );
}

const Board = React.memo(function Board({ size, turns }: { size: number; turns: number }) {
  const U = 20; const safe = new Set(SAFE.map((k) => TRACK[k].join()));
  const lane: Record<string, Color> = {}; (["R", "G", "Y", "B"] as Color[]).forEach((c) => { for (let p = 51; p <= 55; p++) lane[coord(c, p, 0).join()] = c; lane[coord(c, 0, 0).join()] = c; });
  const star = (x: number, y: number, r: number) => Array.from({ length: 10 }, (_, i) => { const a = (Math.PI / 5) * i - Math.PI / 2, q = i % 2 ? r * 0.45 : r; return `${x + q * Math.cos(a)},${y + q * Math.sin(a)}`; }).join(" ");
  return (
    <Svg width={size} height={size} viewBox="0 0 300 300">
      <G transform={`rotate(${turns * 90} 150 150)`}>
        <Rect x={0} y={0} width={300} height={300} rx={16} fill="rgb(255,250,245)" />
        {(["R", "G", "Y", "B"] as Color[]).map((c) => { const [r, k] = CORNER[c], x = k * U, y = r * U; return (
          <G key={c}>
            <Rect x={x + 2} y={y + 2} width={116} height={116} rx={18} fill={PAL[c].m} />
            <Rect x={x + 18} y={y + 18} width={84} height={84} rx={20} fill="rgb(255,255,255)" />
            {[0, 1, 2, 3].map((i) => { const [br, bc] = coord(c, -1, i); return <Circle key={i} cx={x + 60 + (bc - k - 2.5) * 38} cy={y + 60 + (br - r - 2.5) * 38} r={14} fill={PAL[c].l} stroke={PAL[c].m} strokeWidth={2} />; })}
          </G>); })}
        {TRACK.map(([r, c]) => [r, c]).concat((["R", "G", "Y", "B"] as Color[]).flatMap((c) => [51, 52, 53, 54, 55].map((p) => coord(c, p, 0)))).map(([r, c], i) => { const k = r + "," + c, col = lane[k]; return (
          <G key={i}><Rect x={c * U + 1} y={r * U + 1} width={18} height={18} rx={4.5} fill={col ? PAL[col].m : "rgb(255,255,255)"} stroke={col ? PAL[col].d : "rgb(228,208,218)"} strokeWidth={0.8} />
            {safe.has(k) ? <Polygon points={star(c * U + 10, r * U + 10, 6.4)} fill={col ? "rgb(255,255,255)" : "rgb(196,172,186)"} /> : null}</G>); })}
        <Polygon points="120,120 150,150 120,180" fill={PAL.R.m} /><Polygon points="120,120 180,120 150,150" fill={PAL.G.m} /><Polygon points="180,120 180,180 150,150" fill={PAL.Y.m} /><Polygon points="120,180 180,180 150,150" fill={PAL.B.m} />
        <Circle cx={150} cy={150} r={9} fill="rgb(255,255,255)" /><Polygon points={star(150, 150, 7)} fill="rgb(255,190,20)" />
      </G>
    </Svg>
  );
});
function Pin({ c, size }: { c: Color; size: number }) {
  return (
    <Svg width={size} height={size * 1.3} viewBox="0 0 40 52">
      <Defs><RadialGradient id={"p" + c} cx="35%" cy="28%" r="75%"><Stop offset="0" stopColor={PAL[c].l} /><Stop offset="0.45" stopColor={PAL[c].m} /><Stop offset="1" stopColor={PAL[c].d} /></RadialGradient></Defs>
      <Ellipse cx={20} cy={47} rx={11} ry={4} fill="rgb(0,0,0)" opacity={0.25} />
      <Path d="M20 47 C13 35 5 28 5 17.5 A15 15 0 0 1 35 17.5 C35 28 27 35 20 47 Z" fill={`url(#p${c})`} stroke="rgb(255,255,255)" strokeWidth={1.8} />
      <Circle cx={20} cy={17.5} r={7} fill="rgb(255,255,255)" />
    </Svg>
  );
}

export interface Panel { name: string; sub?: string; bubble?: string }
/**
 * Le plateau. Il rejoue les événements un par un, puis appelle onIdle : ni le robot ni la joueuse
 * n'agissent pendant une animation, en local comme en ligne.
 */
export default function LudoTable({ game, mine, viewer, panels, onRoll, onMove, onIdle, rolling, clock }: {
  game: Ludo; mine: number[]; viewer: number; panels: Panel[]; onRoll: () => void; onMove: (i: number) => void; onIdle?: () => void; rolling?: boolean; clock?: number;
}) {
  const size = Math.min(Dimensions.get("window").width - 24, 440), u = size / 15;
  const turns = TURNS[game.seats[viewer]?.c || "Y"];
  const at = (s: number, i: number, p: number): [number, number] => {
    let [r, c] = coord(game.seats[s].c, p, i);
    if (p < 0) { const [a, b] = CORNER[game.seats[s].c]; r = a + 2.5 + (r - a - 2.5) * 1.9; c = b + 2.5 + (c - b - 2.5) * 1.9; }
    for (let k = 0; k < turns; k++) [r, c] = [c, 14 - r];
    return [c * u, r * u];
  };
  const vis = useRef(game.pos.map((x) => x.slice())); const seen = useRef(game.n);
  const xy = useMemo(() => game.pos.map((ps, s) => ps.map((p, i) => { const [x, y] = at(s, i, p); return { p: new Animated.ValueXY({ x, y }), k: new Animated.Value(1), hop: new Animated.Value(0) }; })), []);
  const [busy, setBusy] = useState(false); const [die, setDie] = useState(game.dice); const [spin, setSpin] = useState(false); const [turn, setTurn] = useState(game.turn); const [note, setNote] = useState("");
  const alive = useRef(true); const run = useRef(false); const latest = useRef(game); latest.current = game;
  const glow = useRef(new Animated.Value(0)).current;
  useEffect(() => { const a = Animated.loop(Animated.sequence([Animated.timing(glow, { toValue: 1, duration: 480, useNativeDriver: true }), Animated.timing(glow, { toValue: 0, duration: 480, useNativeDriver: true })])); a.start(); return () => { a.stop(); alive.current = false; }; }, []);

  const go = (s: number, i: number, x: number, y: number, ms: number, k = 1) => new Promise<void>((r) => Animated.parallel([
    Animated.timing(xy[s][i].p, { toValue: { x, y }, duration: ms, easing: Easing.inOut(Easing.quad), useNativeDriver: true }), Animated.timing(xy[s][i].k, { toValue: k, duration: ms, useNativeDriver: true })]).start(() => r()));
  /** Plusieurs pions sur une case : on les décale pour tous les voir. */
  const settle = () => {
    const box: Record<string, [number, number][]> = {};
    vis.current.forEach((ps, s) => ps.forEach((p, i) => { const k = at(s, i, p).map((v) => v.toFixed(1)).join(); (box[k] ||= []).push([s, i]); }));
    return Promise.all(Object.values(box).flatMap((l) => l.map(([s, i], n) => { const [x, y] = at(s, i, vis.current[s][i]); const m = l.length; const off = m > 1 ? u * 0.42 : 0, a = (2 * Math.PI * n) / m; return go(s, i, x + (m > 1 ? Math.cos(a) * off : 0), y + (m > 1 ? Math.sin(a) * off * 0.7 : 0), 110, m > 1 ? 0.74 : 1); })));
  };
  async function playEvents() {
    if (run.current) return; run.current = true; setBusy(true);
    try {
      while (alive.current) {
        const g = latest.current; const e = g.ev.find((x) => x.n > seen.current);
        if (!e) break;
        if (e.n > seen.current + 1) { vis.current = g.pos.map((x) => x.slice()); seen.current = g.n; setDie(g.dice); await settle(); break; } // trop de retard (réseau) : on se recale
        seen.current = e.n;
        if (e.t === "roll") { setNote(""); setTurn(e.s); setSpin(true); snd("dice"); await wait(650); setDie(e.d); setSpin(false); await wait(200); }
        else if (e.t === "turn") { if (e.why === "six3") setNote("Trois 6 de suite : tour passé !"); else if (e.why === "none") { await wait(450); } setTurn(e.s); }
        else {
          const a = xy[e.s][e.i];
          const path = e.from === -1 ? [0] : Array.from({ length: e.to - e.from }, (_, k) => e.from + 1 + k);
          for (const p of path) { const [x, y] = at(e.s, e.i, p); a.hop.setValue(0); Animated.sequence([Animated.timing(a.hop, { toValue: 1, duration: 70, useNativeDriver: true }), Animated.timing(a.hop, { toValue: 0, duration: 70, useNativeDriver: true })]).start(); snd("move"); await go(e.s, e.i, x, y, 140, 1.1); if (!alive.current) return; }
          vis.current[e.s][e.i] = e.to;
          if (e.eaten.length) { snd("capture"); setNote(`${g.seats[e.s].name} mange un pion ! 💥`); await Promise.all(e.eaten.map(([s, i]) => { vis.current[s][i] = -1; const [x, y] = at(s, i, -1); return go(s, i, x, y, 420); })); }
          if (e.home) { snd("found"); setNote(`Un pion de ${g.seats[e.s].name} est arrivé ! 🏠`); }
          await settle();
        }
      }
    } finally { run.current = false; }
    if (!alive.current) return;
    const g = latest.current; if (g.ev.some((x) => x.n > seen.current)) { playEvents(); return; }
    setTurn(g.turn); setBusy(false); idle.current?.();
  }
  const idle = useRef(onIdle); idle.current = onIdle;
  useEffect(() => { settle(); if (game.n === seen.current) setTimeout(() => idle.current?.(), 300); }, []);
  useEffect(() => { if (game.n > seen.current) playEvents(); }, [game.n]);

  const my = mine.includes(game.turn) && !busy; const canRoll = my && game.phase === "roll" && !rolling;
  const mv = my ? canMove(game) : [];
  useEffect(() => { if (mv.length === 1 && !busy) { const t = setTimeout(() => onMove(mv[0]), 380); return () => clearTimeout(t); } }, [game.n, busy, my]); // un seul choix : il avance tout seul
  const c = game.seats[turn].c;
  const place = (s: number) => (["tl", "tr", "br", "bl"][([0, 1, 2, 3].find((k) => (["R", "G", "Y", "B"] as Color[])[k] === game.seats[s].c)! + turns) % 4]);
  const panel = (pos: string) => { const i = game.seats.findIndex((_, k) => place(k) === pos); if (i < 0) return <View key={pos} style={{ flex: 1 }} />; const p = panels[i], on = turn === i && game.phase !== "over", col = PAL[game.seats[i].c]; const nHome = game.pos[i].filter((x) => x === HOME).length; return (
    <View key={pos} style={[s.panel, { borderColor: on ? col.m : "transparent" }]}>
      <View style={[s.ava, { backgroundColor: col.m }]}><Text style={s.avaT}>{game.seats[i].kind === "bot" ? "🤖" : p.name.slice(0, 1).toUpperCase()}</Text></View>
      <View style={{ flex: 1 }}><Text style={s.name} numberOfLines={1}>{p.name}</Text><Text style={s.sub} numberOfLines={1}>{p.sub || `🏠 ${nHome}/${game.pos[i].length}`}</Text></View>
      {p.bubble ? <Pop key={p.bubble} style={s.bub}><Text style={s.bubT}>{p.bubble}</Text></Pop> : null}
    </View>); };
  const status = game.phase === "over" ? "Partie terminée" : note && busy ? note : canRoll ? (game.sixes || game.tries ? "Encore à toi : lance !" : "À toi ! Touche le dé 👇") : mv.length > 1 ? "Choisis un pion qui brille ✨" : my ? "…" : mine.includes(turn) ? "À toi…" : `Au tour de ${game.seats[turn].name}`;
  return (
    <View style={{ alignItems: "center" }}>
      <View style={s.pr}>{panel("tl")}{panel("tr")}</View>
      <View style={{ width: size, height: size, borderRadius: 18, elevation: 8, shadowColor: "#3B1D33", shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, backgroundColor: "rgb(255,250,245)" }}>
        <Board size={size} turns={turns} />
        {game.seats.map((seat, si) => game.pos[si].map((_, i) => { const a = xy[si][i], can = si === game.turn && mv.includes(i); const w = u * 1.12; return (
          <Animated.View key={si + "-" + i} pointerEvents={can ? "auto" : "none"} style={{ position: "absolute", left: (u - w) / 2, top: u * 0.78 - w * 1.18, zIndex: can ? 50 : si === turn ? 20 : 10, elevation: can ? 12 : 9, transform: [{ translateX: a.p.x }, { translateY: Animated.add(a.p.y, a.hop.interpolate({ inputRange: [0, 1], outputRange: [0, -u * 0.5] })) }, { scale: can ? glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.28] }) : a.k }] }}>
            <TouchableOpacity disabled={!can} onPress={() => onMove(i)} hitSlop={u * 0.3} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={`Pion ${i + 1}`}><Pin c={seat.c} size={w} /></TouchableOpacity>
          </Animated.View>); }))}
      </View>
      <View style={s.pr}>{panel("bl")}{panel("br")}</View>
      {clock !== undefined && my ? <View style={s.clock}><View style={{ height: 6, borderRadius: 3, width: `${Math.round(clock * 100)}%`, backgroundColor: clock < 0.3 ? "rgb(240,56,75)" : PAL[c].m }} /></View> : null}
      <Text style={s.st}>{status}</Text>
      <Animated.View style={{ transform: [{ scale: canRoll ? glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) : 1 }] }}>
        <TouchableOpacity disabled={!canRoll} onPress={onRoll} activeOpacity={0.85} style={{ opacity: canRoll || spin || rolling || busy || game.phase === "pick" ? 1 : 0.55 }} accessibilityRole="button" accessibilityLabel="Lancer le dé"><Die value={die} rolling={spin || !!rolling} ring={PAL[c].m} /></TouchableOpacity>
      </Animated.View>
    </View>
  );
}
const s = StyleSheet.create({
  pr: { flexDirection: "row", gap: 8, alignSelf: "stretch", marginVertical: 8 },
  panel: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#fff", borderRadius: 18, padding: 7, borderWidth: 2.5, minHeight: 50 },
  ava: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" }, avaT: { color: "#fff", fontFamily: F.b, fontSize: 15 },
  name: { fontFamily: F.b, color: "#3B1D33", fontSize: 12.5 }, sub: { color: "#6E5C68", fontSize: 11, fontFamily: F.s },
  bub: { position: "absolute", right: 4, top: -16, backgroundColor: "rgb(255,216,77)", borderRadius: 14, paddingHorizontal: 9, paddingVertical: 4, zIndex: 9 }, bubT: { fontFamily: F.b, color: "rgb(59,29,51)", fontSize: 13 },
  clock: { height: 6, borderRadius: 3, backgroundColor: "#F1E0E8", alignSelf: "stretch", overflow: "hidden" },
  st: { fontFamily: F.hb, color: "#3B1D33", fontSize: 15, marginVertical: 8, textAlign: "center" },
});
