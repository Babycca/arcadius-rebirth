"use client";

import { frameHtml } from "@/lib/theme-deco";
import { useSeasonTheme } from "@/lib/use-season-theme";

// Cadre décoré autour de la photo de profil, selon le thème actif. À placer
// dans un conteneur "relative" (sans overflow caché) qui entoure l'avatar rond.
export default function ThemeAvatarFrame() {
  const { theme, visible } = useSeasonTheme();
  if (!visible) return null;
  return <span aria-hidden="true" className="pointer-events-none" dangerouslySetInnerHTML={{ __html: frameHtml(theme) }} />;
}
