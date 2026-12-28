import AsyncStorage from "@react-native-async-storage/async-storage";
import { estimateLocal, getCycleLen, loadLocalPeriods } from "./storage/localCycle";

// Rappels de règles sur le téléphone : notification discrète (le mot « règles » n'apparaît jamais).
// Le module de notifications est chargé à la demande : s'il pose problème sur un téléphone, l'appli continue de marcher.
const KEY = "wali.remindersOn";
export async function remindersEnabled(): Promise<boolean> { return (await AsyncStorage.getItem(KEY)) === "1"; }

export async function setReminders(on: boolean): Promise<boolean> {
  await AsyncStorage.setItem(KEY, on ? "1" : "0");
  return scheduleCycleReminders();
}

// Rappels écrits par la fille (« Préparer mes protections », 2 jours avant…) : gardés ici pour sonner sans internet.
export interface CustomReminder { id: string; label: string; daysBefore: number; active: boolean }
const CUSTOM = "wali.customReminders";
const loadCustom = async (): Promise<CustomReminder[]> => { try { return JSON.parse((await AsyncStorage.getItem(CUSTOM)) || "[]"); } catch { return []; } };
export async function saveCustomReminders(l: CustomReminder[]): Promise<boolean> { await AsyncStorage.setItem(CUSTOM, JSON.stringify(l)); return scheduleCycleReminders(); }
export const clearCustomReminders = () => AsyncStorage.removeItem(CUSTOM).catch(() => {});
/** Date estimée des prochaines règles, pour dire quand un rappel sonnera. */
export async function nextStart(): Promise<string | null> { return estimateLocal(await loadLocalPeriods(), await getCycleLen()).nextEstimatedStart || null; }

// Annule puis reprogramme : début des jours fertiles, 2 jours avant les règles, puis le jour même, à 9 h.
export async function scheduleCycleReminders(): Promise<boolean> {
  try {
    const N = require("expo-notifications");
    await N.cancelAllScheduledNotificationsAsync();
    const auto = await remindersEnabled(), custom = (await loadCustom()).filter((r) => r.active);
    if (!auto && !custom.length) return true;
    let perm = await N.getPermissionsAsync();
    if (!perm.granted) perm = await N.requestPermissionsAsync();
    if (!perm.granted) return false;
    await N.setNotificationChannelAsync?.("default", { name: "Rappels Wali", importance: N.AndroidImportance?.DEFAULT ?? 3 });
    const est = estimateLocal(await loadLocalPeriods(), await getCycleLen());
    if (!est.nextEstimatedStart) return true;
    const [y, m, d] = est.nextEstimatedStart.split("-").map(Number);
    const plan: [number, string][] = !auto ? [] : [[19, "Wali 💗 · Regarde ton calendrier aujourd'hui."], [2, "Wali 💗 · Pense à te préparer, c'est bientôt."], [0, "Wali 💗 · Prends soin de toi aujourd'hui."]];
    for (const [before, body] of plan) {
      const at = new Date(y, m - 1, d - before, 9, 0, 0);
      if (at.getTime() > Date.now()) await N.scheduleNotificationAsync({ content: { title: "Wali", body }, trigger: { type: "date", date: at, channelId: "default" } });
    }
    for (const r of custom) {
      const at = new Date(y, m - 1, d - r.daysBefore, 9, 5, 0);
      if (at.getTime() > Date.now()) await N.scheduleNotificationAsync({ content: { title: "Wali 💗", body: r.label }, trigger: { type: "date", date: at, channelId: "default" } });
    }
    return true;
  } catch { return false; }
}
