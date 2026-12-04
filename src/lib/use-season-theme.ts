"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import {
  THEME_KEY,
  THEME_MODE_KEY,
  THEME_EVENT,
  parseMode,
  parseTheme,
  parseIntensity,
  type SeasonMode,
  type SeasonTheme,
  type SeasonIntensity,
} from "@/lib/theme-settings";

type Loaded = { theme: SeasonTheme; mode: SeasonMode; site: boolean; intensity: SeasonIntensity; frozen: boolean; birthday: string };
const DEFAULTS = { site: false, intensity: "complet" as SeasonIntensity, frozen: false, birthday: "" };
let cache: Promise<Loaded> | null = null;
let publicCache: Promise<Loaded> | null = null;
// Pas connecté (page de connexion) : seulement le thème "pour tout le monde".
function fetchPublic(): Promise<Loaded> {
  if (!publicCache) {
    publicCache = fetch("/api/theme-public")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => ({ ...DEFAULTS, theme: parseTheme(d?.theme), mode: d?.mode === "on" ? ("on" as SeasonMode) : ("off" as SeasonMode) }))
      .catch(() => ({ ...DEFAULTS, theme: "noel" as SeasonTheme, mode: "off" as SeasonMode }));
  }
  return publicCache;
}
function fetchState(): Promise<Loaded> {
  if (!cache) {
    cache = Promise.all([
      fetch(`/api/app-settings/${THEME_KEY}`).then((r) => (r.ok ? r.json() : null)),
      fetch(`/api/app-settings/${THEME_MODE_KEY}`).then((r) => (r.ok ? r.json() : null)),
      fetch(`/api/my-theme-colors`).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([t, m, c]) => ({
        theme: parseTheme(t?.value),
        mode: parseMode(m?.value),
        site: c?.value === "site",
        intensity: parseIntensity(c?.intensity),
        frozen: c?.frozen === true,
        birthday: typeof c?.birthday === "string" ? c.birthday : "",
      }))
      .catch(() => ({ ...DEFAULTS, theme: "noel" as SeasonTheme, mode: "off" as SeasonMode }));
  }
  return cache;
}
if (typeof window !== "undefined") window.addEventListener(THEME_EVENT, () => (cache = null));


// Date du jour "MM-JJ" (heure locale), mise à jour à minuit.
function todayKey() {
  const d = new Date();
  return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function useToday() {
  const [t, setT] = useState(todayKey);
  useEffect(() => {
    const id = setInterval(() => setT(todayKey()), 60000);
    return () => clearInterval(id);
  }, []);
  return t;
}
function isBirthdayToday(birthday: string, today: string) {
  if (!birthday) return false;
  if (birthday === today) return true;
  // Né un 29 février : fêté le 28 les années non bissextiles.
  const y = new Date().getFullYear();
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  return birthday === "02-29" && !leap && today === "02-28";
}

// État du thème saisonnier pour l'utilisateur connecté : quel thème, s'il
// est visible pour lui (selon le mode et son rôle) et ses réglages perso
// (couleurs, intensité, animations figées). Par défaut : complet et classique.
export function useSeasonTheme() {
  const { data: session, status } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const isAdmin = role === "ADMIN" || role === "SUPER_ADMIN";
  const [theme, setTheme] = useState<SeasonTheme>("noel");
  const [mode, setMode] = useState<SeasonMode>("off");
  const [site, setSite] = useState(false);
  const [intensity, setIntensity] = useState<SeasonIntensity>("complet");
  const [frozen, setFrozen] = useState(false);
  const [birthday, setBirthday] = useState("");
  const today = useToday();
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (status === "loading") return;
    const authed = status === "authenticated";
    let alive = true;
    const load = () => {
      // laisse le cache se vider d'abord (même événement)
      setTimeout(() => {
        (authed ? fetchState() : fetchPublic()).then((s) => {
          if (!alive) return;
          setTheme(s.theme);
          setMode(s.mode);
          setSite(s.site);
          setIntensity(s.intensity);
          setFrozen(s.frozen);
          setBirthday(s.birthday);
          setLoaded(true);
        });
      }, 0);
    };
    load();
    window.addEventListener(THEME_EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(THEME_EVENT, load);
    };
  }, [status]);

  // active : le thème est allumé pour cet agent. visible : il ne l'a pas masqué.
  // Jour d'anniversaire de l'agent : thème Anniversaire rien que pour lui, toute
  // la journée, même si aucun thème n'est allumé pour le reste de l'agence.
  const isBirthday = status === "authenticated" && isBirthdayToday(birthday, today);
  const firstName = (session?.user?.name ?? "").split(" ")[0] ?? "";
  const shownTheme: SeasonTheme = isBirthday ? "anniv" : theme;
  const active = isBirthday || mode === "on" || (mode === "admins" && isAdmin);
  const visible = active && intensity !== "masque";
  return {
    theme: shownTheme,
    mode,
    site,
    active,
    visible,
    light: intensity === "leger",
    intensity,
    frozen,
    isAdmin,
    loaded,
    isBirthday,
    birthdayName: isBirthday ? firstName : "",
  };
}
