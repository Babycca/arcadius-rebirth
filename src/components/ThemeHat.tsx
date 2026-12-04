"use client";

import { hatHtml } from "@/lib/theme-deco";
import { useSeasonTheme } from "@/lib/use-season-theme";

// Bonnet de Noël, oreilles de lapin ou chapeau de sorcière sur le logo,
// selon le thème saisonnier actif.
export default function ThemeHat() {
  const { theme, visible } = useSeasonTheme();
  if (!visible) return null;
  return <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: hatHtml(theme) }} />;
}
