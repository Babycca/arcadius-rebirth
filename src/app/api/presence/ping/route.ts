import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const [, mine, all] = await Promise.all([
    prisma.agent.update({ where: { id: userId }, data: { lastSeenAt: new Date() } }),
    prisma.appSetting.findUnique({ where: { key: `force-reload:${userId}` } }),
    prisma.appSetting.findUnique({ where: { key: "force-reload:all" } }),
  ]);
  // Marqueurs posés par un admin ("Actualiser à distance") : si l'un change
  // pendant que la page est ouverte, elle se recharge toute seule.
  return NextResponse.json({ ok: true, reload: `${mine?.value ?? ""}|${all?.value ?? ""}` });
}
