// Niveau d'optimisation choisi par chaque agent (Mon profil › Optimisation).
// "aucune" (par défaut)
// "faible" : plus de flou sur les cartes et les bulles (le menu garde le sien)
// "moyen"  : plus aucun flou, ni neige qui tombe, lumières, étoiles filantes
// "total"  : toutes les animations et tous les effets coupés
export type OptiLevel = "aucune" | "faible" | "moyen" | "total";
export const optiKey = (userId: string) => `optimisation:${userId}`;
export function parseOpti(v: unknown): OptiLevel {
  return v === "faible" || v === "moyen" || v === "total" ? v : "aucune";
}

// Classe posée sur <html> pour chaque niveau. (« moyen » reprend l'ancienne
// classe opti-faible, dont les styles n'ont pas changé.)
const LEVEL_CLASS: Record<OptiLevel, string> = {
  aucune: "",
  faible: "opti-flou",
  moyen: "opti-faible",
  total: "opti-total",
};
export const OPTI_CLASSES = ["opti-flou", "opti-faible", "opti-total"] as const;
export function optiClass(level: OptiLevel): string {
  return LEVEL_CLASS[level];
}
export function applyOpti(root: HTMLElement, level: OptiLevel) {
  for (const c of OPTI_CLASSES) root.classList.toggle(c, c === LEVEL_CLASS[level]);
}
export function levelFromRoot(root: HTMLElement): OptiLevel {
  const c = root.classList;
  if (c.contains("opti-total")) return "total";
  if (c.contains("opti-faible")) return "moyen";
  if (c.contains("opti-flou")) return "faible";
  return "aucune";
}
