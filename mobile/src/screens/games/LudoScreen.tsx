import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, AppState, ScrollView, Share, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ApiError, apiRequest } from "../../api/client";
import { useRealtime } from "../../realtime/realtime";
import { Ludo, botPick, doMove, doRoll, newLudo } from "../../games/ludoCore";
import LudoTable from "../../games/LudoTable";
import { played, submitBotGame } from "../../games/gamesStore";
import { play as snd } from "../../games/sounds";
import { Choice, EndSheet, F, GBtn, Hero, useTimers } from "../../games/kit";

const SAVE = "wali.ludo.local";
const SAYS = ["😀", "👏", "😢", "😡", "🔥", "😂", "Bien joué !", "Bonne chance !", "Oh non !", "Dépêche-toi !", "Merci !", "On rejoue ?"]; // même liste que le serveur
interface Room { code: string; pub: boolean; size: number; fast: boolean; v: number; me: number; host: boolean; players: { name: string; away: boolean }[]; g: Ludo | null; left: number; startIn: number; say: { s: number; m: number; at: number } | null; stars: number | null }
interface Local { g: Ludo; mode: "bot" | "amies"; level: number; paid?: boolean }

export default function LudoScreen({ navigation }: any) {
  const [size, setSize] = useState(2); const [fast, setFast] = useState(1); const [level, setLevel] = useState(2);
  const [local, setLocal] = useState<Local | null>(null); const [saved, setSaved] = useState<Local | null>(null);
  const [room, setRoom] = useState<Room | null>(null); const [resume, setResume] = useState<Room | null>(null);
  const [code, setCode] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => {
    navigation.setOptions({ title: "Ludo 🎲" });
    AsyncStorage.getItem(SAVE).then((v) => { if (v) { const l = JSON.parse(v); if (l?.g?.phase !== "over") setSaved(l); } }).catch(() => {});
    apiRequest<{ room: Room | null }>("/ludo/mine", { silent: true }).then((r) => setResume(r.room)).catch(() => {});
  }, []);
  const online = async (path: string, body: any) => {
    if (busy) return; setBusy(true);
    try { setRoom(await apiRequest<Room>("/ludo/" + path, { method: "POST", body, silent: true })); }
    catch (e) { const st = e instanceof ApiError ? e.status : 0; Alert.alert(st === 0 ? "Pas de connexion" : "Impossible", st === 0 ? "Le jeu en ligne a besoin d'internet. Tu peux jouer contre le robot en attendant." : st === 404 && path !== "join" ? "Le jeu en ligne arrive bientôt : le serveur n'est pas encore à jour." : (e as ApiError).message); }
    setBusy(false);
  };
  const begin = (mode: "bot" | "amies") => { const names = Array.from({ length: size }, (_, i) => mode === "bot" ? (i ? { name: size > 2 ? "Robot " + i : "Le robot", kind: "bot" as const } : { name: "Toi", kind: "human" as const }) : { name: "Joueuse " + (i + 1), kind: "human" as const }); setLocal({ g: newLudo(names, !!fast), mode, level }); };

  if (room) return <Online first={room} onQuit={() => { setRoom(null); setResume(null); }} again={(r) => online(r.pub ? "quick" : "create", { size: r.size, fast: r.fast })} />;
  if (local) return <LocalGame first={local} onQuit={() => { setLocal(null); AsyncStorage.getItem(SAVE).then((v) => setSaved(v ? JSON.parse(v) : null)); }} again={() => begin(local.mode)} />;
  return (
    <ScrollView style={s.c} contentContainerStyle={{ padding: 18, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Hero e="🎲" colors={["#8E5CFF", "#FF5470"]} title="Ludo" text="Contre le robot, avec tes amies à côté de toi, ou en ligne." />
      {resume ? <GBtn kind="green" title="↩ Reprendre ma partie en ligne" onPress={() => { setRoom(resume); apiRequest(`/ludo/${resume.code}/back`, { method: "POST", silent: true }).catch(() => {}); }} /> : null}
      {saved ? <GBtn kind="soft" title="↩ Reprendre ma partie sur ce téléphone" onPress={() => { setLocal(saved); setSaved(null); }} /> : null}
      <Text style={s.h}>Combien de joueuses ?</Text><Choice value={size} onChange={setSize} items={[[2, "2"], [3, "3"], [4, "4"]]} />
      <Text style={s.h}>Durée</Text><Choice value={fast} onChange={setFast} items={[[1, "⚡ Rapide"], [0, "🐢 Classique"]]} />
      <Text style={s.mut}>{fast ? "2 pions chacune, dont un déjà sorti." : "4 pions chacune : la vraie longue partie."}</Text>

      <View style={s.card}>
        <Text style={s.t}>🌍 En ligne</Text>
        <GBtn title={busy ? "Un instant…" : "Trouver des joueuses"} disabled={busy} onPress={() => online("quick", { size, fast: !!fast })} />
        <GBtn kind="soft" style={{ marginTop: 8 }} title="Créer une partie avec mes amies" disabled={busy} onPress={() => online("create", { size, fast: !!fast })} />
        <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
          <TextInput value={code} onChangeText={(v) => setCode(v.replace(/[^a-z]/gi, "").toUpperCase().slice(0, 4))} placeholder="CODE" placeholderTextColor="#BBA6B2" autoCapitalize="characters" autoCorrect={false} style={s.code} accessibilityLabel="Code de la partie" />
          <GBtn style={{ flex: 1, marginTop: 0 }} title="Rejoindre" disabled={busy || code.length !== 4} onPress={() => online("join", { code })} />
        </View>
      </View>
      <View style={s.card}>
        <Text style={s.t}>📴 Sans internet</Text>
        <Text style={s.mut}>Force du robot</Text><Choice value={level} onChange={setLevel} items={[[1, "Facile"], [2, "Moyen"], [3, "Fort"]]} />
        <GBtn title="🤖 Contre le robot" onPress={() => begin("bot")} />
        <GBtn kind="soft" style={{ marginTop: 8 }} title="👭 À plusieurs sur ce téléphone" onPress={() => begin("amies")} />
      </View>
      <Text style={s.mut}>Règles : il faut un 6 pour sortir un pion (3 essais). Un 6, un pion mangé ou un pion arrivé fait rejouer. Sur une étoile ★, ton pion est à l'abri.</Text>
    </ScrollView>
  );
}

function LocalGame({ first, onQuit, again }: { first: Local; onQuit: () => void; again: () => void }) {
  const [L, setL] = useState(first); const [earned, setEarned] = useState(0); const [over, setOver] = useState(false); const [key, setKey] = useState(0);
  const { after, clear } = useTimers(); const g = L.g, ref = useRef(L); ref.current = L;
  useEffect(() => { AsyncStorage.setItem(SAVE, g.phase === "over" ? "null" : JSON.stringify(L)).catch(() => {}); }, [g.n]);
  const act = (f: (g: Ludo) => Ludo) => setL((x) => ({ ...x, g: f(x.g) }));
  const onIdle = () => {
    const { g, mode, level } = ref.current;
    if (g.phase === "over") { const win = mode === "amies" || g.winner === 0; snd(win ? "win" : "lose"); setOver(true); if (mode === "bot") submitBotGame("ludo", win ? "win" : "loss").then(setEarned); else played("board"); return; }
    if (g.seats[g.turn].kind === "bot") after(g.phase === "roll" ? 450 : 300, () => act((x) => (x.phase === "roll" ? doRoll(x) : doMove(x, botPick(x, level)))));
  };
  const w = g.winner >= 0 ? g.seats[g.winner].name : "";
  const restart = () => { clear(); setOver(false); setEarned(0); setL({ ...first, g: newLudo(first.g.seats.map((x) => ({ name: x.name, kind: x.kind })), first.g.fast) }); setKey((k) => k + 1); };
  void again;
  return (
    <ScrollView style={s.c} contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
      <LudoTable key={key} game={g} viewer={0} mine={g.seats.flatMap((x, i) => (x.kind === "human" ? [i] : []))} panels={g.seats.map((x) => ({ name: x.name }))} onRoll={() => act((x) => doRoll(x))} onMove={(i) => act((x) => doMove(x, i))} onIdle={onIdle} />
      <TouchableOpacity onPress={onQuit}><Text style={s.quit}>‹ Quitter (la partie est gardée)</Text></TouchableOpacity>
      <EndSheet visible={over} win={L.mode === "amies" || g.winner === 0} earned={earned} title={L.mode === "amies" ? `${w} gagne !` : g.winner === 0 ? "Tu as gagné !" : `${w} gagne… cette fois`} main="Rejouer" onMain={restart} second="Changer de mode" onSecond={onQuit} />
    </ScrollView>
  );
}

function Online({ first, onQuit, again }: { first: Room; onQuit: () => void; again: (r: Room) => void }) {
  const [r, setR] = useState(first); const [pending, setPending] = useState(false); const [shown, setShown] = useState(false); const [bub, setBub] = useState<{ s: number; t: string; at: number } | null>(null);
  const [, tick] = useState(0); const at = useRef(Date.now()); const ref = useRef(r); ref.current = r; const gone = useRef(false);
  const put = useCallback((n: Room) => {
    if (n.code !== ref.current.code || n.v < ref.current.v) return; // vieux message arrivé en retard
    if (n.v > ref.current.v || !ref.current.g) at.current = Date.now();
    ref.current = n; setR(n); if (n.say) setBub((b) => (b && b.at === n.say!.at ? b : { s: n.say!.s, t: SAYS[n.say!.m], at: n.say!.at }));
  }, []);
  const lost = () => { if (gone.current) return; gone.current = true; Alert.alert("Partie terminée", "Cette partie n'existe plus."); onQuit(); };
  const pull = useCallback(() => apiRequest<Room>(`/ludo/${ref.current.code}`, { silent: true }).then(put).catch((e) => { if (e?.status === 404) lost(); }), []);
  useRealtime((e) => { if (e.t === "ludo" && e.code === ref.current.code) { try { put(JSON.parse(e.s)); } catch {} } });
  useEffect(() => { // secours si le temps réel est coupé, et retour dans l'appli
    const iv = setInterval(() => { if (ref.current.g?.phase !== "over") pull(); }, 5000), t = setInterval(() => tick((x) => x + 1), 500);
    const sub = AppState.addEventListener("change", (x) => { if (x === "active") pull(); });
    return () => { clearInterval(iv); clearInterval(t); sub.remove(); };
  }, []);
  useEffect(() => { if (!bub) return; const t = setTimeout(() => setBub(null), 3000); return () => clearTimeout(t); }, [bub?.at]);
  const post = async (path: string, body?: any) => { try { put(await apiRequest<Room>(`/ludo/${r.code}/${path}`, { method: "POST", body: body || {}, silent: true })); } catch (e: any) { if (e?.status === 404) lost(); else pull(); } };
  const act = async (path: string, body?: any) => { if (pending) return; setPending(true); await post(path, body); setPending(false); };
  const quit = () => { const bye = () => { gone.current = true; apiRequest(`/ludo/${r.code}/leave`, { method: "POST", silent: true }).catch(() => {}); onQuit(); }; if (!r.g || r.g.phase === "over") bye(); else Alert.alert("Quitter la partie ?", "Un robot jouera à ta place.", [{ text: "Rester", style: "cancel" }, { text: "Quitter", style: "destructive", onPress: bye }]); };
  const left = Math.max(0, r.left - (Date.now() - at.current));

  if (!r.g) return (
    <ScrollView style={s.c} contentContainerStyle={{ padding: 18 }}>
      <View style={[s.card, { alignItems: "center" }]}>
        {r.pub ? <><ActivityIndicator color="#FF5470" size="large" /><Text style={[s.t, { marginTop: 12 }]}>On cherche des joueuses…</Text><Text style={[s.mut, { textAlign: "center" }]}>Si personne n'arrive, un robot complète la table dans {Math.ceil(Math.max(0, r.startIn - (Date.now() - at.current)) / 1000)} s.</Text></>
          : <><Text style={s.mut}>Donne ce code à tes amies</Text><Text style={s.big} selectable>{r.code}</Text>
            <GBtn title="📤 Inviter mes amies" onPress={() => Share.share({ message: `Viens jouer au Ludo avec moi sur Wali 🎲\nJeux › Ludo › Rejoindre, code : ${r.code}\n\nPas encore Wali ? https://bewali.naxaci.com/telecharger` }).catch(() => {})} /></>}
        <View style={{ alignSelf: "stretch", marginTop: 16 }}>{Array.from({ length: r.size }, (_, i) => <View key={i} style={s.slot}><Text style={s.slotT}>{r.players[i] ? `✅ ${r.players[i].name}${i === r.me ? " (toi)" : ""}` : "⏳ Place libre"}</Text></View>)}</View>
        {!r.pub && r.host ? <GBtn kind="green" title={r.players.length < r.size ? "Commencer avec des robots" : "Commencer"} onPress={() => post("start")} /> : null}
        {!r.pub && !r.host ? <Text style={s.mut}>{r.players[0]?.name} va lancer la partie.</Text> : null}
      </View>
      <TouchableOpacity onPress={quit}><Text style={s.quit}>‹ Annuler</Text></TouchableOpacity>
    </ScrollView>);
  const g = r.g, away = r.players[r.me]?.away, win = g.winner === r.me;
  const names = g.seats.map((x, i) => (i === r.me ? "Toi" : x.name)), game = { ...g, seats: g.seats.map((x, i) => ({ ...x, name: names[i] })) };
  return (
    <ScrollView style={s.c} contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
      <LudoTable game={game} viewer={r.me} mine={away ? [] : [r.me]} rolling={pending && g.phase === "roll" && g.turn === r.me} clock={Math.min(1, left / 25000)}
        panels={g.seats.map((x, i) => ({ name: names[i], sub: r.players[i]?.away ? "📵 absente, robot" : undefined, bubble: bub?.s === i ? bub.t : undefined }))}
        onRoll={() => act("roll")} onMove={(i) => act("move", { i })} onIdle={() => { if (ref.current.g?.phase === "over" && !shown) { setShown(true); snd(ref.current.g.winner === ref.current.me ? "win" : "lose"); played("board"); } }} />
      {away ? <GBtn kind="green" title="👋 Je suis là, je reprends !" onPress={() => post("back")} /> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 14 }} contentContainerStyle={{ gap: 8 }}>{SAYS.map((x, m) => <TouchableOpacity key={m} style={s.say} onPress={() => post("say", { m })}><Text style={s.sayT}>{x}</Text></TouchableOpacity>)}</ScrollView>
      <TouchableOpacity onPress={quit}><Text style={s.quit}>‹ Quitter la partie</Text></TouchableOpacity>
      <EndSheet visible={shown} win={win} earned={r.stars || 0} title={win ? "Tu as gagné !" : `${names[g.winner] || ""} gagne !`} text={win ? "Bravo, championne !" : "Belle partie. La prochaine est pour toi."} main="Rejouer" onMain={() => { setShown(false); onQuit(); again(r); }} second="Retour" onSecond={() => { setShown(false); onQuit(); }} />
    </ScrollView>
  );
}
const s = StyleSheet.create({
  c: { flex: 1, backgroundColor: "#FFF6F0" }, h: { fontFamily: F.hb, fontSize: 15, color: "#3B1D33", marginTop: 18 }, t: { fontFamily: F.h, fontSize: 18, color: "#3B1D33" },
  mut: { color: "#6E5C68", fontSize: 12.5, lineHeight: 18, marginTop: 8 }, card: { backgroundColor: "#fff", borderRadius: 26, padding: 18, marginTop: 16 },
  code: { width: 116, backgroundColor: "#FFF6F0", borderRadius: 18, textAlign: "center", fontFamily: F.h, fontSize: 20, color: "#3B1D33", letterSpacing: 3, borderWidth: 1.5, borderColor: "#F3C9CF" },
  big: { fontFamily: F.h, fontSize: 52, letterSpacing: 10, color: "#FF5470" }, slot: { backgroundColor: "#FFF6F0", borderRadius: 16, padding: 13, marginTop: 7 }, slotT: { fontFamily: F.s, color: "#3B1D33" },
  say: { backgroundColor: "#fff", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 }, sayT: { fontFamily: F.s, color: "#3B1D33", fontSize: 14 }, quit: { color: "#6E5C68", textAlign: "center", marginTop: 18, fontFamily: F.s },
});
