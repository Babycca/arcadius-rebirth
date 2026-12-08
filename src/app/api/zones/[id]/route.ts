import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/audit-log";
import { hasServerPermission, allowedZoneCategories } from "@/lib/permissions-server";
import { compressImage } from "@/lib/compress-image";
import { uploadToR2, deleteFromR2 } from "@/lib/r2";

// Admins, ou comptes ayant la permission « Gérer la carte des zones réservées ».
async function canEdit(session: unknown) {
  const user = (session as { user?: { id?: string; role?: string } } | null)?.user;
  if (!user) return false;
  return hasServerPermission(user.id, user.role, "zonesCarte");
}

async function savePhoto(file: File): Promise<string> {
  const { buffer, ext } = await compressImage(Buffer.from(await file.arrayBuffer()));
  const fileName = `${Date.now()}-${Math.round(Math.random() * 1e6)}.${ext}`;
  return uploadToR2(`zones/${fileName}`, buffer);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !(await canEdit(session))) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const { id } = await params;
  const formData = await req.formData();
  const name = formData.get("name")?.toString().trim();
  const categoryId = formData.get("categoryId")?.toString();
  const geometry = formData.get("geometry")?.toString();
  const removePhoto = formData.get("removePhoto")?.toString() === "true";
  const photo = formData.get("photo");

  if (!name || !categoryId) {
    return NextResponse.json({ error: "Nom et catégorie requis." }, { status: 400 });
  }

  const previous = await prisma.reservedZone.findUnique({ where: { id } });
  {
    const u = session.user as { id?: string; role?: string };
    const allowed = await allowedZoneCategories(u.id, u.role);
    if (allowed && (!allowed.includes(categoryId) || (previous && !allowed.includes(previous.categoryId)))) {
      return NextResponse.json({ error: "Tu n'as pas le droit de modifier les zones de cette catégorie." }, { status: 403 });
    }
  }

  const data: Record<string, unknown> = { name, categoryId };
  if (geometry) data.geometry = geometry;
  if (removePhoto) data.photoUrl = null;
  if (photo instanceof File && photo.size > 0) {
    data.photoUrl = await savePhoto(photo);
  }

  const zone = await prisma.reservedZone.update({ where: { id }, data });
  if (previous?.photoUrl && previous.photoUrl !== zone.photoUrl) {
    await deleteFromR2(previous.photoUrl);
  }

  // Journal d'activité : ce qui a changé sur la zone.
  const changes: string[] = [];
  if (previous && previous.name !== zone.name) changes.push(`renommée « ${previous.name} » → « ${zone.name} »`);
  if (previous && previous.categoryId !== zone.categoryId) {
    const cats = await prisma.reservedZoneCategory.findMany({
      where: { id: { in: [previous.categoryId, zone.categoryId] } },
      select: { id: true, name: true },
    });
    const nm = (cid: string) => cats.find((c) => c.id === cid)?.name ?? cid;
    changes.push(`catégorie ${nm(previous.categoryId)} → ${nm(zone.categoryId)}`);
  }
  if (previous && geometry && previous.geometry !== zone.geometry) changes.push("forme ou position modifiée");
  if (previous && previous.photoUrl !== zone.photoUrl) {
    changes.push(!zone.photoUrl ? "photo retirée" : previous.photoUrl ? "photo changée" : "photo ajoutée");
  }
  if (changes.length) {
    const user = session.user as { id?: string; name?: string | null };
    await logActivity({
      actorId: user.id ?? null,
      actorName: user.name ?? "?",
      action: "UPDATE",
      entityType: "Carte des zones",
      entityId: zone.id,
      summary: `${user.name ?? "?"} a modifié la zone « ${zone.name} » : ${changes.join(", ")}`,
    });
  }
  return NextResponse.json(zone);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !(await canEdit(session))) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const { id } = await params;
  const existing = await prisma.reservedZone.findUnique({ where: { id } });
  {
    const u = session.user as { id?: string; role?: string };
    const allowed = await allowedZoneCategories(u.id, u.role);
    if (allowed && existing && !allowed.includes(existing.categoryId)) {
      return NextResponse.json({ error: "Tu n'as pas le droit de supprimer les zones de cette catégorie." }, { status: 403 });
    }
  }
  await prisma.reservedZone.delete({ where: { id } });
  if (existing?.photoUrl) await deleteFromR2(existing.photoUrl);
  if (existing) {
    const cat = await prisma.reservedZoneCategory.findUnique({ where: { id: existing.categoryId }, select: { name: true } });
    const user = session.user as { id?: string; name?: string | null };
    await logActivity({
      actorId: user.id ?? null,
      actorName: user.name ?? "?",
      action: "DELETE",
      entityType: "Carte des zones",
      entityId: id,
      summary: `${user.name ?? "?"} a supprimé la zone « ${existing.name} » de la carte (${cat?.name ?? existing.categoryId})`,
    });
  }
  return NextResponse.json({ ok: true });
}
