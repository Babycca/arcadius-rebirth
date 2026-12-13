import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { realPrisma } from "@/lib/prisma";
import { clearSimulationAgent, resetSimulationFromProduction, readSimAccounts } from "@/lib/simulation";

// Remise à zéro de la simulation (Patron, depuis le vrai site seulement) :
// { scope: "account", id } → efface les tests d'un compte ;
// { scope: "all" }         → recopie toute la simulation depuis le vrai site.
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; sim?: boolean } | undefined;
  if (!user?.id || user.sim) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const me = await realPrisma.agent.findUnique({ where: { id: user.id }, select: { grade: true } });
  if (me?.grade !== "Patron") return NextResponse.json({ error: "Accès refusé" }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (body?.scope === "account") {
    const id = String(body?.id ?? "");
    if (!(await readSimAccounts()).some((a) => a.id === id))
      return NextResponse.json({ error: "Accès introuvable" }, { status: 404 });
    const count = await clearSimulationAgent(id, false);
    return NextResponse.json({ ok: true, count });
  }
  if (body?.scope === "all") {
    const r = await resetSimulationFromProduction();
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Action inconnue" }, { status: 400 });
}
