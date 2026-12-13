import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getNewRecordWeekId } from "@/lib/accounting/week";
import { MANUAL_INVOICE_PREFIX } from "@/lib/accounting/garage-types";
import { logActivity } from "@/lib/audit-log";

// Facture manuelle (enchères, etc.) ajoutée par un ADMIN à un employé.
// Comptée comme un garage : CA de l'employé, 100 % du bénéfice à l'entreprise.
export async function POST(req: NextRequest, { params }: { params: Promise<{ agentId: string }> }) {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; name?: string; role?: string } | undefined;
  if (!user?.id || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN"))
    return NextResponse.json({ error: "Réservé aux admins" }, { status: 403 });

  const { agentId } = await params;
  const agent = await prisma.agent.findUnique({ where: { id: agentId }, select: { firstName: true, lastName: true } });
  if (!agent) return NextResponse.json({ error: "Employé introuvable" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const label = String(body?.label ?? "").trim().slice(0, 80);
  const priceAmount = Number(body?.priceAmount);
  const date = body?.date ? new Date(body.date) : new Date();
  if (!label || !Number.isFinite(priceAmount) || priceAmount <= 0 || Number.isNaN(date.getTime()))
    return NextResponse.json({ error: "Intitulé, date et prix sont requis." }, { status: 400 });

  const weekId = await getNewRecordWeekId();
  const invoice = await prisma.garageSale.create({
    data: { agentId, type: `${MANUAL_INVOICE_PREFIX}${label}`, name: null, houseNumber: "", priceAmount, date, weekId },
  });
  const actorName = user.name ?? "Un admin";
  await logActivity({
    actorId: user.id,
    actorName,
    action: "CREATE",
    entityType: "GarageSale",
    entityId: invoice.id,
    summary: `${actorName} a ajouté une facture manuelle à ${agent.firstName} ${agent.lastName} — ${label}, $${priceAmount.toLocaleString("fr-FR")}`,
  });
  return NextResponse.json(invoice, { status: 201 });
}
