import { AFRICA } from "../data/africa";

export const COUNTRY_CODES = AFRICA.map((c) => c.code);
export function normCountry(c?: string | null): string {
  const u = (c || "CF").toUpperCase();
  return COUNTRY_CODES.includes(u) ? u : "CF";
}
export const countryInfo = (c?: string | null) => AFRICA.find((x) => x.code === normCountry(c))!;
/** 🇨🇫 à partir de « CF ». */
export const flagOf = (c?: string | null) => countryInfo(c).flag;
/** Pays reconnu par l'adresse internet (base GeoLite2 embarquée : rien n'est envoyé à l'extérieur, rien n'est gardé). */
export function countryOfIp(ip?: string): string | null {
  try { const r = require("geoip-country").lookup((ip || "").replace(/^::ffff:/, "")); return r && COUNTRY_CODES.includes(r.country) ? r.country : null; } catch { return null; }
}
