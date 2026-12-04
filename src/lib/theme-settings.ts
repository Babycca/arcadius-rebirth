// Réglages des thèmes saisonniers (partagés entre l'admin, le profil et le site).
export const THEME_KEY = "theme-saison"; // voir SeasonTheme
export const THEME_MODE_KEY = "theme-saison-mode"; // "off" | "admins" | "on"
export const THEME_EVENT = "tdeco-change";
export type SeasonTheme = "noel" | "paques" | "halloween" | "ete" | "nouvelan" | "valentin" | "juillet" | "anniv";
export type SeasonMode = "off" | "admins" | "on";
// Réglages de chaque agent : intensité des décorations et animations figées.
export type SeasonIntensity = "complet" | "leger" | "masque";

const ALL: SeasonTheme[] = ["noel", "paques", "halloween", "ete", "nouvelan", "valentin", "juillet", "anniv"];
export function parseTheme(v: unknown): SeasonTheme {
  return ALL.includes(v as SeasonTheme) ? (v as SeasonTheme) : "noel";
}
export function parseMode(v: unknown): SeasonMode {
  return v === "admins" || v === "on" ? v : "off";
}
export function parseIntensity(v: unknown): SeasonIntensity {
  return v === "leger" || v === "masque" ? v : "complet";
}
