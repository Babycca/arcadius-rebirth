// Comptes exclus de la Comptabilité (résumé général, tableau de bord,
// dernières ventes) : le Super Admin (compte technique) et le grade "SEC"
// (compte factice, pas un vrai agent commercial). Ne s'applique PAS à la
// liste d'Administration — ces comptes doivent rester gérables là-bas
// (grade, rôle, accès aux pages), seul le Super Admin y reste masqué, via un
// filtre séparé dans /api/agents.
// Grade technique « Staff » (anciennement « SEC » : les deux noms sont
// reconnus, le temps que l'ancien nom soit renommé en base).
export const STAFF_GRADE = "Staff";
export const STAFF_GRADES = ["Staff", "SEC"];
export function isStaffGrade(grade: string | null | undefined): boolean {
  return !!grade && STAFF_GRADES.includes(grade);
}

export const HIDDEN_FROM_AGENT_LISTS_WHERE = {
  role: { not: "SUPER_ADMIN" },
  grade: { notIn: [...STAFF_GRADES] },
};
