import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { THEME_KEY, THEME_MODE_KEY, parseMode, parseTheme } from "@/lib/theme-settings";

export const dynamic = "force-dynamic"; // toujours la valeur à jour, jamais mise en cache

// Thème saisonnier visible sur la page de connexion (sans être connecté).
// On ne dévoile le thème que s'il est activé pour tout le monde.
export async function GET() {
  const rows = await prisma.appSetting.findMany({ where: { key: { in: [THEME_KEY, THEME_MODE_KEY] } } });
  const get = (k: string) => rows.find((r) => r.key === k)?.value;
  const mode = parseMode(get(THEME_MODE_KEY));
  if (mode !== "on") return NextResponse.json({ theme: "noel", mode: "off" });
  return NextResponse.json({ theme: parseTheme(get(THEME_KEY)), mode: "on" });
}
