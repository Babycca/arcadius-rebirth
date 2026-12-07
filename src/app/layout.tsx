import type { Metadata } from "next";
import { Geist, Geist_Mono, Syne } from "next/font/google";
import { getServerSession } from "next-auth";
import "./globals.css";
import AuthProvider from "@/components/AuthProvider";
import ThemeAccent from "@/components/ThemeAccent";
import BackgroundScene from "@/components/BackgroundScene";
import PresenceTracker from "@/components/PresenceTracker";
import SeasonalTheme from "@/components/SeasonalTheme";
import { DialogProvider } from "@/components/DialogProvider";
import { ToastProvider } from "@/components/ToastProvider";
import { authOptions } from "@/lib/auth";
import { paletteFromAccent, logoFilter } from "@/lib/theme-colors";
import { prisma } from "@/lib/prisma";
import { DESIGN_KEY, DESIGN_MODE_KEY, parseDesign, parseDesignMode, glassActive, designPersoKey, parsePersoDesign } from "@/lib/design-settings";
import GlassEffects from "@/components/GlassEffects";
import GlassActions from "@/components/GlassActions";
import { optiKey, parseOpti, optiClass as optiClassFor } from "@/lib/optimisation";
import { sizeKey, parseSize, SIZE_ZOOM } from "@/lib/display-size";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const syne = Syne({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Arcadius",
  description: "Arcadius — agence immobilière",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Couleur d'accent injectée directement dans le HTML rendu côté serveur —
  // dépend du compte réellement connecté pour cette requête, donc plus
  // fiable qu'un script client (localStorage pouvait rester sur la couleur
  // d'un compte précédent le temps que la session se recharge, provoquant
  // un flash de couleur visible à chaque rafraîchissement/changement de compte).
  const session = await getServerSession(authOptions);
  const accentColor = (session?.user as { accentColor?: string | null } | undefined)?.accentColor;
  const palette = accentColor ? paletteFromAccent(accentColor) : null;
  const logoFilterValue = accentColor ? logoFilter(accentColor) : "none";

  // Design du site (OG / Glass) décidé côté serveur : pas de « flash » de
  // l'ancien design au chargement. Une seule petite requête par chargement.
  // Même requête : niveau d'optimisation choisi par l'agent dans son profil.
  let glass = false;
  let glassAvail = false;
  let opti = "aucune";
  let zoom = SIZE_ZOOM.normale;
  if (session?.user) {
    const { role, id } = session.user as { role?: string; id?: string };
    const keys = [DESIGN_KEY, DESIGN_MODE_KEY, ...(id ? [optiKey(id), sizeKey(id), designPersoKey(id)] : [])];
    const rows = await prisma.appSetting.findMany({ where: { key: { in: keys } } }).catch(() => []);
    const get = (k: string) => rows.find((r) => r.key === k)?.value;
    glassAvail = glassActive(parseDesign(get(DESIGN_KEY)), parseDesignMode(get(DESIGN_MODE_KEY)), role === "ADMIN" || role === "SUPER_ADMIN");
    // L'agent peut garder l'ancien design pour lui seul (Mon profil).
    glass = glassAvail && (!id || parsePersoDesign(get(designPersoKey(id))) === "glass");
    if (id) opti = parseOpti(get(optiKey(id)));
    if (id) zoom = SIZE_ZOOM[parseSize(get(sizeKey(id)))];
  }
  const optiCls = optiClassFor(parseOpti(opti));
  const optiClass = optiCls ? ` ${optiCls}` : "";

  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} ${syne.variable} h-full antialiased dark${glass ? " dglass" : ""}${optiClass}`}
      style={{ "--dg-zoom": String(zoom) } as import("react").CSSProperties}
      data-dg-avail={glassAvail ? "1" : undefined}
    >
      <head>
        {/* Police des titres du design Glass (chargée par le navigateur, pas pendant la construction du site). */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Unbounded:wght@500;600&display=swap" />
      </head>
      <body className="min-h-full flex flex-col">
        {palette && (
          <style
            dangerouslySetInnerHTML={{
              __html: `:root{--brand-400:${palette[400]};--brand-500:${palette[500]};--brand-600:${palette[600]};--brand-glow:${palette.glow};--bg-elevated:${palette.bgElevated};--bg-elevated-2:${palette.bgElevated2};--dg-bg:${palette.dgBg};--dg-aur2:${palette.dgAur2};--logo-filter:${logoFilterValue};--brand-ink:${palette.ink};}`,
            }}
          />
        )}
        <div className="ambient-bg" />
        <AuthProvider>
          <ThemeAccent />
          <BackgroundScene />
          <PresenceTracker />
          <GlassEffects />
          <GlassActions />
          <SeasonalTheme />
          <DialogProvider>
            <ToastProvider>{children}</ToastProvider>
          </DialogProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
