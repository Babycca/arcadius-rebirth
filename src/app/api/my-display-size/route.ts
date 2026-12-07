import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sizeKey, parseSize } from "@/lib/display-size";

// Réglage personnel : taille d'affichage du site (design Glass).
async function userId() {
  const session = await getServerSession(authOptions);
  return (session?.user as { id?: string } | undefined)?.id ?? null;
}

export async function GET() {
  const id = await userId();
  if (!id) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const row = await prisma.appSetting.findUnique({ where: { key: sizeKey(id) } });
  return NextResponse.json({ value: parseSize(row?.value) });
}

export async function PATCH(req: NextRequest) {
  const id = await userId();
  if (!id) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const value = parseSize(body?.value);
  const key = sizeKey(id);
  await prisma.appSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  return NextResponse.json({ value });
}
