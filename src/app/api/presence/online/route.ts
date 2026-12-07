import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { HIDDEN_FROM_AGENT_LISTS_WHERE } from "@/lib/agent-filters";
import { isAdminRole } from "@/lib/permissions";
import { NAV_PAGES } from "@/lib/nav-pages";

// Nom lisible d'une page à partir de son adresse (la plus précise qui correspond).
function pageLabel(path: string) {
  const match = [...NAV_PAGES].sort((a, b) => b.href.length - a.href.length).find((p) => path === p.href || path.startsWith(p.href + "/"));
  return match?.label ?? null;
}

const ONLINE_THRESHOLD_MS = 5 * 60 * 1000; // ping toutes les 2 min, donc marge

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const since = new Date(Date.now() - ONLINE_THRESHOLD_MS);
  const agents = await prisma.agent.findMany({
    where: { ...HIDDEN_FROM_AGENT_LISTS_WHERE, lastSeenAt: { gte: since } },
    select: { id: true, firstName: true, lastName: true, avatarUrl: true, grade: true },
    orderBy: { firstName: "asc" },
  });

  // Inactif : visible par tout le monde (point jaune + zZz).
  // Page de chacun : envoyée seulement aux admins.
  const admin = isAdminRole((session.user as { role?: string }).role);
  const pages: Record<string, string | null> = {};
  const idle: Record<string, boolean> = {};
  if (agents.length) {
    const rows = await prisma.appSetting.findMany({ where: { key: { in: agents.map((a) => `presence-page:${a.id}`) } } });
    for (const r of rows) {
      const id = r.key.slice("presence-page:".length);
      const isIdle = r.value.endsWith("#idle");
      idle[id] = isIdle;
      const path = isIdle ? r.value.slice(0, -"#idle".length) : r.value;
      // Page hors du menu (ex. une fiche) : on montre au moins son adresse.
      pages[id] = pageLabel(path) ?? (path || null);
    }
  }

  return NextResponse.json(
    agents.map((a) => ({
      id: a.id,
      name: `${a.firstName} ${a.lastName}`,
      avatarUrl: a.avatarUrl,
      grade: a.grade,
      idle: idle[a.id] ?? false,
      ...(admin ? { page: pages[a.id] ?? null } : {}),
    }))
  );
}
