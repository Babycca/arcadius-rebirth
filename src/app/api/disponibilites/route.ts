import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasServerPermission } from "@/lib/permissions-server";
import { logActivity } from "@/lib/audit-log";
import { HIDDEN_FROM_AGENT_LISTS_WHERE } from "@/lib/agent-filters";
import { dispoKey, parseDispo, DISPO_DAYS, fmtMin } from "@/lib/disponibilites";

// GET : le planning de toute l'équipe (visible par tous les agents connectés),
// avec les absences en cours (sans le motif, qui reste privé).
export async function GET() {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; role?: string } | undefined;
  if (!user?.id) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const now = new Date();
  const [agents, canEdit] = await Promise.all([
    prisma.agent.findMany({
      where: { ...HIDDEN_FROM_AGENT_LISTS_WHERE, active: true },
      select: { id: true, firstName: true, lastName: true, avatarUrl: true, grade: true, lastSeenAt: true },
      // Même ordre que la liste des agents de l'Administration.
      orderBy: [{ order: "asc" }, { firstName: "asc" }],
    }),
    hasServerPermission(user.id, user.role, "disponibilites"),
  ]);
  const ids = agents.map((a) => a.id);
  const [rows, absences, presence] = await Promise.all([
    prisma.appSetting.findMany({ where: { key: { in: ids.map(dispoKey) } } }),
    // Absence « en cours » : commencée, et pas terminée (jour de fin inclus).
    prisma.absence.findMany({
      where: { agentId: { in: ids }, startDate: { lte: now }, endDate: { gte: new Date(now.getTime() - 24 * 3600 * 1000) } },
      orderBy: { endDate: "desc" },
    }),
    // Présence sur le site (même source que la liste « En ligne ») : la page
    // de chacun, avec « #idle » s'il est inactif.
    prisma.appSetting.findMany({ where: { key: { in: ids.map((id) => `presence-page:${id}`) } } }),
  ]);
  const idleBy = new Set(presence.filter((p) => p.value.endsWith("#idle")).map((p) => p.key.slice("presence-page:".length)));
  const ONLINE_MS = 5 * 60 * 1000;
  const dispoBy = new Map(rows.map((r) => [r.key.slice("dispo:".length), parseDispo(r.value)]));
  // Mise à jour unique des anciennes fiches (journée 00h–24h) vers le
  // nouveau format (journée 07h–07h) : elles sont réenregistrées converties.
  const old = rows.filter((r) => !r.value.includes('"v":2'));
  if (old.length) {
    await Promise.all(
      old.map((r) =>
        prisma.appSetting.update({
          where: { key: r.key },
          data: { value: JSON.stringify(dispoBy.get(r.key.slice("dispo:".length))) },
        })
      )
    ).catch(() => {});
  }
  const absentUntil = new Map<string, string>();
  for (const a of absences) {
    const end = new Date(a.endDate);
    end.setHours(23, 59, 59, 999);
    if (end >= now && !absentUntil.has(a.agentId)) absentUntil.set(a.agentId, a.endDate.toISOString());
  }

  return NextResponse.json({
    me: user.id,
    canEdit,
    agents: agents.map((a) => {
      const d = dispoBy.get(a.id) ?? { slots: [], note: "" };
      return {
        id: a.id,
        name: `${a.firstName} ${a.lastName}`,
        avatarUrl: a.avatarUrl,
        grade: a.grade,
        slots: d.slots,
        note: d.note,
        absentUntil: absentUntil.get(a.id) ?? null,
        // Sur le site en ce moment ? "on" = actif, "idle" = inactif (zZz), "off" = pas connecté.
        online:
          a.lastSeenAt && now.getTime() - a.lastSeenAt.getTime() < ONLINE_MS ? (idleBy.has(a.id) ? "idle" : "on") : "off",
      };
    }),
  });
}

// PATCH : remplir les horaires d'un agent — réservé aux admins et aux
// comptes ayant la permission « Gérer les disponibilités ».
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; name?: string; role?: string } | undefined;
  if (!user?.id || !(await hasServerPermission(user.id, user.role, "disponibilites")))
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const agentId = typeof body?.agentId === "string" ? body.agentId : null;
  if (!agentId) return NextResponse.json({ error: "Agent manquant" }, { status: 400 });
  const agent = await prisma.agent.findUnique({ where: { id: agentId }, select: { firstName: true, lastName: true } });
  if (!agent) return NextResponse.json({ error: "Agent introuvable" }, { status: 404 });

  const dispo = parseDispo({ v: 2, slots: body?.slots, note: body?.note });
  const key = dispoKey(agentId);
  const value = JSON.stringify(dispo);
  await prisma.appSetting.upsert({ where: { key }, update: { value }, create: { key, value } });

  const summaryDays = DISPO_DAYS.map((d, i) => {
    const s = dispo.slots.filter((x) => x[0] === i);
    return s.length ? `${d.slice(0, 3)} ${s.map(([, a, b]) => `${fmtMin(a)}-${fmtMin(b)}`).join("+")}` : null;
  })
    .filter(Boolean)
    .join(", ");
  await logActivity({
    actorId: user.id,
    actorName: user.name ?? "?",
    action: "UPDATE",
    entityType: "Disponibilités",
    entityId: agentId,
    summary: `${user.name ?? "?"} a modifié les horaires de ${agent.firstName} ${agent.lastName} : ${summaryDays || "aucun"}`,
  });

  return NextResponse.json(dispo);
}
