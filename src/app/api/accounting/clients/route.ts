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
  if (!fromName || !toName) return NextResponse.json({ error: "Nom manquant" }, { status: 400 });

  const match = { equals: fromName, mode: "insensitive" as const };
  const phoneData = toPhone === undefined ? {} : { clientPhone: toPhone };

  const [sales, legacy, garages] = await prisma.$transaction([
    prisma.sale.updateMany({ where: { clientName: match }, data: { clientName: toName, ...phoneData } }),
    prisma.legacySale.updateMany({ where: { clientName: match }, data: { clientName: toName, ...phoneData } }),
    prisma.garageSale.updateMany({ where: { name: match }, data: { name: toName } }),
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
      ? `${actorName} a fusionné la fiche client « ${fromName} » avec « ${toName} » (${count} achat${count > 1 ? "s" : ""})`
      : `${actorName} a corrigé la fiche client « ${fromName} »${fromName !== toName ? ` → « ${toName} »` : ""}${
          toPhone !== undefined ? `, téléphone : ${toPhone ?? "aucun"}` : ""
        } (${count} achat${count > 1 ? "s" : ""})`,
  });

  return NextResponse.json({ ok: true, count });
}
