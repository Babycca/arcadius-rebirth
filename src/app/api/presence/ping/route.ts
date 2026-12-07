import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  // Page où se trouve l'agent (visible seulement par les admins dans la liste "En ligne").
  const body = await req.json().catch(() => null);
  const path = typeof body?.path === "string" ? body.path.slice(0, 120) : null;
  // Inactif (pas de souris/clavier depuis 5 min, ou onglet caché) : noté avec la page.
  const idle = body?.idle === true;
  const pageKey = `presence-page:${userId}`;
  const [, mine, all] = await Promise.all([
    prisma.agent.update({ where: { id: userId }, data: { lastSeenAt: new Date() } }),
    prisma.appSetting.findUnique({ where: { key: `force-reload:${userId}` } }),
    prisma.appSetting.findUnique({ where: { key: "force-reload:all" } }),
    path
      ? prisma.appSetting.upsert({
          where: { key: pageKey },
          update: { value: idle ? `${path}#idle` : path },
          create: { key: pageKey, value: idle ? `${path}#idle` : path },
        })
      : Promise.resolve(null),
  ]);
  // Marqueurs posés par un admin ("Actualiser à distance") : si l'un change
  // pendant que la page est ouverte, elle se recharge toute seule.
  return NextResponse.json({ ok: true, reload: `${mine?.value ?? ""}|${all?.value ?? ""}` });
}
