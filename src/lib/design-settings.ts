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
