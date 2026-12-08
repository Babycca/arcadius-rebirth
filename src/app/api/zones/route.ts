import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/audit-log";
import { hasServerPermission, allowedZoneCategories } from "@/lib/permissions-server";
import { compressImage } from "@/lib/compress-image";
import { uploadToR2 } from "@/lib/r2";

// Admins, ou comptes ayant la permission « Gérer la carte des zones réservées ».
async function canEdit(session: unknown) {
  const user = (session as { user?: { id?: string; role?: string } } | null)?.user;
  if (!user) return false;
  return hasServerPermission(user.id, user.role, "zonesCarte");
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const zones = await prisma.reservedZone.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json(zones);
}

async function savePhoto(file: File): Promise<string> {
  const { buffer, ext } = await compressImage(Buffer.from(await file.arrayBuffer()));
  const fileName = `${Date.now()}-${Math.round(Math.random() * 1e6)}.${ext}`;
  return uploadToR2(`zones/${fileName}`, buffer);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!session?.user || !(await canEdit(session))) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const formData = await req.formData();
  const name = formData.get("name")?.toString().trim();
  const categoryId = formData.get("categoryId")?.toString();
  const geometry = formData.get("geometry")?.toString();
  const photo = formData.get("photo");

  if (!name || !categoryId || !geometry) {
    return NextResponse.json({ error: "Nom, catégorie et géométrie requis." }, { status: 400 });
  }

  // Catégories autorisées pour ce compte (permission « Gérer la carte »).
  const allowed = await allowedZoneCategories(userId, (session.user as { role?: string }).role);
  if (allowed && !allowed.includes(categoryId)) {
    return NextResponse.json({ error: "Tu n'as pas le droit de créer des zones dans cette catégorie." }, { status: 403 });
  }

  let photoUrl: string | null = null;
  if (photo instanceof File && photo.size > 0) {
    photoUrl = await savePhoto(photo);
  }

  const zone = await prisma.reservedZone.create({
    data: { name, categoryId, geometry, photoUrl, createdById: userId ?? null },
  });

  // Journal d'activité.
  const cat = await prisma.reservedZoneCategory.findUnique({ where: { id: categoryId }, select: { name: true } });
  await logActivity({
    actorId: userId ?? null,
    actorName: session.user.name ?? "?",
    action: "CREATE",
    entityType: "Carte des zones",
    entityId: zone.id,
    summary: `${session.user.name ?? "?"} a ajouté la zone « ${name} » sur la carte (${cat?.name ?? categoryId})${photoUrl ? ", avec photo" : ""}`,
  });

  return NextResponse.json(zone, { status: 201 });
}
