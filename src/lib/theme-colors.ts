// Dérive une palette (400/500/600 + glow) en RGB "r g b" à partir d'une
// couleur hex d'accent, pour l'injecter dans les variables CSS --brand-*.
// Travaille en HSL (pas en mélange RGB vers le noir/blanc) pour que la teinte
// foncée reste harmonieuse avec la teinte claire quelle que soit la couleur
// choisie (un mélange RGB vers le noir donne des résultats ternes/boueux sur
// le jaune, le vert... un décalage de luminosité en HSL garde la même teinte).

function hexToRgb(hex: string): [number, number, number] | null {
  const m = hex.replace("#", "").match(/^([0-9a-f]{6})$/i);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  const d = max - min;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case r:
        h = ((g - b) / d) % 6;
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
    }
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

// Ramène une couleur choisie dans une plage lisible sur le fond sombre, en
// gardant son "intensité" : un rose poudré reste poudré (pas rose fluo), un
// bleu presque blanc reste un bleu très clair, le noir devient gris foncé.
// Les couleurs claires sont permises : les boutons passent alors en texte
// foncé (--brand-ink) pour rester lisibles. On conserve la chroma (écart
// entre la composante la plus forte et la plus faible) plutôt que la
// saturation HSL, qui grimpe à 100 % pour les couleurs très claires.
function usableHsl(rgb: [number, number, number]) {
  const [h, s, rawL] = rgbToHsl(...rgb);
  const chroma = s * (1 - Math.abs(2 * rawL - 1));
  const l = Math.min(0.82, Math.max(0.38, rawL));
  const room = 1 - Math.abs(2 * l - 1);
  // Jamais plus saturé que la couleur choisie : seules les couleurs pâles sont adoucies.
  const sat = l === rawL ? s : Math.min(s, (chroma * 2.2) / room);
  return { h, s: sat, l, grey: chroma < 0.025, chroma, s0: s, rawL };
}

// Teinte/saturation/luminosité dominantes (bleu) du logo source — sert de
// référence pour calculer le filtre CSS nécessaire pour l'accorder à la
// couleur choisie.
const LOGO_BASE_HUE = 217;
const LOGO_BASE_SAT = 0.91;
const LOGO_BASE_LIGHT = 0.6;

export function logoHueRotationDeg(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const [h] = rgbToHsl(...rgb);
  return Math.round(((h - LOGO_BASE_HUE + 360) % 360));
}

// hue-rotate() seul ne fait que tourner la teinte : une couleur perso très
// claire (presque blanche) ou très sombre ne peut jamais "suivre" le logo
// avec la rotation seule, puisqu'elle garde la saturation/luminosité
// d'origine du logo. saturate()/brightness() comblent cet écart.
// Ambiance (cartes, immeuble du fond, fond de page, aurore) : même calcul que
// l'aperçu « design 2027 ». Elle part de la version « profonde » des couleurs
// claires (rose très pâle → vieux rose), sinon de la couleur elle-même.
function ambiance(rgb: [number, number, number]) {
  const [h0, s0, rawL] = rgbToHsl(...rgb);
  const c0 = s0 * (1 - Math.abs(2 * rawL - 1));
  const grey0 = c0 < 0.025;
  const ds = Math.min(s0, 0.45, c0 * 4);
  const src: [number, number, number] = rawL > 0.7 && !grey0 ? hslToRgb(h0, ds, 0.68) : rgb;
  const [h, sat, l] = rgbToHsl(...src);
  const chroma = sat * (1 - Math.abs(2 * l - 1));
  const neutral = chroma < 0.06;
  const bs = Math.min(0.3, Math.max(0.04, chroma * 1.4));
  const rad = (d: number) => (d * Math.PI) / 180;
  return {
    neutral,
    bgElevated: neutral ? [18, 18, 22] : hslToRgb(h, bs, 0.09),
    bgElevated2: neutral ? [30, 30, 34] : hslToRgb(h, bs, 0.13),
    bg: neutral
      ? [9, 9, 11]
      : [Math.round(9 + Math.cos(rad(h)) * 3), Math.round(7 + Math.sin(rad(h - 120)) * 2), Math.round(13 + Math.sin(rad(h)) * 3)],
    aur2: neutral
      ? "rgb(150 150 165 / .22)"
      : `hsl(${Math.round((h + 348) % 360)} ${Math.round(Math.min(70, sat * 100))}% 55% / .3)`,
    towerFilter: neutral
      ? "grayscale(1)"
      : `hue-rotate(${Math.round((h - LOGO_BASE_HUE + 360) % 360)}deg) saturate(${Math.max(0.35, Math.min(1.1, sat)).toFixed(2)})`,
  };
}

export function logoFilter(hex: string): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return "none";
  return ambiance(rgb).towerFilter;
}

export function paletteFromAccent(hex: string) {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  // Une couleur perso presque blanche (ou presque noire) rendait le site
  // illisible : texte blanc sur bouton blanc, titres en dégradé invisibles…
  const { h, s, l, grey, chroma, s0, rawL } = usableHsl(rgb);
  const base = hslToRgb(h, s, l);

  const clamp = (v: number) => Math.min(0.92, Math.max(0.08, v));
  const lighter = hslToRgb(h, s, clamp(l + 0.14));
  // Couleur claire (rose très pâle, bleu glacier…) : ses teintes secondaires
  // (dégradés des boutons, halos, aurore) prennent une version plus profonde
  // de la même couleur — rose très pâle → vieux rose — au lieu de virer au gris.
  const ds = Math.min(s0, 0.45, chroma * 4);
  const deep = rawL > 0.7 && !grey ? hslToRgb(h, ds, 0.68) : null;
  const darker = rawL > 0.7 && !grey ? hslToRgb(h, ds, 0.56) : hslToRgb(h, s, clamp(l - 0.16));

  // Fonds des panneaux "glass"/"glass-strong" : même teinte que l'accent,
  // mais très sombre et peu saturée, pour que les fenêtres/cartes suivent
  // la couleur choisie au lieu de garder un violet fixe.
  // Fonds des cartes : teintés à proportion de la "force" de la couleur. Une
  // couleur pâle (rose très clair, bleu glacier…) donne des fonds presque
  // neutres au lieu d'un bordeaux ou d'un marine soutenu ; sans teinte → gris.
  // Cartes, fond de page, aurore : même ambiance que l'aperçu.
  const amb = ambiance(rgb);
  const bgElevated = amb.bgElevated;
  const bgElevated2 = amb.bgElevated2;

  return {
    400: lighter.join(" "),
    500: base.join(" "),
    600: darker.join(" "),
    glow: (deep ?? base).join(" "),
    bgElevated: bgElevated.join(" "),
    bgElevated2: bgElevated2.join(" "),
    // Design Glass : fond de page légèrement teinté et seconde lueur de l'aurore.
    dgBg: amb.bg.join(" "),
    dgAur2: amb.aur2,
    // Texte posé sur un bouton de la couleur d'accent : foncé si l'accent est clair.
    ink: l > 0.7 ? "26 20 32" : "255 255 255",
  };
}
