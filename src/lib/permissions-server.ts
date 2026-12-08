import { prisma } from "@/lib/prisma";
import { isAdminRole, parsePermissions, zoneCatsFromPermissions, type PermissionKey } from "@/lib/permissions";

// Toujours vérifié contre la base (pas le JWT de session) pour qu'un
// changement de permission par un admin s'applique immédiatement, sans
// attendre que l'agent concerné se reconnecte.
export async function hasServerPermission(
  userId: string | undefined,
  role: string | undefined,
  key: PermissionKey
): Promise<boolean> {
  if (isAdminRole(role)) return true;
  if (!userId) return false;
  const agent = await prisma.agent.findUnique({ where: { id: userId }, select: { permissionsJson: true } });
  const perms = parsePermissions(agent?.permissionsJson);
  return !!perms[key];
}

/**
 * Catégories de la carte que ce compte peut gérer : null = toutes (admins, ou
 * permission sans restriction), [] = aucune (pas la permission).
 */
export async function allowedZoneCategories(userId: string | undefined, role: string | undefined): Promise<string[] | null> {
  if (isAdminRole(role)) return null;
  if (!userId) return [];
  const agent = await prisma.agent.findUnique({ where: { id: userId }, select: { permissionsJson: true } });
  if (!parsePermissions(agent?.permissionsJson).zonesCarte) return [];
  return zoneCatsFromPermissions(agent?.permissionsJson);
}
