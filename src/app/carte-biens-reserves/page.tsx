import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { PageShell, PageHeader } from "@/components/PageShell";
import { prisma } from "@/lib/prisma";
import { hasServerPermission, allowedZoneCategories } from "@/lib/permissions-server";
import ReservedZonesMap from "@/components/ReservedZonesMapLoader";
import ZonesEditPencil from "@/components/ZonesEditPencil";

export default async function CarteBiensReservesPage() {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; role?: string } | undefined;
  const [zonesTotal, canManage, allowedCats] = await Promise.all([
    prisma.reservedZone.count(),
    // Admins, ou comptes ayant la permission « Gérer la carte des zones réservées ».
    user ? hasServerPermission(user.id, user.role, "zonesCarte") : Promise.resolve(false),
    // …et seulement pour certaines catégories si l'admin l'a limité (null = toutes).
    user ? allowedZoneCategories(user.id, user.role) : Promise.resolve([] as string[]),
  ]);

  return (
    <PageShell>
      <PageHeader
        title={
          <span className="inline-flex items-center gap-3 flex-wrap">
            Carte des biens réservés
            {canManage && <ZonesEditPencil />}
          </span>
        }
        subtitle={`${zonesTotal} zones — carte interactive`}
      />
      <ReservedZonesMap canManage={canManage} allowedCats={allowedCats} />
    </PageShell>
  );
}
