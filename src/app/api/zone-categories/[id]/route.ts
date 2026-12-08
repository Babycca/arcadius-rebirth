import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/audit-log";
import { hasServerPermission } from "@/lib/permissions-server";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; role?: string } | undefined;
  if (!session?.user || !(await hasServerPermission(user?.id, user?.role, "zonesCategories")))
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const data: Record<string, unknown> = {};
  if (typeof body?.name === "string") data.name = body.name.trim();
  if (typeof body?.color === "string") data.color = body.color.trim();
  if (typeof body?.emoji === "string" && body.emoji.trim()) data.emoji = body.emoji.trim();

  const before = await prisma.reservedZoneCategory.findUnique({ where: { id } });
  const category = await prisma.reservedZoneCategory.update({ where: { id }, data });
  const changes: string[] = [];
  if (before && before.name !== category.name) changes.push(`renommée « ${before.name} » → « ${category.name} »`);
  if (before && before.color !== category.color) changes.push(`couleur ${before.color} → ${category.color}`);
  if (before && before.emoji !== category.emoji) changes.push(`icône ${before.emoji} → ${category.emoji}`);
  if (changes.length) {
    await logActivity({
      actorId: user?.id ?? null,
      actorName: (session.user as { name?: string | null }).name ?? "?",
      action: "UPDATE",
      entityType: "Carte des zones",
      entityId: id,
      summary: `${(session.user as { name?: string | null }).name ?? "?"} a modifié la catégorie de la carte « ${category.name} » : ${changes.join(", ")}`,
    });
  }
  return NextResponse.json(category);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; role?: string } | undefined;
  if (!session?.user || !(await hasServerPermission(user?.id, user?.role, "zonesCategories")))
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const { id } = await params;
  const inUse = await prisma.reservedZone.count({ where: { categoryId: id } });
  if (inUse > 0) {
    return NextResponse.json(
      { error: `${inUse} zone(s) utilisent encore cette catégorie — réaffecte-les avant de la supprimer.` },
      { status: 409 }
    );
  }
  const removed = await prisma.reservedZoneCategory.delete({ where: { id } });
  await logActivity({
    actorId: user?.id ?? null,
    actorName: (session.user as { name?: string | null }).name ?? "?",
    action: "DELETE",
    entityType: "Carte des zones",
    entityId: id,
    summary: `${(session.user as { name?: string | null }).name ?? "?"} a supprimé la catégorie de la carte « ${removed.name} »`,
  });
  return NextResponse.json({ ok: true });
}
