import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { designPersoKey, parsePersoDesign } from "@/lib/design-settings";

// Réglage personnel : garder l'ancien design (OG) pour son compte seulement.
async function userId() {
  const session = await getServerSession(authOptions);
  return (session?.user as { id?: string } | undefined)?.id ?? null;
}

export async function GET() {
  const id = await userId();
  if (!id) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const row = await prisma.appSetting.findUnique({ where: { key: designPersoKey(id) } });
  return NextResponse.json({ value: parsePersoDesign(row?.value) });
}

export async function PATCH(req: NextRequest) {
  const id = await userId();
  if (!id) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const value = parsePersoDesign(body?.value);
  const key = designPersoKey(id);
  await prisma.appSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  return NextResponse.json({ value });
}
