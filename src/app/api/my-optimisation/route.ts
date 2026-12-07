import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { optiKey, parseOpti } from "@/lib/optimisation";

// Réglage personnel : niveau d'optimisation de l'affichage du site.
async function userId() {
  const session = await getServerSession(authOptions);
  return (session?.user as { id?: string } | undefined)?.id ?? null;
}

export async function GET() {
  const id = await userId();
  if (!id) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const row = await prisma.appSetting.findUnique({ where: { key: optiKey(id) } });
  return NextResponse.json({ value: parseOpti(row?.value) });
}

export async function PATCH(req: NextRequest) {
  const id = await userId();
  if (!id) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const value = parseOpti(body?.value);
  const key = optiKey(id);
  await prisma.appSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  return NextResponse.json({ value });
}
