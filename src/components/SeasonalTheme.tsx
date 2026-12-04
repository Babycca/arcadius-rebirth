"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  capsCss,
  hoverCss,
  garlandHtml,
  ornamentHtml,
  cornerSvg,
  groundHtml,
  raysHtml,
  makeParticles,
  stepParticle,
  drawParticle,
  burst,
  grandFinale,
  themePalette,
  THEME_BASE_CSS,
} from "@/lib/theme-deco";
import { useSeasonTheme } from "@/lib/use-season-theme";
import type { SeasonTheme } from "@/lib/theme-settings";

// Thèmes saisonniers (Noël, Pâques, Halloween, Été, Nouvel An, Saint-Valentin,
// 14 juillet, Anniversaire), réglés dans Administration › Thèmes. Chaque agent
// peut passer en « léger », masquer ou figer les animations depuis son profil. Tout est décoratif (la souris passe au travers) : guirlande en haut,
// décorations suspendues, coins décorés, particules qui tombent derrière les
// panneaux, haut des cartes décoré (neige / chocolat / toiles d'araignée) avec effet
// au survol, et une scène animée en bas de page.

const CARD = "html.tdeco .card-hover";
const LOGIN = "html.tdeco .tdeco-login"; // carte de la page de connexion
const MAIN_PANEL = "html.tdeco main > .glass";
const SIDEBAR = 'html.tdeco [class*="w-72"][class*="glass"]';
const PANELS = [MAIN_PANEL, SIDEBAR];
const MENU_LINK = '[class*="w-72"][class*="glass"] a.rounded-xl';

// Petits boutons/cartes (moins de 80 px de haut, ex. raccourcis du tableau de
// bord) : le haut décoré est réduit de moitié pour ne pas passer sur le texte.
// Par défaut une carte est considérée petite (rien de gros ne s'affiche le temps
// de mesurer) ; les grandes reçoivent "tdeco-big" dès la première image.
const MINI = "html.tdeco .card-hover:not(.tdeco-big)::before";
const MINI_HOVER = "html.tdeco .card-hover:not(.tdeco-big)::after";
const OLD_THEMES: SeasonTheme[] = ["noel", "paques", "halloween"];
function miniCapsCss(theme: SeasonTheme) {
  if (theme === "ete") return "";
  // Décor du survol (coins fleuris, givre, toiles…) réduit aussi sur les petites cartes.
  const hover = OLD_THEMES.includes(theme)
    ? `${MINI_HOVER}{background-size:30px 30px,30px 30px,100% 100%!important}`
    : `${MINI_HOVER}{background-size:30px 30px,100% 100%,100% 100%!important}`;
  if (theme === "halloween") return `${MINI}{height:30px!important;background-size:30px 30px!important}${hover}`;
  return `${MINI}{height:16px!important;background-size:280px 20px!important}${hover}`;
}

function themeCss(theme: SeasonTheme) {
  const glow = {
    noel: "rgba(200,228,255,.28)",
    paques: "rgba(249,168,212,.3)",
    halloween: "rgba(255,138,31,.3)",
    ete: "rgba(255,200,80,.3)",
    nouvelan: "rgba(242,210,122,.3)",
    valentin: "rgba(255,143,171,.32)",
    juillet: "rgba(120,150,240,.32)",
    anniv: "rgba(255,107,154,.3)",
  }[theme];
  return `
html.tdeco body{position:relative}
${[CARD, MAIN_PANEL].join(",")}{position:relative}
@media (min-width:768px){${SIDEBAR}{position:relative}}
html[data-tdeco="noel"] .tdeco-logo{margin-top:10px}
html[data-tdeco="ete"] .tdeco-logo{margin-top:12px}
html[data-tdeco="halloween"] .tdeco-logo{margin-top:22px}
html[data-tdeco="paques"] .tdeco-logo{margin-top:30px}
html[data-tdeco="nouvelan"] .tdeco-logo{margin-top:20px}
html[data-tdeco="valentin"] .tdeco-logo{margin-top:22px}
html[data-tdeco="juillet"] .tdeco-logo{margin-top:14px}
html[data-tdeco="anniv"] .tdeco-logo{margin-top:28px}
html.tdeco-still [class*="tdeco"],html.tdeco-still [class*="tdeco"] *{animation-play-state:paused!important}
@media (max-width:767px){.tdeco-orn{display:none}.tdeco-corner svg{width:110px;height:110px}}
${capsCss(theme, [CARD, LOGIN, ...PANELS])}
${miniCapsCss(theme)}
${hoverCss(theme, [CARD, LOGIN])}
html.tdeco ${MENU_LINK}:hover{box-shadow:0 0 16px ${glow}!important}
.tdeco-garland{position:fixed;left:0;right:0;top:0;height:40px;z-index:60;pointer-events:none;overflow:hidden}
.tdeco-orn{position:fixed;z-index:60}
html.tdeco .tdeco-front{position:relative;z-index:65}
.tdeco-canvas{position:fixed;inset:0;z-index:-10;pointer-events:none}
.tdeco-corner{position:fixed;z-index:57;pointer-events:none;line-height:0}
.tdeco-ground{position:fixed;left:0;right:0;bottom:0;height:260px;z-index:58;pointer-events:none;overflow:hidden}
html.tdeco body:has(.tdeco-ground){padding-bottom:64px}
${THEME_BASE_CSS}`;
}

function Garland({ theme, colors, word }: { theme: SeasonTheme; colors: string[]; word: string }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const update = () => setWidth(document.documentElement.clientWidth);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  const html = useMemo(() => (width ? garlandHtml(theme, width, { lights: colors, word }) : ""), [theme, width, colors, word]);
  return <div className="tdeco-garland" aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
}

function Particles({ theme, frozen }: { theme: SeasonTheme; frozen: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    // Pas de test "réduire les animations" de Windows/Mac : chaque agent a son
    // propre bouton « Figées » dans son profil.
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let w = 0;
    let h = 0;
    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    const parts = makeParticles(theme, Math.min(90, Math.round(w / 18)), w, h);
    let raf = 0;
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        if (!frozen) stepParticle(p, w, h);
        drawParticle(ctx, p, 0.8);
      }
      if (!frozen) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [theme, frozen]);
  return <canvas ref={ref} className="tdeco-canvas" aria-hidden="true" />;
}

const CORNERS = [
  { pos: { left: 0, top: 0 }, flip: "none", size: 190 },
  { pos: { right: 0, top: 0 }, flip: "scale(-1,1)", size: 190 },
  { pos: { left: 0, bottom: 0 }, flip: "scale(1,-1)", size: 170 },
  { pos: { right: 0, bottom: 0 }, flip: "scale(-1,-1)", size: 170 },
];

export default function SeasonalTheme() {
  const { theme, site, visible, light, frozen, birthdayName } = useSeasonTheme();
  const active = visible; // masqué par l'agent = comme éteint pour lui
  const full = active && !light;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("tdeco", active);
    root.classList.toggle("tdeco-still", active && frozen);
    if (active) root.dataset.tdeco = theme;
    else delete root.dataset.tdeco;
    return () => {
      root.classList.remove("tdeco", "tdeco-still");
      delete root.dataset.tdeco;
    };
  }, [active, theme, frozen]);

  // Repère les petites cartes (raccourcis, boutons) pour leur donner un haut
  // décoré plus fin. Revérifié quand la page change ou que la fenêtre bouge.
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const tag = () => {
      raf = 0;
      document.querySelectorAll<HTMLElement>(".card-hover").forEach((el) => {
        el.classList.toggle("tdeco-big", el.offsetHeight >= 80);
      });
    };
    // Revérifie à l'image suivante (quasi instantané), une seule fois par image.
    const later = () => {
      if (!raf) raf = requestAnimationFrame(tag);
    };
    tag();
    const mo = new MutationObserver(later);
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", later);
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      window.removeEventListener("resize", later);
      document.querySelectorAll(".tdeco-big").forEach((el) => el.classList.remove("tdeco-big"));
    };
  }, [active]);

  // Nouvel An : à minuit pile (1er janvier, 00h00 à 00h10), grand feu
  // d'artifice et pluie de confettis, une seule fois.
  useEffect(() => {
    if (!full || frozen || theme !== "nouvelan") return;
    const check = () => {
      const d = new Date();
      if (d.getMonth() !== 0 || d.getDate() !== 1 || d.getHours() !== 0 || d.getMinutes() >= 10) return;
      const key = `tdeco-finale-${d.getFullYear()}`;
      try {
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, "1");
      } catch {}
      grandFinale(document.body);
    };
    check();
    const t = setInterval(check, 15000);
    return () => clearInterval(t);
  }, [full, frozen, theme]);

  // Petite gerbe (neige, pétales ou gouttes) au survol des cartes et du menu.
  useEffect(() => {
    if (!full || frozen) return; // pas d'effet au survol en léger ou figé
    const last = new WeakMap<Element, number>();
    const onOver = (e: MouseEvent) => {
      const target = e.target as Element | null;
      const el = target?.closest?.(".card-hover, .tdeco-login") ?? target?.closest?.(MENU_LINK);
      if (!el) return;
      const from = e.relatedTarget as Node | null;
      if (from && el.contains(from)) return;
      const now = Date.now();
      if (now - (last.get(el) ?? 0) < 900) return;
      last.set(el, now);
      const r = el.getBoundingClientRect();
      burst(theme, document.body, r.left, r.top, r.width, "fixed", el.matches(MENU_LINK) ? 9 : 0);
    };
    document.addEventListener("mouseover", onOver);
    return () => document.removeEventListener("mouseover", onOver);
  }, [full, frozen, theme]);

  const pal = useMemo(() => themePalette(theme, site), [theme, site]);
  const css = useMemo(() => themeCss(theme), [theme]);
  // Coins animés : léger balancement, comme agités par un courant d'air.
  const corners = useMemo(
    () => CORNERS.map((c, i) => `<div class="tdeco-cornin" style="animation-delay:-${i * 1.7}s">${cornerSvg(theme, 11 + i * 7, c.size)}</div>`),
    [theme]
  );
  const ground = useMemo(() => groundHtml(theme, { name: birthdayName }), [theme, birthdayName]);

  if (!active) return null;
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <Garland theme={theme} colors={pal.lights} word={birthdayName} />
      <div className="tdeco-orn" style={{ left: 22 }} dangerouslySetInnerHTML={{ __html: ornamentHtml(theme, "left", pal) }} />
      <div
        className="tdeco-orn"
        style={{ right: 110, animationDelay: "1.3s" }}
        dangerouslySetInnerHTML={{ __html: ornamentHtml(theme, "right", pal) }}
      />
      {full && <Particles theme={theme} frozen={frozen} />}
      {full && <div dangerouslySetInnerHTML={{ __html: raysHtml(theme) }} />}
      {CORNERS.map((c, i) => (
        <div key={i} className="tdeco-corner" style={{ ...c.pos, transform: c.flip }} dangerouslySetInnerHTML={{ __html: corners[i] }} />
      ))}
      {full && <div className="tdeco-ground" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ground }} />}
    </>
  );
}
