import raw from "./centres.json";
// Source : base KEMRI-Wellcome Trust des établissements publics de santé (Maina et al., Scientific Data, 2019, CC0),
// faite avec les listes des ministères ; Algérie, Tunisie, Maroc, Égypte et Libye : grands hôpitaux publics.
export interface TopCentre { n: string; k: string; r: string; a?: number; o?: number }
export const CENTRES = raw as unknown as { top: Record<string, TopCentre[]>; more: Record<string, [string, string, string, number, number][]> };
