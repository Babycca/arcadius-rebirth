// Design du site (Administration › Design du site, réservé aux admins).
// "og" = design d'origine, "glass" = nouveau design en verre.
export const DESIGN_KEY = "design-site";
export const DESIGN_MODE_KEY = "design-site-mode"; // "off" | "admins" | "on"
export type SiteDesign = "og" | "glass";
export type DesignMode = "off" | "admins" | "on";

export function parseDesign(v: unknown): SiteDesign {
  return v === "glass" ? "glass" : "og";
}
export function parseDesignMode(v: unknown): DesignMode {
  return v === "admins" || v === "on" ? v : "off";
}
// Glass est-il affiché pour ce compte ?
export function glassActive(design: SiteDesign, mode: DesignMode, isAdmin: boolean) {
  return design === "glass" && (mode === "on" || (mode === "admins" && isAdmin));
}

// Choix personnel d'un agent (Mon profil › Optimisation) : garder l'ancien
// design (OG) pour lui seul, même quand le Glass est activé pour lui.
export const designPersoKey = (userId: string) => `design-perso:${userId}`;
export function parsePersoDesign(v: unknown): SiteDesign {
  return v === "og" ? "og" : "glass";
}
