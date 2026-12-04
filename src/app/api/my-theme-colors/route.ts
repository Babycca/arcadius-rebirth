import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Préférences personnelles de chaque agent pour les thèmes saisonniers :
// - couleurs : "classique" (par défaut) ou "site" (sa couleur d'accent)
// - intensité : "complet" (par défaut), "leger" ou "masque"
// - animations figées : "oui" / "non" (par défaut)
async function userId() {
  const session = await getServerSession(authOptions);
  return (session?.user as { id?: string } | undefined)?.id ?? null;
}
const keys = (id: string) => ({
  colors: `theme-couleurs:${id}`,
  intensity: `theme-intensite:${id}`,
  frozen: `theme-fige:${id}`,
  birthday: `theme-anniv:${id}`,
});

export async function GET() {
  const id = await userId();
  if (!id) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const k = keys(id);
  const rows = await prisma.appSetting.findMany({ where: { key: { in: [k.colors, k.intensity, k.frozen, k.birthday] } } });
  const get = (key: string) => rows.find((r) => r.key === key)?.value;
  const intensity = get(k.intensity);
  return NextResponse.json({
    value: get(k.colors) === "site" ? "site" : "classique",
    intensity: intensity === "leger" || intensity === "masque" ? intensity : "complet",
    frozen: get(k.frozen) === "oui",
    birthday: get(k.birthday) ?? "", // "MM-JJ", réglé par un admin
  });
}

export async function PATCH(req: NextRequest) {
  const id = await userId();
  if (!id) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const k = keys(id);
  const save = (key: string, value: string) =>
    prisma.appSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  const jobs = [];
  if (body && "value" in body) jobs.push(save(k.colors, body.value === "site" ? "site" : "classique"));
  if (body && "intensity" in body)
    jobs.push(save(k.intensity, body.intensity === "leger" || body.intensity === "masque" ? body.intensity : "complet"));
  if (body && "frozen" in body) jobs.push(save(k.frozen, body.frozen ? "oui" : "non"));
  await Promise.all(jobs);
  return NextResponse.json({ ok: true });
}
