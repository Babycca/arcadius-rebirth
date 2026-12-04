import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Anniversaires des agents (Administration › Thèmes) : le jour J, l'agent voit
// automatiquement le thème Anniversaire sur son compte, de minuit à minuit.
// Stocké par agent : AppSetting "theme-anniv:<id>" = "MM-JJ".
const PREFIX = "theme-anniv:";

async function admin() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string } | undefined)?.role;
  return !!session?.user && (role === "ADMIN" || role === "SUPER_ADMIN");
}

export async function GET() {
  if (!(await admin())) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const rows = await prisma.appSetting.findMany({ where: { key: { startsWith: PREFIX } } });
  const out: Record<string, string> = {};
  for (const r of rows) if (r.value) out[r.key.slice(PREFIX.length)] = r.value;
  return NextResponse.json(out);
}

export async function PATCH(req: NextRequest) {
  if (!(await admin())) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const agentId = typeof body?.agentId === "string" ? body.agentId : "";
  const date = typeof body?.date === "string" ? body.date : "";
  if (!agentId) return NextResponse.json({ error: "Agent manquant" }, { status: 400 });
  const key = PREFIX + agentId;
  if (!date) {
    await prisma.appSetting.deleteMany({ where: { key } });
    return NextResponse.json({ ok: true });
  }
  if (!/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(date)) return NextResponse.json({ error: "Date invalide" }, { status: 400 });
  await prisma.appSetting.upsert({ where: { key }, update: { value: date }, create: { key, value: date } });
  return NextResponse.json({ ok: true });
}
