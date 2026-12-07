// Taille d'affichage du site (design Glass), choisie par chaque agent dans
// son profil et enregistrée sur son compte.
export type DisplaySize = "petite" | "normale" | "moyenne" | "grande";
export const SIZE_ZOOM: Record<DisplaySize, number> = { petite: 0.8, normale: 0.88, moyenne: 0.94, grande: 1 };
export const sizeKey = (userId: string) => `taille:${userId}`;
export function parseSize(v: unknown): DisplaySize {
  return v === "petite" || v === "moyenne" || v === "grande" ? v : "normale";
}
