import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/audit-log";
import { titleCase } from "@/lib/text-case";

// Correction d'une fiche client (admins seulement) depuis la Recherche
// Comptabilité : renomme le client et/ou corrige son téléphone sur TOUTES ses
// ventes (semaines en cours, archivées, garages posés et archives importées).
// Fusionner un doublon = renommer ses achats au nom (et numéro) de l'autre fiche.
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; name?: string; role?: string } | undefined;
  if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN"))
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const fromName = typeof body?.fromName === "string" ? body.fromName.trim() : "";
  const toName = typeof body?.toName === "string" ? titleCase(body.toName.trim()) : "";
  // undefined = on ne touche pas au téléphone ; "" = on l'efface.
  const toPhone: string | null | undefined =
    typeof body?.toPhone === "string" ? body.toPhone.trim() || null : undefined;
  const merge = body?.merge === true;
  // La fiche visée = nom + numéro (vide = achats sans numéro).
  const fromPhone = typeof body?.fromPhone === "string" ? body.fromPhone.trim() : "";
  if (!fromName || !toName) return NextResponse.json({ error: "Nom manquant" }, { status: 400 });

  const match = { equals: fromName, mode: "insensitive" as const };
  const phoneData = toPhone === undefined ? {} : { clientPhone: toPhone };
  // Les numéros peuvent avoir été tapés avec des espaces : on compare sans.
  const samePhone = (p: string | null) => (p ?? "").replace(/\s+/g, "") === fromPhone.replace(/\s+/g, "");

  const [saleRows, legacyRows] = await Promise.all([
    prisma.sale.findMany({ where: { clientName: match }, select: { id: true, clientPhone: true } }),
    prisma.legacySale.findMany({ where: { clientName: match }, select: { id: true, clientPhone: true } }),
  ]);
  const saleIds = saleRows.filter((s) => samePhone(s.clientPhone)).map((s) => s.id);
  const legacyIds = legacyRows.filter((s) => samePhone(s.clientPhone)).map((s) => s.id);

  const [sales, legacy, garages] = await prisma.$transaction([
    prisma.sale.updateMany({ where: { id: { in: saleIds } }, data: { clientName: toName, ...phoneData } }),
    prisma.legacySale.updateMany({ where: { id: { in: legacyIds } }, data: { clientName: toName, ...phoneData } }),
    // Les garages n'ont pas de numéro : ils suivent la fiche « sans numéro ».
    prisma.garageSale.updateMany({ where: fromPhone ? { id: "__aucun__" } : { name: match }, data: { name: toName } }),
  ]);
  const count = sales.count + legacy.count + garages.count;

  const actorName = user.name ?? "Un admin";
  await logActivity({
    actorId: user.id ?? null,
    actorName,
    action: "UPDATE",
    entityType: "Client",
    entityId: null,
    summary: merge
      ? `${actorName} a fusionné la fiche client « ${fromName} »${fromPhone ? ` (${fromPhone})` : " (sans numéro)"} avec « ${toName} »${toPhone ? ` (${toPhone})` : ""} (${count} achat${count > 1 ? "s" : ""})`
      : `${actorName} a corrigé la fiche client « ${fromName} »${fromPhone ? ` (${fromPhone})` : ""}${fromName !== toName ? ` → « ${toName} »` : ""}${
          toPhone !== undefined ? `, téléphone : ${toPhone ?? "aucun"}` : ""
        } (${count} achat${count > 1 ? "s" : ""})`,
  });

  return NextResponse.json({ ok: true, count });
}
