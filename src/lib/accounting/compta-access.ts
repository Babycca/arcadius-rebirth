import { prisma } from "@/lib/prisma";
import { isAdminRole, parsePermissions } from "@/lib/permissions";

// Qui peut ouvrir le détail de la compta de qui (semaine en cours) :
// - chacun voit la sienne ;
// - les admins voient tout ;
// - avec la permission "comptaGradesInferieurs", on voit les grades situés
//   STRICTEMENT en dessous du sien (ordre de la grille des grades).
// Vérifié en base pour qu'un changement s'applique immédiatement.
export async function getComptaViewCheck(userId: string | undefined, role: string | undefined) {
  if (isAdminRole(role)) return () => true;

  const own = (target: { id: string }) => target.id === userId;
  if (!userId) return () => false;

  const [me, rules] = await Promise.all([
    prisma.agent.findUnique({ where: { id: userId }, select: { grade: true, permissionsJson: true } }),
    prisma.commissionRule.findMany({ orderBy: { order: "asc" }, select: { grade: true } }),
  ]);
  if (!me || !parsePermissions(me.permissionsJson).comptaGradesInferieurs) return own;

  // Rang 0 = grade le plus haut. Un grade absent de la grille n'ouvre rien
  // et n'est visible que par les admins.
  const rankOf = new Map(rules.map((r, i) => [r.grade, i]));
  const myRank = rankOf.get(me.grade);
  if (myRank === undefined) return own;

  return (target: { id: string; grade: string }) => own(target) || (rankOf.get(target.grade) ?? -1) > myRank;
}

export async function canViewAgentCompta(userId: string | undefined, role: string | undefined, agentId: string) {
  const target = await prisma.agent.findUnique({ where: { id: agentId }, select: { id: true, grade: true } });
  if (!target) return isAdminRole(role);
  return (await getComptaViewCheck(userId, role))(target);
}
