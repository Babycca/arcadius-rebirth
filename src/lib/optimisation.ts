// Niveau d'optimisation choisi par chaque agent (Mon profil › Optimisation).
// "aucune" (par défaut) · "faible" : effets coûteux retirés · "total" : tout coupé.
export type OptiLevel = "aucune" | "faible" | "total";
export const optiKey = (userId: string) => `optimisation:${userId}`;
export function parseOpti(v: unknown): OptiLevel {
  return v === "faible" || v === "total" ? v : "aucune";
}
export const OPTI_CLASSES = ["opti-faible", "opti-total"] as const;
