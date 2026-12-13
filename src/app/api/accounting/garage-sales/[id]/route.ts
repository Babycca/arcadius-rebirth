import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { GARAGE_TYPES, MANUAL_INVOICE_PREFIX, isManualInvoice } from "@/lib/accounting/garage-types";
import { logActivity } from "@/lib/audit-log";
import { hasServerPermission } from "@/lib/permissions-server";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const user = session.user as { id: string; name?: string; role?: string };

  const { id } = await params;
  const garageSale = await prisma.garageSale.findUnique({ where: { id } });
  if (!garageSale) return NextResponse.json({ error: "Garage introuvable" }, { status: 404 });
  const isAdmin = user.role === "ADMIN" || user.role === "SUPER_ADMIN";
  const manual = isManualInvoice(garageSale.type);
  // Facture manuelle : seuls les admins peuvent la modifier.
  if (manual ? !isAdmin : garageSale.agentId !== user.id && !(await hasServerPermission(user.id, user.role, "ventesSupprimer"))) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const label = String(body?.label ?? "").trim().slice(0, 80);
  const type = manual ? `${MANUAL_INVOICE_PREFIX}${label}` : body?.type?.trim();
  const name = manual ? null : body?.name?.trim() || null;
  const houseNumber = manual ? "" : body?.houseNumber?.trim();
  const priceAmount = Number(body?.priceAmount);
  const date = body?.date ? new Date(body.date) : garageSale.date;

  if (manual) {
    if (!label || !Number.isFinite(priceAmount) || priceAmount <= 0 || Number.isNaN(date.getTime()))
      return NextResponse.json({ error: "Intitulé, date et prix sont requis." }, { status: 400 });
  } else if (!GARAGE_TYPES.includes(type) || !houseNumber || !Number.isFinite(priceAmount) || priceAmount <= 0) {
    return NextResponse.json({ error: "Type, numéro d'habitation et prix sont requis." }, { status: 400 });
  }

  const updated = await prisma.garageSale.update({
    where: { id },
    data: { type, name, houseNumber, priceAmount, date },
  });

  const actorName = user.name ?? "Agent";
  await logActivity({
    actorId: user.id,
    actorName,
    action: "UPDATE",
    entityType: "GarageSale",
    entityId: id,
    summary: manual
      ? `${actorName} a modifié une facture manuelle — ${label}, $${priceAmount.toLocaleString("fr-FR")}`
      : `${actorName} a modifié un garage — ${type}, habitation #${houseNumber}, $${priceAmount.toLocaleString("fr-FR")}`,
  });

  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const user = session.user as { id: string; name?: string; role?: string };

  const { id } = await params;
  const garageSale = await prisma.garageSale.findUnique({ where: { id } });
  if (!garageSale) return NextResponse.json({ error: "Garage introuvable" }, { status: 404 });
  const manual = isManualInvoice(garageSale.type);
  const isAdmin = user.role === "ADMIN" || user.role === "SUPER_ADMIN";
  if (manual ? !isAdmin : garageSale.agentId !== user.id && !(await hasServerPermission(user.id, user.role, "ventesSupprimer"))) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  await prisma.garageSale.delete({ where: { id } });

  const actorName = user.name ?? "Agent";
  await logActivity({
    actorId: user.id,
    actorName,
    action: "DELETE",
    entityType: "GarageSale",
    entityId: id,
    summary: manual
      ? `${actorName} a supprimé une facture manuelle — ${garageSale.type.slice(MANUAL_INVOICE_PREFIX.length)}, $${garageSale.priceAmount.toLocaleString("fr-FR")}`
      : `${actorName} a supprimé un garage — ${garageSale.type}, habitation #${garageSale.houseNumber}`,
  });

  return NextResponse.json({ ok: true });
}
