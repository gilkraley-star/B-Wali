import AsyncStorage from "@react-native-async-storage/async-storage";

// Rapports notés par la fille. SEULEMENT sur le téléphone : jamais envoyés au serveur, donc
// personne (ni l'équipe Wali, ni une professionnelle) ne peut les lire. Effacés à la déconnexion.
const KEY = "bewali.cycle.intimacy";
export type Protection = "oui" | "non" | "doute" | "force";
export interface Intimacy { date: string; kind: Protection } // date AAAA-MM-JJ, une note par jour

export async function loadIntimacy(): Promise<Intimacy[]> {
  try { const l = JSON.parse((await AsyncStorage.getItem(KEY)) || "[]"); return Array.isArray(l) ? l : []; } catch { return []; }
}
export async function saveIntimacy(date: string, kind: Protection): Promise<Intimacy[]> {
  const list = [...(await loadIntimacy()).filter((x) => x.date !== date), { date, kind }].sort((a, b) => b.date.localeCompare(a.date));
  await AsyncStorage.setItem(KEY, JSON.stringify(list));
  return list;
}
export async function removeIntimacy(date: string): Promise<Intimacy[]> {
  const list = (await loadIntimacy()).filter((x) => x.date !== date);
  await AsyncStorage.setItem(KEY, JSON.stringify(list));
  return list;
}
export async function clearIntimacy() { await AsyncStorage.removeItem(KEY); }
