// Calculs du cycle (sans écran ni réseau, donc faciles à tester).
// L'ovulation a lieu environ 14 jours AVANT les règles suivantes. Tout ici est une estimation :
// ce n'est jamais une méthode de contraception.
export interface PeriodLike { startDate: string; endDate?: string | null }

const DAY = 86400000;
const pad = (n: number) => String(n).padStart(2, "0");
export const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseKey = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

/** Durées des derniers cycles. Un écart impossible (mois oublié, date en double) n'est pas compté. */
export function cycleLengths(periods: PeriodLike[]): number[] {
  const starts = [...new Set(periods.map((p) => p.startDate))].sort().reverse().slice(0, 7);
  const out: number[] = [];
  for (let i = 0; i < starts.length - 1; i++) { const n = daysBetween(starts[i + 1], starts[i]); if (n >= 15 && n <= 60) out.push(n); }
  return out;
}

export function averageLength(periods: PeriodLike[], fallback: number): number {
  const l = cycleLengths(periods);
  return l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : fallback;
}

/** Cycles qui varient de plus d'une semaine : l'estimation est nettement moins sûre. */
export function isIrregular(periods: PeriodLike[]): boolean {
  const l = cycleLengths(periods);
  return l.length >= 2 && Math.max(...l) - Math.min(...l) > 7;
}

export interface Marks { period: Set<string>; predicted: Set<string>; ovulation: Set<string>; peak: Set<string>; fertile: Set<string> }

/** Jours à colorer dans le calendrier : cycles passés (vraies dates) et trois cycles à venir. */
export function cycleMarks(periods: PeriodLike[], cycleLen: number, periodLen: number): Marks {
  const m: Marks = { period: new Set(), predicted: new Set(), ovulation: new Set(), peak: new Set(), fertile: new Set() };
  const around = (nextStart: Date) => {
    const ov = addDays(nextStart, -14);
    m.ovulation.add(keyOf(ov));
    for (let i = -5; i <= 1; i++) m.fertile.add(keyOf(addDays(ov, i)));
    for (let i = -2; i <= 0; i++) m.peak.add(keyOf(addDays(ov, i)));
  };
  const starts = [...new Set(periods.map((p) => p.startDate))].sort();
  for (const p of periods) {
    const n = p.endDate ? Math.max(1, daysBetween(p.startDate, p.endDate) + 1) : periodLen;
    for (let i = 0; i < n; i++) m.period.add(keyOf(addDays(parseKey(p.startDate), i)));
  }
  for (let i = 1; i < starts.length; i++) { const n = daysBetween(starts[i - 1], starts[i]); if (n >= 15 && n <= 60) around(parseKey(starts[i])); }
  if (starts.length) {
    const last = parseKey(starts[starts.length - 1]);
    for (let c = 1; c <= 3; c++) { const nx = addDays(last, c * cycleLen); m.predicted.add(keyOf(nx)); around(nx); }
  }
  return m;
}
