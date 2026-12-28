import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Dimensions, Easing, Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

// Pièces communes à tous les jeux : boutons, confettis, étoiles, fin de partie, mode d'emploi.
export const F = { h: "Poppins_800ExtraBold", hb: "Poppins_700Bold", b: "Inter_700Bold", s: "Inter_600SemiBold", r: "Inter_400Regular" };

export function useTimers() {
  const t = useRef<any[]>([]);
  useEffect(() => () => t.current.forEach(clearTimeout), []);
  return useMemo(() => ({ after: (ms: number, f: () => void) => { t.current.push(setTimeout(f, ms)); }, clear: () => { t.current.forEach(clearTimeout); t.current = []; } }), []);
}

/** Bouton qui s'enfonce un peu quand on le touche. */
export function GBtn({ title, onPress, kind = "main", disabled, style }: { title: string; onPress: () => void; kind?: "main" | "soft" | "green"; disabled?: boolean; style?: any }) {
  const v = useRef(new Animated.Value(0)).current;
  const to = (x: number) => Animated.spring(v, { toValue: x, useNativeDriver: true, speed: 40, bounciness: 8 }).start();
  const soft = kind === "soft";
  const grad: [string, string] = kind === "green" ? ["#1FA868", "#2FB872"] : ["#FF5470", "#FF8A5B"];
  return (
    <Animated.View style={[{ alignSelf: "stretch", marginTop: 12, opacity: disabled ? 0.5 : 1, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] }) }] }, style]}>
      <TouchableOpacity activeOpacity={0.95} disabled={disabled} onPressIn={() => to(1)} onPressOut={() => to(0)} onPress={onPress} accessibilityRole="button">
        {soft ? <View style={[k.btn, { backgroundColor: "#fff", borderWidth: 1.5, borderColor: "#F3C9CF" }]}><Text style={[k.btnT, { color: "#FF5470" }]}>{title}</Text></View>
          : <LinearGradient colors={grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={k.btn}><Text style={k.btnT}>{title}</Text></LinearGradient>}
      </TouchableOpacity>
    </Animated.View>
  );
}

/** Apparition avec petit rebond. */
export function Pop({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: any }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.sequence([Animated.delay(delay), Animated.spring(v, { toValue: 1, useNativeDriver: true, friction: 5, tension: 90 })]).start(); }, []);
  return <Animated.View style={[style, { opacity: v.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: "clamp" }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }]}>{children}</Animated.View>;
}

/** Secousse (mauvaise réponse) : change `n` pour la relancer. */
export function Shake({ n, children, style }: { n: number; children: React.ReactNode; style?: any }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (n) { v.setValue(0); Animated.timing(v, { toValue: 1, duration: 380, useNativeDriver: true }).start(); } }, [n]);
  return <Animated.View style={[style, { transform: [{ translateX: v.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: [0, -9, 9, -6, 6, 0] }) }] }]}>{children}</Animated.View>;
}

const CONF = ["rgb(255,84,112)", "rgb(255,216,77)", "rgb(47,184,114)", "rgb(142,92,255)", "rgb(76,141,255)", "rgb(255,138,91)"];
export function Confetti({ count = 34 }: { count?: number }) {
  const { width, height } = Dimensions.get("window");
  const v = useRef(new Animated.Value(0)).current;
  const bits = useMemo(() => Array.from({ length: count }, (_, i) => ({ x: Math.random() * width, dx: (Math.random() - 0.5) * 140, d: Math.random() * 0.35, w: 6 + Math.random() * 7, c: CONF[i % CONF.length], r: 360 + Math.random() * 720 })), []);
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 2600, easing: Easing.linear, useNativeDriver: true }).start(); }, []);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {bits.map((b, i) => (
        <Animated.View key={i} style={{ position: "absolute", left: b.x, top: -20, width: b.w, height: b.w * 1.6, borderRadius: 2, backgroundColor: b.c,
          opacity: v.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
          transform: [{ translateY: v.interpolate({ inputRange: [0, b.d, 1], outputRange: [0, 0, height + 40] }) }, { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, b.dx] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ["0deg", b.r + "deg"] }) }] }} />))}
    </View>
  );
}

export function Stars({ n, size = 44 }: { n: number; size?: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 6, alignItems: "flex-end" }} accessibilityLabel={`${n} étoiles sur 3`}>
      {[0, 1, 2].map((i) => <Pop key={i} delay={250 + i * 220}><Text style={{ fontSize: i === 1 ? size * 1.25 : size, opacity: i < n ? 1 : 0.18 }}>⭐</Text></Pop>)}
    </View>
  );
}

/** Fenêtre de fin de partie, la même dans tous les jeux. */
export function EndSheet({ visible, win, stars, title, text, earned, main, onMain, second, onSecond, children }: {
  visible: boolean; win: boolean; stars?: number; title: string; text?: string; earned?: number; main: string; onMain: () => void; second?: string; onSecond?: () => void; children?: React.ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onSecond || onMain}>
      <View style={k.back}>
        <Pop style={k.sheet}>
          <View style={{ alignItems: "center" }}>
            {stars !== undefined ? <Stars n={stars} /> : <Text style={{ fontSize: 56 }}>{win ? "🏆" : "💪"}</Text>}
            <Text style={k.endT}>{title}</Text>
            {text ? <Text style={k.endX}>{text}</Text> : null}
            {earned ? <View style={k.earn}><Text style={k.earnT}>+{earned} ⭐</Text></View> : null}
          </View>
          {children}
          <GBtn title={main} onPress={onMain} />
          {second && onSecond ? <GBtn title={second} kind="soft" onPress={onSecond} style={{ marginTop: 8 }} /> : null}
        </Pop>
        {win ? <Confetti /> : null}
      </View>
    </Modal>
  );
}

/** Mode d'emploi en trois images. */
export function HowTo({ items }: { items: [string, string, string][] }) {
  return <View>{items.map((x) => (
    <View key={x[1]} style={k.how}><Text style={{ fontSize: 26 }}>{x[0]}</Text><View style={{ flex: 1 }}><Text style={k.howT}>{x[1]}</Text><Text style={k.howX}>{x[2]}</Text></View></View>))}</View>;
}
export function Hero({ e, title, text, colors, children }: { e: string; title: string; text: string; colors: [string, string]; children?: React.ReactNode }) {
  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={k.hero}>
      <Text style={k.heroE}>{e}</Text>
      <Text style={k.heroT}>{title}</Text><Text style={k.heroX}>{text}</Text>{children}
    </LinearGradient>
  );
}
export function Choice<T extends string | number>({ value, items, onChange }: { value: T; items: [T, string][]; onChange: (v: T) => void }) {
  return <View style={k.seg}>{items.map(([v, l]) => <TouchableOpacity key={String(v)} style={[k.segB, value === v && { backgroundColor: "#FF5470" }]} onPress={() => onChange(v)} accessibilityRole="button" accessibilityState={{ selected: value === v }}><Text style={[k.segT, value === v && { color: "#fff" }]}>{l}</Text></TouchableOpacity>)}</View>;
}

const k = StyleSheet.create({
  btn: { borderRadius: 999, paddingVertical: 15, paddingHorizontal: 18, alignItems: "center" }, btnT: { color: "#fff", fontFamily: F.b, fontSize: 16, textAlign: "center" },
  back: { flex: 1, backgroundColor: "rgba(30,12,26,0.6)", justifyContent: "center", padding: 24 },
  sheet: { backgroundColor: "#FFF6F0", borderRadius: 32, padding: 22 },
  endT: { fontFamily: F.h, fontSize: 23, color: "#3B1D33", textAlign: "center", marginTop: 8 }, endX: { fontFamily: F.r, color: "#6E5C68", textAlign: "center", marginTop: 4, lineHeight: 20 },
  earn: { backgroundColor: "#FFD84D", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 6, marginTop: 12 }, earnT: { fontFamily: F.h, color: "#3B1D33", fontSize: 16 },
  how: { flexDirection: "row", gap: 12, backgroundColor: "#fff", borderRadius: 20, padding: 14, marginTop: 10, alignItems: "center" }, howT: { fontFamily: F.b, color: "#3B1D33" }, howX: { color: "#6E5C68", fontSize: 13, marginTop: 2, lineHeight: 18 },
  hero: { borderRadius: 28, padding: 20, overflow: "hidden" }, heroE: { position: "absolute", right: 6, bottom: -14, fontSize: 92, opacity: 0.32 }, heroT: { fontFamily: F.h, color: "#fff", fontSize: 24, maxWidth: "80%" }, heroX: { fontFamily: F.s, color: "#fff", marginTop: 4, lineHeight: 20, maxWidth: "78%" },
  seg: { flexDirection: "row", backgroundColor: "#fff", borderRadius: 999, padding: 5, marginTop: 8 }, segB: { flex: 1, borderRadius: 999, paddingVertical: 11, alignItems: "center" }, segT: { fontFamily: F.b, fontSize: 13, color: "#3B1D33" },
});
