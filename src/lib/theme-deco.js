// Décorations des thèmes saisonniers (Noël, Pâques, Halloween).
// Tout est généré ici (SVG / CSS en texte) pour être partagé par le site et
// l'aperçu. Les motifs "aléatoires" utilisent une graine fixe : ils sont
// irréguliers mais identiques d'un chargement à l'autre.

export const THEMES = ["noel", "paques", "halloween", "ete", "nouvelan", "valentin", "juillet", "anniv"];
export const THEME_LABELS = { noel: "Noël", paques: "Pâques", halloween: "Halloween", ete: "Été", nouvelan: "Nouvel An", valentin: "Saint-Valentin", juillet: "14 juillet", anniv: "Anniversaire" };

function rnd(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// ---------- Palettes ----------
const ACC = ["rgb(var(--brand-400))", "rgb(var(--brand-500))", "rgb(var(--brand-600))"];
export function themePalette(theme, site) {
  if (EXTRA[theme]) return EXTRA[theme].palette(site);
  if (theme === "ete")
    return site
      ? { lights: [ACC[0], "#ffd93d", "#4ecdc4", ACC[1], "#ffffff", ACC[2]], balls: [ACC[1], "#ffd93d", ACC[0]] }
      : { lights: ["#ff6b6b", "#ffd166", "#2ec4b6", "#ff9f43", "#fff4e0", "#4cc9f0"], balls: ["#ff9f43", "#ff6b6b", "#ffd166"] };
  if (theme === "paques")
    return site
      ? { lights: [ACC[0], "#fde68a", "#ffffff", ACC[1], "#bbf7d0", ACC[2]], balls: [ACC[1], "#fde68a", ACC[0]] }
      : { lights: ["#f9a8c9", "#fde68a", "#a7f3d0", "#bfdbfe", "#ddd6fe", "#fecaca"], balls: ["#f9a8c9", "#a7f3d0", "#c4b5fd"] };
  if (theme === "halloween")
    return site
      ? { lights: [ACC[0], "#ff8a1f", ACC[1], "#ffd15c", ACC[2], "#ff8a1f"], balls: [ACC[1], "#ff8a1f", ACC[0]] }
      : { lights: ["#ff8a1f", "#a855f7", "#84f04a", "#ffb020", "#ff5a1f", "#c084fc"], balls: ["#ff8a1f", "#a855f7", "#84f04a"] };
  return site
    ? { lights: [ACC[0], "#ffd15c", "#ffffff", ACC[1], "#ffe7a8", ACC[2]], balls: [ACC[1], "#e9b949", ACC[0]] }
    : { lights: ["#ff4d5e", "#ffd15c", "#5ee38a", "#5cc8ff", "#ffffff", "#ff8be0"], balls: ["#d8344a", "#e9b949", "#4aa3e0"] };
}

// ---------- Bord du haut des cartes (neige / chocolat / sang) ----------
function capSvg(theme, seed) {
  const r = rnd(seed);
  const W = 560;
  let shapes = "";
  if (theme === "noel") {
    let x = W;
    let d = `M0,0 H${W} V7`;
    while (x > 0) {
      const w = 12 + r() * 34;
      const depth = 3 + r() * (r() < 0.25 ? 13 : 7);
      const nx = Math.max(0, x - w);
      d += ` Q${(x + nx) / 2},${(7 + depth * 1.6).toFixed(1)} ${nx.toFixed(1)},${(6 + r() * 2).toFixed(1)}`;
      x = nx;
    }
    d += " Z";
    shapes = `<path d='${d}' fill='rgba(0,0,0,0.28)' transform='translate(0,2)'/><path d='${d}' fill='#f3f7ff'/>`;
  } else if (theme === "ete") {
    let x = W;
    let d = `M0,0 H${W} V8`;
    let foam = "";
    while (x > 0) {
      const w = 26 + r() * 30;
      const nx = Math.max(0, x - w);
      const depth = 4 + r() * 6;
      d += ` Q${(x + nx) / 2},${(8 + depth * 1.5).toFixed(1)} ${nx.toFixed(1)},${(8 + r() * 2).toFixed(1)}`;
      foam += `<path d='M${x.toFixed(1)},8 Q${((x + nx) / 2).toFixed(1)},${(8 + depth * 1.5).toFixed(1)} ${nx.toFixed(1)},8' stroke='#ffffff' stroke-opacity='.85' stroke-width='2' fill='none'/>`;
      x = nx;
    }
    d += " Z";
    shapes = `<path d='${d}' fill='rgba(0,0,0,0.25)' transform='translate(0,2)'/><path d='${d}' fill='#1fa9c4'/><rect width='${W}' height='3' fill='#7fe3f0'/>${foam}`;
  } else {
    const blood = theme === "halloween";
    const fill = blood ? "#9e0f1a" : "#6e3d22";
    const hi = blood ? "#c81e2b" : "#8d5332";
    let x = W;
    let d = `M0,0 H${W} V5`;
    while (x > 0) {
      const w = 16 + r() * 30;
      const nx = Math.max(0, x - w);
      d += ` Q${(x + nx) / 2},${(6 + r() * 4).toFixed(1)} ${nx.toFixed(1)},${(5 + r() * 1.5).toFixed(1)}`;
      x = nx;
    }
    d += " Z";
    let drips = "";
    const n = blood ? 9 : 7;
    for (let i = 0; i < n; i++) {
      const dx = 20 + r() * (W - 40);
      const dw = blood ? 2.5 + r() * 2.5 : 6 + r() * 8;
      const len = blood ? 8 + r() * 14 : 6 + r() * 12;
      drips += `<path d='M${(dx - dw / 2).toFixed(1)},4 L${(dx - dw / 2).toFixed(1)},${(4 + len).toFixed(1)} A${(dw / 2).toFixed(1)},${(dw / 2).toFixed(1)} 0 0 0 ${(dx + dw / 2).toFixed(1)},${(4 + len).toFixed(1)} L${(dx + dw / 2).toFixed(1)},4 Z' fill='${fill}'/>`;
      if (blood) drips += `<circle cx='${dx.toFixed(1)}' cy='${(4 + len + dw * 0.4).toFixed(1)}' r='${(dw * 0.75).toFixed(1)}' fill='${fill}'/>`;
    }
    shapes = `<g transform='translate(0,1.5)' fill='rgba(0,0,0,0.3)'><path d='${d}'/></g><path d='${d}' fill='${fill}'/>${drips}<rect width='${W}' height='2.5' fill='${hi}'/>`;
  }
  return svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='40' viewBox='0 0 ${W} 40'>${shapes}</svg>`);
}

export function capsCss(theme, sel) {
  if (EXTRA[theme]) return EXTRA[theme].caps(sel);
  if (theme === "ete") return ""; // été : pas d'eau sur les cartes
  if (theme === "halloween") {
    // Halloween : petites toiles d'araignée dans les coins du haut des cartes.
    const wl = cornerUrl("halloween", 61, 72, false, false);
    const wr = cornerUrl("halloween", 67, 72, true, false);
    const ws = cornerUrl("halloween", 73, 54, false, false);
    const wrs = cornerUrl("halloween", 79, 54, true, false);
    return (
      `${sel.map((x) => x + "::before").join(",")}{content:"";position:absolute;left:0;right:0;top:0;height:72px;border-top-left-radius:inherit;border-top-right-radius:inherit;z-index:2;pointer-events:none;background:${wl} left top/72px 72px no-repeat,${wrs} right top/54px 54px no-repeat;opacity:.9}` +
      sel.map((x) => `${x}:nth-child(3n+2)::before{background:${wr} right top/72px 72px no-repeat}${x}:nth-child(3n)::before{background:${ws} left top/54px 54px no-repeat}`).join("")
    );
  }
  const caps = [capSvg(theme, 7), capSvg(theme, 21), capSvg(theme, 42)];
  return (
    `${sel.map((s) => s + "::before").join(",")}{content:"";position:absolute;left:0;right:0;top:0;height:34px;border-top-left-radius:inherit;border-top-right-radius:inherit;z-index:2;pointer-events:none;background:${caps[0]} 0 0/560px 40px repeat-x;opacity:.95}` +
    sel
      .map(
        (s) =>
          `${s}:nth-child(3n+2)::before{background-image:${caps[1]};background-position:-140px 0}${s}:nth-child(3n)::before{background-image:${caps[2]};background-position:-310px 0}`
      )
      .join("")
  );
}

// ---------- Coins (givre / fleurs / toiles d'araignée) ----------
export function cornerSvg(theme, seed, size) {
  const r = rnd(seed);
  let g = "";
  let haze = "#eaf4ff";
  if (EXTRA[theme]) {
    const o = EXTRA[theme].corner(r, size);
    g = o.g;
    haze = o.haze;
  } else if (theme === "noel") {
    const crystal = (cx, cy, rad, op, rot) => {
      let d = "";
      for (let k = 0; k < 6; k++) {
        const a = rot + (k * Math.PI) / 3;
        d += `M${cx.toFixed(1)},${cy.toFixed(1)}L${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`;
        const mx = cx + Math.cos(a) * rad * 0.58;
        const my = cy + Math.sin(a) * rad * 0.58;
        const t = rad * 0.3;
        d += `M${mx.toFixed(1)},${my.toFixed(1)}l${(Math.cos(a + 0.7) * t).toFixed(1)},${(Math.sin(a + 0.7) * t).toFixed(1)}M${mx.toFixed(1)},${my.toFixed(1)}l${(Math.cos(a - 0.7) * t).toFixed(1)},${(Math.sin(a - 0.7) * t).toFixed(1)}`;
      }
      g += `<path d="${d}" stroke="#f4f9ff" fill="none" stroke-linecap="round" stroke-opacity="${op.toFixed(2)}" stroke-width="${rad > 7 ? 1 : 0.7}"/>`;
    };
    for (let i = 0; i < 70; i++) {
      const u = Math.pow(r(), 1.7);
      const ang = (r() * Math.PI) / 2;
      const dist = u * size * 0.95;
      const near = 1 - dist / size;
      crystal(Math.cos(ang) * dist, Math.sin(ang) * dist, 2.5 + r() * (4 + near * 8), 0.18 + near * 0.5, r() * 1.05);
    }
  } else if (theme === "ete") {
    haze = "#fff1b8";
    const greens = [["#2f9e5b", "#3cb371"], ["#26804a", "#2f9e5b"], ["#3cb371", "#57c785"], ["#1f6e40", "#2f9e5b"]];
    for (let i = 0; i < 6; i++) {
      const ang = 0.12 + (i / 5) * 1.3 + (r() - 0.5) * 0.12;
      const len = size * (0.5 + r() * 0.38);
      const [dark, light] = greens[i % greens.length];
      const ex = Math.cos(ang) * len;
      const ey = Math.sin(ang) * len;
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);
      const wdt = len * 0.3;
      const mx = ex * 0.5, my = ey * 0.5;
      // Feuille pleine en deux moitiés (ombre / lumière) + nervure centrale.
      g += `<path d="M0,0 Q${(mx + nx * wdt).toFixed(1)},${(my + ny * wdt).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} Z" fill="${light}"/>`;
      g += `<path d="M0,0 Q${(mx - nx * wdt).toFixed(1)},${(my - ny * wdt).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} Z" fill="${dark}"/>`;
      g += `<path d="M0,0 L${(ex * 0.92).toFixed(1)},${(ey * 0.92).toFixed(1)}" stroke="#bff0cf" stroke-opacity=".45" stroke-width="1.2" stroke-linecap="round"/>`;
    }
    // Deux fleurs d'hibiscus posées sur les feuilles.
    const hib = (cx, cy, rr, rot, c1, c2) => {
      let f = `<g transform="translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${rot})">`;
      for (let k = 0; k < 5; k++) f += `<ellipse cx="0" cy="${(-rr * 0.55).toFixed(1)}" rx="${(rr * 0.42).toFixed(1)}" ry="${(rr * 0.6).toFixed(1)}" fill="${c1}" transform="rotate(${k * 72})"/>`;
      f += `<circle r="${(rr * 0.32).toFixed(1)}" fill="${c2}"/><path d="M0,0 L${(rr * 0.55).toFixed(1)},${(-rr * 0.75).toFixed(1)}" stroke="#ffd166" stroke-width="${(rr * 0.08).toFixed(1)}" stroke-linecap="round"/><circle cx="${(rr * 0.55).toFixed(1)}" cy="${(-rr * 0.75).toFixed(1)}" r="${(rr * 0.1).toFixed(1)}" fill="#ffd166"/></g>`;
      return f;
    };
    g += hib(size * 0.2, size * 0.15, size * 0.13, 12, "#ff5d73", "#c9184a");
    g += hib(size * 0.38, size * 0.07, size * 0.08, -20, "#ff9f43", "#e85d04");
  } else if (theme === "paques") {
    haze = "#fff4d6";
    const cols = ["#fbcfe8", "#ffffff", "#fde68a", "#f9a8d4", "#e9d5ff"];
    for (let i = 0; i < 26; i++) {
      const u = Math.pow(r(), 1.6);
      const ang = (r() * Math.PI) / 2;
      const dist = u * size * 0.85;
      const cx = Math.cos(ang) * dist;
      const cy = Math.sin(ang) * dist;
      const near = 1 - dist / size;
      const pr = 3 + r() * (3 + near * 5);
      const c = cols[Math.floor(r() * cols.length)];
      if (r() < 0.45) g += `<ellipse cx="${(cx + pr * 1.6).toFixed(1)}" cy="${(cy + pr).toFixed(1)}" rx="${(pr * 1.3).toFixed(1)}" ry="${(pr * 0.55).toFixed(1)}" fill="#7ccf7a" opacity=".75" transform="rotate(${(r() * 90).toFixed(0)} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>`;
      let petals = "";
      for (let k = 0; k < 5; k++) {
        const a = (k * 2 * Math.PI) / 5 + r() * 0.2;
        petals += `<circle cx="${(cx + Math.cos(a) * pr * 0.8).toFixed(1)}" cy="${(cy + Math.sin(a) * pr * 0.8).toFixed(1)}" r="${(pr * 0.62).toFixed(1)}" fill="${c}"/>`;
      }
      g += `<g opacity="${(0.55 + near * 0.45).toFixed(2)}">${petals}<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(pr * 0.38).toFixed(1)}" fill="#f59e0b"/></g>`;
    }
  } else {
    haze = "#d9d2e6";
    const rays = 7;
    const R = size * 0.92;
    const pts = [];
    for (let i = 0; i < rays; i++) {
      const a = (i / (rays - 1)) * (Math.PI / 2);
      pts.push(a);
      g += `<line x1="0" y1="0" x2="${(Math.cos(a) * R).toFixed(1)}" y2="${(Math.sin(a) * R).toFixed(1)}"/>`;
    }
    for (let k = 1; k <= 7; k++) {
      const rad = (R * k) / 7.5;
      let d = "";
      for (let i = 0; i < pts.length - 1; i++) {
        const a1 = pts[i];
        const a2 = pts[i + 1];
        const x1 = Math.cos(a1) * rad;
        const y1 = Math.sin(a1) * rad;
        const x2 = Math.cos(a2) * rad;
        const y2 = Math.sin(a2) * rad;
        const am = (a1 + a2) / 2;
        const sag = rad * 0.82;
        if (i === 0) d += `M${x1.toFixed(1)},${y1.toFixed(1)} `;
        d += `Q${(Math.cos(am) * sag).toFixed(1)},${(Math.sin(am) * sag).toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} `;
      }
      g += `<path d="${d}" fill="none"/>`;
    }
    g = `<g stroke="#e8e2f2" stroke-opacity=".5" stroke-width=".9">${g}</g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><defs><radialGradient id="tcg${theme}${seed}" cx="0" cy="0" r="1"><stop offset="0" stop-color="${haze}" stop-opacity="${theme === "halloween" ? 0.12 : 0.38}"/><stop offset=".45" stop-color="${haze}" stop-opacity=".1"/><stop offset="1" stop-color="${haze}" stop-opacity="0"/></radialGradient></defs><rect width="${size}" height="${size}" fill="url(#tcg${theme}${seed})"/>${g}</svg>`;
}

function cornerUrl(theme, seed, size, fx, fy) {
  const inner = cornerSvg(theme, seed, size).replace('<svg xmlns="http://www.w3.org/2000/svg" ', "<svg ");
  const t = `translate(${fx ? size : 0},${fy ? size : 0}) scale(${fx ? -1 : 1},${fy ? -1 : 1})`;
  return svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'><g transform='${t}'>${inner}</g></svg>`);
}

// ---------- Survol des cartes ----------
export function hoverCss(theme, sel) {
  if (EXTRA[theme]) {
    // Nouveaux thèmes : lueur colorée et un petit coin décoré, sans rien cacher.
    const X = EXTRA[theme].hover;
    const tl = cornerUrl(theme, 51, 72, false, false);
    return (
      `${sel.map((x) => x + "::after").join(",")}{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;transition:opacity .45s ease;background:${tl} left top/72px 72px no-repeat,radial-gradient(circle at 0 0,rgba(${X.tint},.18),rgba(${X.tint},0) 55%),linear-gradient(135deg,rgba(${X.tint},.08),rgba(${X.tint},0) 45%);box-shadow:inset 0 0 22px rgba(${X.tint},.18);z-index:1}` +
      `${sel.map((x) => x + ":hover::after").join(",")}{opacity:1}` +
      `${sel.map((x) => x + ":hover").join(",")}{border-color:${X.border}!important;box-shadow:0 8px 30px ${X.glow}!important}`
    );
  }
  const tl = cornerUrl(theme, 51, 130, false, false);
  const br = cornerUrl(theme, 57, 130, true, true);
  const tint = { noel: "225,240,255", paques: "255,228,240", halloween: "255,140,40", ete: "255,214,110" }[theme];
  const border = { noel: "rgba(205,228,255,.6)", paques: "rgba(249,168,212,.65)", halloween: "rgba(255,138,31,.65)", ete: "rgba(255,214,110,.6)" }[theme];
  const glow = { noel: "rgba(170,210,255,.2)", paques: "rgba(249,168,212,.22)", halloween: "rgba(255,120,20,.25)", ete: "rgba(255,200,80,.25)" }[theme];
  if (theme === "ete") {
    // Été : pas de feuilles sur les cartes, juste un rayon de soleil qui les traverse.
    return (
      `${sel.map((x) => x + "::after").join(",")}{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;transition:opacity .5s ease;background:radial-gradient(circle at 0 0,rgba(255,214,110,.22),rgba(255,214,110,0) 55%),linear-gradient(115deg,rgba(255,230,160,0) 18%,rgba(255,230,160,.11) 26%,rgba(255,230,160,0) 34%,rgba(255,230,160,0) 44%,rgba(255,230,160,.08) 50%,rgba(255,230,160,0) 57%);box-shadow:inset 0 0 22px rgba(255,214,110,.18);z-index:1}` +
      `${sel.map((x) => x + ":hover::after").join(",")}{opacity:1}` +
      `${sel.map((x) => x + ":hover").join(",")}{border-color:${border}!important;box-shadow:0 8px 30px ${glow}!important}`
    );
  }
  return (
    `${sel.map((s) => s + "::after").join(",")}{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;transition:opacity .4s ease;background:${tl} left top/130px 130px no-repeat,${br} right bottom/130px 130px no-repeat,linear-gradient(135deg,rgba(${tint},.10),rgba(${tint},0) 45%,rgba(${tint},.08));box-shadow:inset 0 0 22px rgba(${tint},.22);z-index:1}` +
    `${sel.map((s) => s + ":hover::after").join(",")}{opacity:1}` +
    `${sel.map((s) => s + ":hover").join(",")}{border-color:${border}!important;box-shadow:0 8px 30px ${glow}!important}`
  );
}

// ---------- Guirlande du haut ----------
export function garlandHtml(theme, width, pal) {
  const r = rnd(99);
  const X = EXTRA[theme];
  const mode = X ? X.garland : theme === "paques" || theme === "ete" ? "flags" : "bulbs";
  const flags = mode !== "bulbs";
  const step = mode === "letters" ? 40 : flags ? 54 : 46;
  // Anniversaire d'un agent : son prénom à la place d'"Arcadius".
  const word = `JOYEUX ANNIVERSAIRE ${(pal.word || "ARCADIUS").toUpperCase()}  `;
  const n = Math.ceil(width / step);
  let d = "M0,6";
  let items = "";
  let last = -1;
  for (let i = 0; i < n; i++) {
    const x0 = i * step;
    const sag = 13 + r() * 9;
    const y1 = 5 + r() * 3;
    d += ` Q${x0 + step / 2},${(6 + sag * 1.25).toFixed(1)} ${x0 + step},${y1.toFixed(1)}`;
    let c = 0;
    if (X && X.tricolor) c = i % pal.lights.length;
    else
      do c = Math.floor(r() * pal.lights.length);
      while (c === last && pal.lights.length > 1);
    last = c;
    const col = pal.lights[c];
    const mx = x0 + step / 2;
    const my = Math.round(sag * 0.62 + 3);
    if (mode === "hearts") {
      items += `<svg class="tdeco-flag" style="position:absolute;left:${mx - 11}px;top:${my - 2}px;animation-delay:-${(r() * 3).toFixed(2)}s" width="22" height="24" viewBox="-11 -7 22 24"><path d="${HEART_D}" transform="scale(1.15)" style="fill:${col}"/><path d="M-5 -1 Q-6 -4 -3 -4" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" fill="none"/></svg>`;
    } else if (mode === "letters") {
      const ch = word[i % word.length];
      items += `<svg class="tdeco-flag" style="position:absolute;left:${mx - 13}px;top:${my - 2}px;animation-delay:-${(r() * 3).toFixed(2)}s" width="26" height="32" viewBox="0 0 26 32"><path d="M1 0 H25 V22 L13 31 L1 22 Z" style="fill:${col}"/><path d="M1 0 H25 V4 H1Z" fill="rgba(255,255,255,.3)"/>${ch.trim() ? `<text x="13" y="19" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="800" fill="#fff" stroke="rgba(0,0,0,.25)" stroke-width=".6">${ch.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c])}</text>` : ""}</svg>`;
    } else if (flags) {
      items += `<svg class="tdeco-flag" style="position:absolute;left:${mx - 12}px;top:${my - 2}px;animation-delay:-${(r() * 3).toFixed(2)}s;animation-duration:${(2.2 + r() * 1.4).toFixed(2)}s" width="24" height="30" viewBox="0 0 24 30"><path d="M1 0 H23 L12 28 Z" style="fill:${col}"/><path d="M1 0 H23 L21 5 H3 Z" fill="rgba(255,255,255,.35)"/></svg>`;
    } else {
      const round = theme === "halloween";
      items += `<span class="tdeco-bulb${round ? " round" : ""}" style="left:${mx}px;top:${my}px;background:${col};box-shadow:0 0 9px 2px ${col};animation-delay:${(r() * 2.4).toFixed(2)}s;animation-duration:${(1.8 + r() * 1.6).toFixed(2)}s"></span>`;
    }
  }
  const wire = X ? X.wire : { paques: "#c9b48a", ete: "#e8d3a6", halloween: "#2a2433", noel: "#2f4a35" }[theme];
  return `<svg width="${n * step}" height="40" style="position:absolute;left:0;top:0"><path d="${d}" fill="none" stroke="${wire}" stroke-width="2"/></svg>${items}`;
}

// ---------- Décorations suspendues dans les coins du haut ----------
export function ornamentHtml(theme, side, pal) {
  const L = side === "left";
  let g = "";
  const line = (x, len) => `<line x1="${x}" y1="0" x2="${x}" y2="${len}" stroke="rgba(255,255,255,.5)" stroke-width="1"/>`;
  if (EXTRA[theme]) {
    g = EXTRA[theme].orn(side, pal, line);
  } else if (theme === "ete") {
    const star = (x, y, rr, c) => {
      let p = "";
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + (k * Math.PI) / 5;
        const q = k % 2 ? rr * 0.45 : rr;
        p += `${(x + q * Math.cos(a)).toFixed(1)},${(y + q * Math.sin(a)).toFixed(1)} `;
      }
      return `<polygon points="${p}" style="fill:${c}" stroke="rgba(0,0,0,.15)" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="${(rr * 0.18).toFixed(1)}" fill="rgba(255,255,255,.6)"/>`;
    };
    const shell = (x, y, c) =>
      `<g transform="translate(${x},${y})"><path d="M0,-12 L-13,6 Q0,14 13,6 Z" style="fill:${c}"/><path d="M0,-12 L-8,8 M0,-12 L-3,10 M0,-12 L3,10 M0,-12 L8,8" stroke="rgba(255,255,255,.6)" stroke-width="1.2"/><rect x="-4" y="7" width="8" height="5" rx="2" style="fill:${c}"/></g>`;
    const items = L ? [[18, 44, "star", pal.balls[0]], [52, 78, "shell", pal.balls[1]], [88, 52, "star", pal.balls[2]]] : [[18, 60, "shell", pal.balls[2]], [54, 36, "star", pal.balls[1]], [90, 82, "star", pal.balls[0]]];
    for (const [x, len, kind, c] of items) {
      g += line(x, len) + (kind === "star" ? star(x, len + 12, 13, c) : shell(x, len + 12, c));
    }
  } else if (theme === "paques") {
    const eggs = L
      ? [[18, 40, pal.balls[0]], [50, 78, pal.balls[1]], [84, 54, pal.balls[2]]]
      : [[16, 62, pal.balls[2]], [50, 34, pal.balls[0]], [86, 80, pal.balls[1]]];
    for (const [x, len, c] of eggs) {
      const cy = len + 15;
      g += line(x, len) + `<ellipse cx="${x}" cy="${cy}" rx="10.5" ry="14" style="fill:${c}"/>`;
      g += `<path d="M${x - 10},${cy - 2} l4,-4 l4,4 l4,-4 l4,4 l4,-4 l1,2" stroke="#fff" stroke-width="1.6" fill="none" opacity=".85"/>`;
      g += `<circle cx="${x - 4}" cy="${cy + 6}" r="1.6" fill="#fff" opacity=".85"/><circle cx="${x + 4}" cy="${cy + 6}" r="1.6" fill="#fff" opacity=".85"/><circle cx="${x}" cy="${cy + 9}" r="1.4" fill="#fff" opacity=".85"/>`;
    }
  } else if (theme === "halloween") {
    if (L) {
      g += line(30, 70) + `<g transform="translate(30,80)"><ellipse rx="7" ry="9" fill="#2a2035" stroke="#8a77b0" stroke-width=".8"/><circle cy="-9" r="5" fill="#2a2035" stroke="#8a77b0" stroke-width=".8"/><g stroke="#4a3d5e" stroke-width="1.8" fill="none"><path d="M-6,-3 q-8,-6 -12,2 M-6,1 q-9,-2 -13,6 M-6,4 q-7,3 -10,10 M6,-3 q8,-6 12,2 M6,1 q9,-2 13,6 M6,4 q7,3 10,10"/></g><circle cx="-2" cy="-10" r="1.3" fill="#ff4d4d"/><circle cx="2" cy="-10" r="1.3" fill="#ff4d4d"/></g>`;
      g += line(82, 36) + `<g transform="translate(82,50)"><ellipse rx="14" ry="11" fill="#ff8a1f"/><path d="M-7,-11 Q-12,0 -7,11 M7,-11 Q12,0 7,11" stroke="#d06a10" stroke-width="1.5" fill="none"/><rect x="-2" y="-15" width="4" height="5" fill="#3a5a2a"/><path d="M-7,-3 l3,-3 l3,3 Z M1,-3 l3,-3 l3,3 Z M-6,4 q6,5 12,0 l-3,2 l-3,-2 l-3,2 Z" fill="#ffe08a"/></g>`;
    } else {
      g += line(26, 40) + `<g transform="translate(26,50)"><ellipse rx="12" ry="9" fill="#ff8a1f"/><rect x="-2" y="-13" width="4" height="5" fill="#3a5a2a"/><path d="M-6,-2 l3,-3 l3,3 Z M1,-2 l3,-3 l3,3 Z M-5,3 q5,4 10,0 Z" fill="#ffe08a"/></g>`;
      g += line(76, 62) + `<g transform="translate(76,74)" stroke="#8a77b0" stroke-width=".8"><circle r="6" fill="#2a2035"/><path d="M-5,0 Q-14,-10 -24,-2 Q-18,0 -16,6 Q-10,2 -5,4 Z M5,0 Q14,-10 24,-2 Q18,0 16,6 Q10,2 5,4 Z" fill="#2a2035"/><path d="M-3,-5 l-1,-5 l3,3 Z M3,-5 l1,-5 l-3,3 Z" fill="#2a2035"/><circle cx="-2" cy="-1" r="1.2" fill="#ffd15c"/><circle cx="2" cy="-1" r="1.2" fill="#ffd15c"/></g>`;
    }
  } else {
    const items = L
      ? [{ x: 16, len: 38, r: 10, c: pal.balls[0] }, { x: 46, len: 78, r: 14, c: pal.balls[1] }, { x: 74, len: 22, star: 1 }, { x: 98, len: 56, r: 9, c: pal.balls[2] }]
      : [{ x: 14, len: 60, r: 9, c: pal.balls[2] }, { x: 40, len: 24, star: 1 }, { x: 66, len: 86, r: 13, c: pal.balls[0] }, { x: 96, len: 44, r: 11, c: pal.balls[1] }];
    for (const it of items) {
      g += line(it.x, it.len);
      if (it.star) {
        const cx = it.x;
        const cy = it.len + 11;
        let p = "";
        for (let k = 0; k < 10; k++) {
          const a = -Math.PI / 2 + (k * Math.PI) / 5;
          const rr = k % 2 ? 4.5 : 11;
          p += `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)} `;
        }
        g += `<polygon points="${p}" fill="#ffd15c"/>`;
      } else {
        const rr = it.r;
        g += `<rect x="${it.x - 3}" y="${it.len - 2}" width="6" height="5" rx="1" fill="#c9a24a"/><circle cx="${it.x}" cy="${it.len + rr + 2}" r="${rr}" style="fill:${it.c}"/><path d="M${it.x - rr + 1},${it.len + rr + 2} Q${it.x},${it.len + rr + 6} ${it.x + rr - 1},${it.len + rr + 2}" stroke="rgba(255,255,255,.35)" stroke-width="1.5" fill="none"/><circle cx="${(it.x - rr * 0.38).toFixed(1)}" cy="${(it.len + rr * 0.55 + 2).toFixed(1)}" r="${(rr * 0.26).toFixed(1)}" fill="rgba(255,255,255,.6)"/>`;
      }
    }
  }
  return `<svg width="112" height="130" viewBox="0 0 112 130" aria-hidden="true">${g}</svg>`;
}

// ---------- Chapeau / oreilles sur le logo ----------
export function hatHtml(theme) {
  if (EXTRA[theme]) return EXTRA[theme].hat;
  if (theme === "ete")
    return `<svg width="84" height="44" viewBox="0 0 84 44" aria-hidden="true" style="position:absolute;top:-26px;left:50%;transform:translateX(-50%) rotate(-8deg);pointer-events:none">
<ellipse cx="42" cy="32" rx="40" ry="9" fill="#e8c27a" stroke="#c9a05a" stroke-width="1"/>
<path d="M22 31 C22 12 30 4 42 4 C54 4 62 12 62 31 Z" fill="#f0cf8a" stroke="#c9a05a" stroke-width="1"/>
<path d="M24 24 Q42 30 60 24 L61 29 Q42 35 23 29 Z" fill="#ff6b6b"/>
<g stroke="#c9a05a" stroke-opacity=".5" stroke-width=".8" fill="none"><path d="M28 12 Q42 8 56 12 M25 18 Q42 14 59 18 M12 33 Q42 40 72 33"/></g>
<g transform="translate(58,24)"><circle r="4" fill="#ffd93d"/><circle cx="-5" r="3.2" fill="#ff8fd1"/><circle cx="5" r="3.2" fill="#ff8fd1"/><circle cy="-5" r="3.2" fill="#ff8fd1"/><circle cy="5" r="3.2" fill="#ff8fd1"/><circle r="2.2" fill="#ffd93d"/></g></svg>`;
  if (theme === "paques")
    return `<svg width="70" height="54" viewBox="0 0 70 54" aria-hidden="true" style="position:absolute;top:-44px;left:50%;transform:translateX(-50%);pointer-events:none">
<g transform="rotate(-12 22 50)"><ellipse cx="22" cy="26" rx="10" ry="25" fill="#f8f8fb"/><ellipse cx="22" cy="28" rx="5" ry="18" fill="#f9a8c9"/></g>
<g transform="rotate(14 48 50)"><ellipse cx="48" cy="26" rx="10" ry="25" fill="#f8f8fb"/><ellipse cx="48" cy="28" rx="5" ry="18" fill="#f9a8c9"/></g>
</svg>`;
  if (theme === "halloween")
    return `<svg width="76" height="56" viewBox="0 0 76 56" aria-hidden="true" style="position:absolute;top:-36px;left:50%;transform:translateX(-46%) rotate(-10deg);pointer-events:none">
<path d="M38 2 C34 10 30 18 26 30 L50 30 C47 20 46 12 54 6 C48 6 42 4 38 2Z" fill="#3d2459" stroke="#9a7cc4" stroke-width="1"/>
<rect x="25" y="24" width="27" height="6" fill="#ff8a1f"/><rect x="34" y="23" width="8" height="8" rx="1" fill="none" stroke="#ffd15c" stroke-width="1.5"/>
<ellipse cx="38" cy="32" rx="36" ry="7" fill="#3d2459" stroke="#9a7cc4" stroke-width="1"/><ellipse cx="38" cy="30.5" rx="30" ry="4" fill="#523277"/></svg>`;
  return `<svg width="58" height="50" viewBox="0 0 58 50" aria-hidden="true" style="position:absolute;top:-24px;right:-18px;transform:rotate(18deg);pointer-events:none">
<path d="M6 40 C10 22 20 8 36 6 C46 5 52 14 50 24 C46 18 40 17 36 22 C32 28 40 36 46 40 Z" fill="#d8344a"/>
<path d="M36 6 C30 10 24 20 22 38" stroke="#a8243a" stroke-width="2" fill="none" opacity=".5"/>
<rect x="2" y="36" width="48" height="11" rx="5.5" fill="#f4f6fb"/><circle cx="50" cy="27" r="6" fill="#f4f6fb"/></svg>`;
}

// ---------- Sol et scène en bas de page ----------
const TOWER = `<g transform="translate(212,14)">
<line x1="72" y1="0" x2="72" y2="26" stroke="#6b7c96" stroke-width="2"/><line x1="80" y1="6" x2="80" y2="26" stroke="#6b7c96" stroke-width="1.5"/>
<rect x="104" y="58" width="54" height="166" fill="url(#tglass)"/><rect x="104" y="58" width="54" height="166" fill="url(#twin)"/>
<rect x="48" y="30" width="62" height="194" fill="url(#tglass)"/><rect x="48" y="30" width="62" height="194" fill="url(#twin)"/>
<ellipse cx="79" cy="30" rx="31" ry="8" fill="#26324a"/><path d="M58 28 Q79 8 100 28 Z" fill="#2c3a55"/>
<rect x="40" y="38" width="20" height="12" fill="#55607a"/><rect x="98" y="38" width="20" height="12" fill="#55607a"/>
<rect x="0" y="78" width="66" height="146" fill="url(#tglass)"/><rect x="0" y="78" width="66" height="146" fill="url(#twin)"/>
<ellipse cx="33" cy="78" rx="33" ry="8" fill="#2a3650"/><ellipse cx="131" cy="58" rx="27" ry="7" fill="#2a3650"/>
<g fill="#ffd98a"><rect x="18" y="110" width="7" height="8"/><rect x="36" y="160" width="7" height="8"/><rect x="72" y="70" width="7" height="8"/><rect x="88" y="140" width="7" height="8"/><rect x="62" y="186" width="7" height="8"/><rect x="122" y="100" width="7" height="8"/><rect x="138" y="170" width="7" height="8"/></g>
ROOF
<rect x="-6" y="218" width="172" height="10" rx="3" fill="#232c3d"/>
<text x="80" y="226" text-anchor="middle" font-family="sans-serif" font-size="7" font-weight="700" letter-spacing="2" fill="#e9c97a">ARCADIUS</text>
</g>`;
const TOWER_DEFS = `<linearGradient id="tglass" x1="0" x2="1"><stop offset="0" stop-color="#3b4d6b"/><stop offset=".45" stop-color="#1c2638"/><stop offset="1" stop-color="#0e1421"/></linearGradient>
<pattern id="twin" width="9" height="11" patternUnits="userSpaceOnUse"><path d="M0 0H9M0 0V11" stroke="#7d95b8" stroke-opacity=".28" stroke-width="1"/></pattern>`;
const SNOW_ROOF = `<g fill="#f4f7ff"><path d="M-2 78 Q33 64 68 78 Q60 86 52 82 Q46 90 38 84 Q30 92 22 84 Q12 90 6 83 Q0 87 -2 78Z"/><path d="M102 58 Q131 46 160 58 Q154 65 146 61 Q140 68 132 62 Q124 69 116 62 Q108 67 102 58Z"/><path d="M56 27 Q79 6 102 27 Q96 33 89 29 Q83 35 76 30 Q69 34 62 30 Q58 32 56 27Z"/><rect x="38" y="35" width="24" height="6" rx="3"/><rect x="96" y="35" width="24" height="6" rx="3"/></g>`;

const EGG = (x, y, c, rot, s = 1) =>
  `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})"><ellipse rx="9" ry="12" fill="${c}"/><path d="M-9,-1 l3,-3 l3,3 l3,-3 l3,3 l3,-3 l3,3" stroke="#fff" stroke-width="1.4" fill="none" opacity=".85"/><circle cx="-3" cy="5" r="1.3" fill="#fff"/><circle cx="3" cy="5" r="1.3" fill="#fff"/></g>`;

const BUNNY = `<svg class="tdeco-bunny" width="70" height="64" viewBox="0 0 70 64" aria-hidden="true" style="overflow:visible"><g class="tdeco-hop">
<ellipse cx="34" cy="42" rx="20" ry="15" fill="#f4f1ee"/><circle cx="14" cy="44" r="6" fill="#ffffff"/>
<circle cx="52" cy="30" r="11" fill="#f4f1ee"/>
<ellipse cx="50" cy="10" rx="4.5" ry="13" fill="#f4f1ee" transform="rotate(-14 50 20)"/><ellipse cx="50" cy="11" rx="2.2" ry="9" fill="#f9a8c9" transform="rotate(-14 50 20)"/>
<ellipse cx="58" cy="11" rx="4.5" ry="13" fill="#e9e4df" transform="rotate(10 58 22)"/>
<circle cx="56" cy="28" r="1.8" fill="#2a1f1f"/><circle cx="62" cy="32" r="1.6" fill="#f472b6"/>
<ellipse cx="40" cy="55" rx="9" ry="4" fill="#e9e4df"/><ellipse cx="24" cy="55" rx="6" ry="3.5" fill="#e9e4df"/></g></svg>`;


const REINDEER = `<svg width="124" height="108" viewBox="0 0 96 84" aria-hidden="true" style="overflow:visible">
<g class="tdeco-kickwrap" fill="#f4f8ff"><g class="tdeco-kick"><circle cx="24" cy="75" r="3.4"/><circle cx="18" cy="72" r="2.4"/><circle cx="29" cy="71" r="1.8"/></g><g class="tdeco-kick d2"><circle cx="56" cy="75" r="3"/><circle cx="50" cy="72.5" r="2.2"/><circle cx="60" cy="71.5" r="1.6"/></g><g class="tdeco-kick d3"><circle cx="33" cy="75" r="2.6"/><circle cx="38" cy="72" r="1.6"/></g></g>
<g class="tdeco-rbody">
<g class="tdeco-rleg tdeco-rleg-b"><rect x="24" y="50" width="5" height="25" rx="2" fill="#6b4329"/><rect x="23" y="72" width="7" height="4" rx="1.5" fill="#2b1d16"/></g>
<g class="tdeco-rleg tdeco-rleg-b2"><rect x="31" y="50" width="5" height="25" rx="2" fill="#7c4f31"/><rect x="30" y="72" width="7" height="4" rx="1.5" fill="#2b1d16"/></g>
<g class="tdeco-rleg tdeco-rleg-f"><rect x="53" y="50" width="5" height="25" rx="2" fill="#6b4329"/><rect x="52" y="72" width="7" height="4" rx="1.5" fill="#2b1d16"/></g>
<g class="tdeco-rleg tdeco-rleg-f2"><rect x="60" y="50" width="5" height="25" rx="2" fill="#7c4f31"/><rect x="59" y="72" width="7" height="4" rx="1.5" fill="#2b1d16"/></g>
<ellipse cx="44" cy="45" rx="25" ry="13" fill="#8b5a3c"/><ellipse cx="44" cy="51" rx="18" ry="6" fill="#c89a72"/>
<ellipse cx="19" cy="40" rx="5" ry="4" fill="#f4efe8"/>
<path d="M56 40 Q66 47 62 51" stroke="#d8344a" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="62" cy="52" r="3" fill="#ffd15c"/>
<g class="tdeco-rhead">
<path d="M58 44 Q60 30 66 24 L72 28 Q66 34 66 46 Z" fill="#8b5a3c"/>
<g stroke="#c9a06a" stroke-width="2.4" fill="none" stroke-linecap="round"><path d="M68 15 Q64 6 58 2 M65 9 Q60 9 57 12 M68 15 Q70 5 76 0 M71 8 Q76 9 79 6"/></g>
<ellipse cx="73" cy="21" rx="10" ry="7.5" fill="#8b5a3c"/><path d="M78 18 Q88 19 87 25 Q83 29 77 27 Z" fill="#a06b48"/>
<ellipse cx="66" cy="15" rx="4" ry="2.4" fill="#7c4f31" transform="rotate(-30 66 15)"/>
<circle cx="74" cy="18.5" r="1.7" fill="#1c1414"/><circle cx="74.6" cy="18" r=".5" fill="#fff"/>
<circle cx="88" cy="23.5" r="3.2" fill="#ff3b4d" class="tdeco-nose"/>
</g>
</g>
<g class="tdeco-puff" fill="#f4f8ff"><circle cx="92" cy="72" r="2.5"/><circle cx="98" cy="68" r="2"/><circle cx="86" cy="66" r="1.8"/><circle cx="95" cy="62" r="1.5"/></g>
</svg>`;

function reindeerCss() {
  // Boucle de 60 s : il arrive au galop (3,5 s) en freinant, renifle la
  // neige, regarde vite derrière lui puis devant, repart au galop (3,5 s),
  // puis on ne le revoit qu'à la boucle suivante.
  const IN = [0, 5.8];
  const OUT = [16, 21.8];
  const gallop = (pc) => (pc >= IN[0] && pc <= IN[1]) || (pc >= OUT[0] && pc <= OUT[1]);
  let back = "";
  let front = "";
  let back2 = "";
  let front2 = "";
  let bob = "";
  for (let i = 0; i <= 400; i++) {
    const pc = i / 4;
    const g = gallop(pc);
    const ph = i % 4;
    const bk = g ? [-28, -8, 22, 6][ph] : 0;
    const fr = g ? [24, 8, -26, -6][ph] : 0;
    back += `${pc}%{transform:rotate(${bk}deg)}`;
    back2 += `${pc}%{transform:rotate(${g ? [-20, -26, 14, 20][ph] : 0}deg)}`;
    front += `${pc}%{transform:rotate(${fr}deg)}`;
    front2 += `${pc}%{transform:rotate(${g ? [18, 26, -18, -22][ph] : 0}deg)}`;
    bob += `${pc}%{transform:${g ? ["translateY(-6px) rotate(-4deg)", "translateY(-8px) rotate(2deg)", "translateY(0) rotate(4deg)", "translateY(-2px) rotate(0)"][ph] : "none"}}`;
  }
  return `.tdeco-reindeer{position:absolute;left:-130px;bottom:14px;animation:tdeco-rrun 60s linear infinite}
@keyframes tdeco-rrun{0%{transform:translateX(0)}4.9%{transform:translateX(calc(var(--tdeco-run,calc(100vw + 260px)) * .405));animation-timing-function:cubic-bezier(.2,.55,.45,1)}5.8%,16%{transform:translateX(calc(var(--tdeco-run,calc(100vw + 260px)) * .45));animation-timing-function:cubic-bezier(.55,0,1,.45)}16.9%{transform:translateX(calc(var(--tdeco-run,calc(100vw + 260px)) * .495))}21.8%,100%{transform:translateX(var(--tdeco-run,calc(100vw + 260px)))}}
.tdeco-rleg{transform-box:fill-box;transform-origin:50% 0}
.tdeco-rleg-b{animation:tdeco-rlb 60s linear infinite}.tdeco-rleg-b2{animation:tdeco-rlb2 60s linear infinite}
.tdeco-rleg-f{animation:tdeco-rlf 60s linear infinite}.tdeco-rleg-f2{animation:tdeco-rlf2 60s linear infinite}
@keyframes tdeco-rlb{${back}}@keyframes tdeco-rlb2{${back2}}@keyframes tdeco-rlf{${front}}@keyframes tdeco-rlf2{${front2}}
.tdeco-rbody{transform-box:view-box;transform-origin:44px 60px;animation:tdeco-rbob 60s linear infinite}
@keyframes tdeco-rbob{${bob}}
.tdeco-rhead{transform-box:view-box;transform-origin:60px 44px;animation:tdeco-rhead 60s ease-out infinite}
@keyframes tdeco-rhead{0%,6%{transform:rotate(0)}6.5%{transform:rotate(-12deg)}7.2%{transform:rotate(66deg)}7.7%{transform:rotate(54deg)}8.2%{transform:rotate(66deg)}8.7%{transform:rotate(54deg)}9.2%{transform:rotate(66deg)}9.7%{transform:rotate(58deg)}10.3%{transform:rotate(-8deg)}10.8%{transform:rotate(0)}11.2%,13.6%{transform:scaleX(-1) rotate(-10deg)}12.2%{transform:scaleX(-1) rotate(-4deg)}14.1%{transform:rotate(-6deg)}14.6%,100%{transform:rotate(0)}}
.tdeco-puff{opacity:0;animation:tdeco-puff 60s linear infinite}
@keyframes tdeco-puff{0%,7.1%{opacity:0;transform:translateY(0)}7.5%{opacity:1}8%{opacity:.4;transform:translateY(-7px)}8.5%{opacity:1;transform:translateY(0)}9%{opacity:.5;transform:translateY(-8px)}9.6%{opacity:1;transform:translateY(-2px)}10.4%,100%{opacity:0;transform:translateY(-12px)}}
.tdeco-kickwrap{animation:tdeco-kickwrap 60s linear infinite}
@keyframes tdeco-kickwrap{0%,5.8%{opacity:1}6.1%,15.8%{opacity:0}16%,21.8%{opacity:1}22.1%,100%{opacity:0}}
.tdeco-kick{transform-box:fill-box;transform-origin:50% 100%;animation:tdeco-kick .36s ease-out infinite}
.tdeco-kick.d2{animation-delay:.12s}.tdeco-kick.d3{animation-delay:.24s}
@keyframes tdeco-kick{0%{opacity:0;transform:translate(0,0) scale(.4)}25%{opacity:1}100%{opacity:0;transform:translate(-20px,-12px) scale(1.4)}}
.tdeco-nose{animation:tdeco-nose 1.4s ease-in-out infinite}
@keyframes tdeco-nose{0%,100%{filter:drop-shadow(0 0 2px #ff3b4d)}50%{filter:drop-shadow(0 0 6px #ff3b4d)}}
@media (prefers-reduced-motion: reduce){.tdeco-reindeer{display:none}}`;
}


const REAPER = `<svg width="130" height="150" viewBox="0 0 130 150" aria-hidden="true" style="overflow:visible">
<defs><radialGradient id="treye" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".4" stop-color="#ff5a1f"/><stop offset="1" stop-color="#ff2a00" stop-opacity="0"/></radialGradient>
<linearGradient id="trcloak" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2a2133"/><stop offset=".75" stop-color="#1a1420"/><stop offset="1" stop-color="#1a1420" stop-opacity="0"/></linearGradient></defs>
<g class="tdeco-rscythe">
<path d="M92 20 L84 140" stroke="#6b5a4a" stroke-width="4" stroke-linecap="round"/>
<path d="M92 20 C70 2 40 4 22 20 C44 14 66 16 88 30 Z" fill="#c9cdd6" stroke="#8a8f9c" stroke-width="1"/>
<path d="M88 28 C66 16 44 14 24 19" stroke="#ffffff" stroke-opacity=".55" stroke-width="1.2" fill="none"/>
</g>
<path d="M50 22 C30 26 24 50 22 80 C20 104 14 124 8 142 L18 136 L26 146 L34 136 L42 146 L50 136 L58 146 L66 136 L74 146 L82 138 L90 144 C84 120 80 100 80 78 C80 50 74 26 56 22 Z" fill="url(#trcloak)" stroke="#4a3c5a" stroke-width="1"/>
<path d="M36 34 C36 16 72 14 72 36 C72 52 66 60 54 62 C42 60 36 50 36 34 Z" fill="#241b2c" stroke="#5b4a70" stroke-width="1.2"/>
<ellipse cx="54" cy="40" rx="11" ry="13" fill="#07040a"/>
<g class="tdeco-reyes"><circle cx="49" cy="39" r="5" fill="url(#treye)"/><circle cx="59" cy="39" r="5" fill="url(#treye)"/><circle cx="49" cy="39" r="1.6" fill="#fff3c0"/><circle cx="59" cy="39" r="1.6" fill="#fff3c0"/></g>
<path d="M70 66 C78 70 84 76 88 82" stroke="#241b2c" stroke-width="10" stroke-linecap="round"/>
<g fill="#e6e0d0"><circle cx="89" cy="84" r="4"/><rect x="84" y="80" width="10" height="3" rx="1.5"/><rect x="84" y="86" width="10" height="3" rx="1.5"/></g>
</svg>`;

function reaperCss() {
  // Boucle de 70 s : la faucheuse glisse lentement depuis la gauche,
  // s'arrête, ses yeux s'allument, elle lève sa faux puis repart en glissant.
  return `.tdeco-reaper{position:absolute;left:-150px;bottom:30px;animation:tdeco-gl 70s linear infinite;opacity:.95}
@keyframes tdeco-gl{0%{transform:translateX(0);opacity:0}1.5%{opacity:.95}12%,24%{transform:translateX(calc(var(--tdeco-run,calc(100vw + 300px)) * .38));animation-timing-function:ease-in}36%{transform:translateX(var(--tdeco-run,calc(100vw + 300px)));opacity:.95}37%,100%{transform:translateX(var(--tdeco-run,calc(100vw + 300px)));opacity:0}}
.tdeco-reaper>svg{animation:tdeco-float 2.6s ease-in-out infinite}
@keyframes tdeco-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
.tdeco-rscythe{transform-box:view-box;transform-origin:86px 84px;animation:tdeco-scy 70s ease-in-out infinite}
@keyframes tdeco-scy{0%,14.5%{transform:rotate(0)}16%{transform:rotate(-28deg)}17%{transform:rotate(-24deg)}18.5%{transform:rotate(14deg)}19.5%,100%{transform:rotate(0)}}
.tdeco-reyes{animation:tdeco-eyes 70s ease-in-out infinite}
@keyframes tdeco-eyes{0%,12%{opacity:.35}13.5%,22%{opacity:1;filter:drop-shadow(0 0 6px #ff4a10)}24%,100%{opacity:.35}}
@media (prefers-reduced-motion: reduce){.tdeco-reaper{display:none}}`;
}


const SURFER = `<svg width="114" height="54" viewBox="0 0 190 90" aria-hidden="true" style="overflow:visible">
<path d="M0 90 C30 86 52 70 70 50 C86 32 104 20 128 18 C150 17 166 28 170 44 C160 34 148 32 138 38 C150 42 156 52 154 60 C140 52 126 56 122 70 C120 80 130 88 190 90 Z" fill="#26b3cd"/>
<path d="M70 50 C86 32 104 20 128 18 C150 17 166 28 170 44 C160 34 148 32 138 38" stroke="#ffffff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".9"/>
<g fill="#ffffff" opacity=".85"><circle cx="166" cy="40" r="3"/><circle cx="172" cy="47" r="2.2"/><circle cx="160" cy="34" r="2"/><circle cx="174" cy="36" r="1.6"/></g>
<g class="tdeco-surfbob" transform="translate(86,4)">
<path d="M-4 40 Q24 32 56 34 Q60 36 56 38 Q24 42 -4 42 Z" fill="#ff6b6b" stroke="#c94b4b" stroke-width="1"/><path d="M6 38 H46" stroke="#fff" stroke-width="1.5"/>
<path d="M22 35 L16 24 L24 16" stroke="#7a4a2a" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M34 35 L36 26 L28 18" stroke="#7a4a2a" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M24 16 L28 18 L30 4 L24 2 Z" fill="#ffd93d"/><rect x="22" y="15" width="10" height="5" rx="2" fill="#4ecdc4"/>
<path d="M28 6 L12 10 M29 7 L44 2" stroke="#7a4a2a" stroke-width="3.2" stroke-linecap="round"/>
<circle cx="28" cy="-3" r="5.5" fill="#c98a5a"/><path d="M22 -5 Q28 -12 34 -5 Q31 -8 28 -7 Q25 -8 22 -5Z" fill="#3a2414"/>
</g></svg>`;

function summerCss() {
  return `.tdeco-rays{inset:0;pointer-events:none;overflow:hidden}
.tdeco-ray{position:absolute;top:-40px;width:min(70vw,1100px);height:min(95vh,900px);background:conic-gradient(from 92deg at 0 0,rgba(255,214,130,0) 4deg,rgba(255,214,130,.13) 6.5deg,rgba(255,214,130,0) 9deg,rgba(255,214,130,0) 15deg,rgba(255,214,130,.13) 18.5deg,rgba(255,214,130,0) 22deg,rgba(255,214,130,0) 28deg,rgba(255,214,130,.13) 29.5deg,rgba(255,214,130,0) 31deg,rgba(255,214,130,0) 37deg,rgba(255,214,130,.13) 41.0deg,rgba(255,214,130,0) 45deg,rgba(255,214,130,0) 52deg,rgba(255,214,130,.13) 54.0deg,rgba(255,214,130,0) 56deg,rgba(255,214,130,0) 63deg,rgba(255,214,130,.13) 66.0deg,rgba(255,214,130,0) 69deg,rgba(255,214,130,0) 76deg,rgba(255,214,130,.13) 77.5deg,rgba(255,214,130,0) 79deg,rgba(255,214,130,0) 90deg);-webkit-mask-image:radial-gradient(circle at 0 0,#000 0,rgba(0,0,0,.6) 40%,transparent 75%);mask-image:radial-gradient(circle at 0 0,#000 0,rgba(0,0,0,.6) 40%,transparent 75%);transform-origin:0 0;animation:tdeco-ray 14s ease-in-out infinite alternate}
.tdeco-ray.l{left:-30px}
@keyframes tdeco-ray{0%{transform:rotate(-3deg);opacity:.55}50%{opacity:1}100%{transform:rotate(3deg);opacity:.7}}
.tdeco-sea{position:absolute;left:0;right:0;bottom:0;height:48px}
.tdeco-wv{position:absolute;left:0;right:0;bottom:0;background-repeat:repeat-x}
.tdeco-wv.a{height:48px;animation:tdeco-wvx 14s linear infinite}
.tdeco-wv.b{height:36px;animation:tdeco-wvx 9s linear infinite reverse}
.tdeco-wv.c{height:22px;animation:tdeco-wvx 6s linear infinite}
@keyframes tdeco-wvx{from{background-position-x:0}to{background-position-x:240px}}
.tdeco-sea .tdeco-bob{animation:tdeco-seabob 3.6s ease-in-out infinite}
@keyframes tdeco-seabob{0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}}
.tdeco-surf{position:absolute;left:-200px;bottom:8px;opacity:0;animation:tdeco-surf 46s linear infinite}
@keyframes tdeco-surf{0%{transform:translateX(0);opacity:0}2%{opacity:1}24%{transform:translateX(calc(var(--tdeco-run,calc(100vw + 300px)) * .52));opacity:1}27%{transform:translateX(calc(var(--tdeco-run,calc(100vw + 300px)) * .56)) translateY(18px);opacity:0}100%{opacity:0;transform:translateX(0)}}
.tdeco-surfbob{animation:tdeco-surfbob 1.3s ease-in-out infinite}
@keyframes tdeco-surfbob{0%,100%{transform:translate(86px,4px) rotate(-3deg)}50%{transform:translate(86px,0) rotate(3deg)}}
.tdeco-halo{animation:tdeco-halo 5s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes tdeco-halo{0%,100%{opacity:.75;transform:scale(1)}50%{opacity:1;transform:scale(1.06)}}
.tdeco-shine{animation:tdeco-shine 2.2s ease-in-out infinite}
@keyframes tdeco-shine{0%,100%{opacity:.15;transform:translateX(0)}50%{opacity:.9;transform:translateX(3px)}}
.tdeco-boat{position:absolute;left:-60px;bottom:30px;animation:tdeco-boat 120s linear infinite}
@keyframes tdeco-boat{from{transform:translateX(0)}to{transform:translateX(var(--tdeco-run,calc(100vw + 120px)))}}
.tdeco-boat svg{animation:tdeco-boatbob 4s ease-in-out infinite;transform-origin:50% 100%}
@keyframes tdeco-boatbob{0%,100%{transform:rotate(-2deg) translateY(0)}50%{transform:rotate(2deg) translateY(2px)}}
.tdeco-gulls{position:absolute;right:-80px;bottom:120px;opacity:0;animation:tdeco-gulls 38s linear infinite}
@keyframes tdeco-gulls{0%{transform:translate(0,0);opacity:0}3%{opacity:.9}30%{transform:translate(calc(-1 * var(--tdeco-run,calc(100vw + 160px))),-40px);opacity:.9}31%,100%{opacity:0;transform:translate(calc(-1 * var(--tdeco-run,calc(100vw + 160px))),-40px)}}
.tdeco-gull{animation:tdeco-flap .5s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}
@keyframes tdeco-flap{from{transform:scaleY(1)}to{transform:scaleY(-.35)}}
.tdeco-palm{animation:tdeco-palm 6s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 60%}
@keyframes tdeco-palm{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg)}}
.tdeco-crab{animation:tdeco-crab 9s ease-in-out infinite}
@keyframes tdeco-crab{0%,100%{transform:translateX(0)}20%{transform:translateX(-26px)}30%{transform:translateX(-26px)}55%{transform:translateX(14px)}70%{transform:translateX(14px)}}
.tdeco-foam{animation:tdeco-foam 5s ease-in-out infinite}
@keyframes tdeco-foam{0%,100%{transform:translate(0,0);opacity:.9}50%{transform:translate(-10px,4px);opacity:.45}}
@media (prefers-reduced-motion: reduce){.tdeco-ray,.tdeco-wv,.tdeco-surf,.tdeco-surfbob,.tdeco-halo,.tdeco-shine,.tdeco-sea .tdeco-bob,.tdeco-boat,.tdeco-boat svg,.tdeco-gulls,.tdeco-gull,.tdeco-palm,.tdeco-crab,.tdeco-foam{animation:none}.tdeco-surf,.tdeco-gulls{display:none}}`;
}

function waveTile(top, bottom, crest, amp, h, foam) {
  const id = "w" + top.slice(1);
  let dots = "";
  if (foam) for (let k = 0; k < 7; k++) dots += `<circle cx="${18 + k * 33}" cy="${(amp + 6 + (k % 3) * 3).toFixed(1)}" r="${k % 2 ? 1.2 : 0.8}" fill="#ffffff" fill-opacity=".55"/>`;
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="${h}" viewBox="0 0 240 ${h}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><path d="M0,${amp} C40,0 80,0 120,${amp} C160,${amp * 2} 200,${amp * 2} 240,${amp} L240,${h} L0,${h} Z" fill="url(#${id})"/><path d="M0,${amp} C40,0 80,0 120,${amp} C160,${amp * 2} 200,${amp * 2} 240,${amp}" stroke="${crest}" stroke-width="2" stroke-opacity=".85" fill="none"/>${dots}</svg>`);
}

function palmFrond(ang, len, droop, c1, c2) {
  // Une palme : nervure courbe + folioles en dents de scie des deux côtés.
  const ex = Math.cos(ang) * len, ey = Math.sin(ang) * len + droop;
  const cx = Math.cos(ang) * len * 0.5, cy = Math.sin(ang) * len * 0.5 - droop * 0.4;
  const pt = (t) => [(1 - t) * (1 - t) * 0 + 2 * (1 - t) * t * cx + t * t * ex, (1 - t) * (1 - t) * 0 + 2 * (1 - t) * t * cy + t * t * ey];
  let up = "", dn = "";
  const N = 9;
  for (let k = 1; k <= N; k++) {
    const t = k / (N + 1);
    const [x, y] = pt(t);
    const [x2, y2] = pt(Math.min(1, t + 0.06));
    const tx = x2 - x, ty = y2 - y, l = Math.hypot(tx, ty) || 1;
    const nx = -ty / l, ny = tx / l;
    const w = len * 0.2 * Math.sin(Math.PI * t) + 2;
    up += `M${x.toFixed(1)},${y.toFixed(1)} L${(x + nx * w + tx * 2.2).toFixed(1)},${(y + ny * w + ty * 2.2).toFixed(1)} L${(x2).toFixed(1)},${(y2).toFixed(1)} Z `;
    dn += `M${x.toFixed(1)},${y.toFixed(1)} L${(x - nx * w + tx * 2.2).toFixed(1)},${(y - ny * w + ty * 2.2).toFixed(1)} L${(x2).toFixed(1)},${(y2).toFixed(1)} Z `;
  }
  return `<path d="${up}" fill="${c1}"/><path d="${dn}" fill="${c2}"/><path d="M0,0 Q${cx.toFixed(1)},${cy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}" stroke="#1d5e36" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
}

function summerBeach() {
  const r = rnd(77);
  let specks = "";
  for (let i = 0; i < 70; i++) {
    const x = 120 + r() * 480, y = 110 + r() * 88;
    if (y < 190 - (x - 60) * 0.2) continue;
    specks += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.6 + r() * 1.1).toFixed(1)}" fill="${r() < 0.5 ? "#d9a35a" : "#fff3d1"}" opacity=".7"/>`;
  }
  const fronds = [[-2.9, 78, 26], [-2.45, 86, 16], [-1.95, 70, 6], [-1.2, 72, 8], [-0.7, 88, 18], [-0.2, 78, 28]]
    .map(([a, l, d], i) => palmFrond(a, l, d, i % 2 ? "#2f9e5b" : "#3cb371", i % 2 ? "#1f7a45" : "#26804a")).join("");
  const umb = Array.from({ length: 6 }, (_, k) => {
    const a0 = Math.PI + (k * Math.PI) / 6, a1 = Math.PI + ((k + 1) * Math.PI) / 6;
    return `<path d="M0,0 L${(Math.cos(a0) * 62).toFixed(1)},${(Math.sin(a0) * 30).toFixed(1)} Q${(Math.cos((a0 + a1) / 2) * 58).toFixed(1)},${(Math.sin((a0 + a1) / 2) * 24 + 6).toFixed(1)} ${(Math.cos(a1) * 62).toFixed(1)},${(Math.sin(a1) * 30).toFixed(1)} Z" fill="${k % 2 ? "#fff4e0" : "#ff6b6b"}"/>`;
  }).join("");
  return `<svg width="390" height="130" viewBox="0 0 600 200" aria-hidden="true" style="overflow:visible">
<defs>
<linearGradient id="tsand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe3ad"/><stop offset="1" stop-color="#e9b764"/></linearGradient>
<linearGradient id="ttrunk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a4a2a"/><stop offset=".5" stop-color="#a8743f"/><stop offset="1" stop-color="#6b3f22"/></linearGradient>
<radialGradient id="tball" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></radialGradient>
</defs>
<path d="M30 200 C80 160 150 132 250 122 C360 112 480 104 600 92 L600 200 Z" fill="#d9a35a" opacity=".55"/>
<path d="M58 200 C100 166 170 140 260 130 C370 118 490 108 600 98 L600 200 Z" fill="url(#tsand)"/>
<path class="tdeco-foam" d="M40 200 C84 166 150 140 250 128" stroke="#ffffff" stroke-width="3" stroke-linecap="round" fill="none" stroke-opacity=".8"/>
${specks}
<g transform="translate(520,-6)">
<path d="M8 196 C14 150 6 100 26 52" stroke="url(#ttrunk)" stroke-width="13" fill="none" stroke-linecap="round"/>
<path d="M8 196 C14 150 6 100 26 52" stroke="#5a3418" stroke-width="13" stroke-dasharray="2 9" fill="none" opacity=".45"/>
<g class="tdeco-palm"><g transform="translate(26,52)">${fronds}<circle cx="-5" cy="7" r="6" fill="#6b3f22"/><circle cx="5" cy="9" r="6" fill="#5a3418"/><circle cx="0" cy="3" r="5.5" fill="#7a4a2a"/></g></g>
</g>
<ellipse cx="402" cy="170" rx="58" ry="9" fill="#b9853f" opacity=".35"/>
<g transform="translate(390,58)"><line x1="0" y1="0" x2="10" y2="112" stroke="#f4efe6" stroke-width="3.5"/>${umb}<path d="M-62 0 Q-52 8 -41 4 Q-31 10 -21 5 Q-10 11 0 6 Q10 11 21 5 Q31 10 41 4 Q52 8 62 0" fill="none" stroke="#e04f4f" stroke-width="1.5"/><circle r="3.5" fill="#f4efe6"/></g>
<g transform="translate(262,110)"><path d="M0 62 L30 14 L92 14" stroke="#9b6a3c" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 62 L46 26 M76 62 L86 14" stroke="#9b6a3c" stroke-width="4" stroke-linecap="round"/>
<path d="M30 14 L92 14 L72 40 L12 40 Z" fill="#2ec4b6"/><path d="M40 14 L22 40 M54 14 L36 40 M68 14 L50 40 M82 14 L64 40" stroke="#fff4e0" stroke-width="6"/></g>
<g transform="translate(410,172) skewX(-24)"><rect width="84" height="20" rx="3" fill="#ffd166"/><path d="M10 0 V20 M24 0 V20 M60 0 V20 M74 0 V20" stroke="#ff6b6b" stroke-width="5"/><path d="M0 4 H84 M0 16 H84" stroke="#fff4e0" stroke-width="1.5" opacity=".7"/></g>
<g transform="translate(222,160)"><circle r="15" fill="#fff4e0"/><path d="M0 -15 A15 15 0 0 1 15 0 L0 0 Z" fill="#ff6b6b"/><path d="M0 0 L0 15 A15 15 0 0 1 -15 0 Z" fill="#4cc9f0"/><path d="M-15 0 A15 15 0 0 1 0 -15 L0 0 Z" fill="#ffd166"/><circle r="15" fill="url(#tball)"/><circle r="3" fill="#fff"/></g>
<g transform="translate(150,136)">
<rect x="0" y="22" width="56" height="30" fill="#e8bd6e"/><rect x="0" y="22" width="56" height="30" fill="#c99a48" opacity=".25" transform="translate(40,0) scale(.3,1)"/>
<rect x="8" y="2" width="20" height="22" fill="#efca7e"/><path d="M8 2 h4 v-4 h4 v4 h4 v-4 h4 v4 h4" fill="#efca7e"/>
<path d="M0 22 h5 v-4 h6 v4 h6 v-4 h6 v4 h6 v-4 h6 v4 h6 v-4 h6 v4 h4" fill="#e8bd6e"/>
<rect x="34" y="10" width="16" height="14" fill="#e8bd6e"/><path d="M34 10 h4 v-3 h4 v3 h4 v-3 h4 v3" fill="#e8bd6e"/>
<rect x="22" y="38" width="12" height="14" rx="6" fill="#b5843d"/><rect x="14" y="10" width="6" height="7" rx="3" fill="#c99a48"/>
<path d="M18 2 V-18" stroke="#7a4a2a" stroke-width="1.6"/><path d="M18 -18 L32 -13 L18 -8 Z" fill="#ff6b6b"/>
<g transform="translate(66,30)"><path d="M0 0 L18 0 L15 22 L3 22 Z" fill="#4cc9f0"/><path d="M0 0 Q9 -12 18 0" stroke="#2a9fc0" stroke-width="1.6" fill="none"/><rect x="-1" y="-2" width="20" height="4" rx="2" fill="#2a9fc0"/></g>
</g>
<g transform="translate(106,182)"><g class="tdeco-crab"><ellipse rx="11" ry="7" fill="#ff6b4a"/><ellipse cx="-2" cy="-2" rx="6" ry="3" fill="#ff9a7a" opacity=".6"/><path d="M-4 -6 V-11 M4 -6 V-11" stroke="#ff6b4a" stroke-width="1.6"/><circle cx="-4" cy="-12" r="2.2" fill="#fff"/><circle cx="4" cy="-12" r="2.2" fill="#fff"/><circle cx="-4" cy="-12" r="1.1" fill="#1c1414"/><circle cx="4" cy="-12" r="1.1" fill="#1c1414"/>
<path d="M-11 -2 Q-18 -10 -14 -15 M11 -2 Q18 -10 14 -15 M-9 3 l-7 4 M-8 5 l-5 6 M9 3 l7 4 M8 5 l5 6" stroke="#ff6b4a" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="-14" cy="-16" r="3.2" fill="#ff6b4a"/><circle cx="14" cy="-16" r="3.2" fill="#ff6b4a"/></g></g>
<g transform="translate(340,188) rotate(18)"><path d="M0,-9 L2.6,-3 9,-2.8 4,1.4 5.6,7.6 0,4 -5.6,7.6 -4,1.4 -9,-2.8 -2.6,-3Z" fill="#ff9f43"/><circle r="1.4" fill="#ffd166"/></g>
<g transform="translate(560,184)"><path d="M0,-7 L-8,4 Q0,9 8,4 Z" fill="#ffd1dc"/><path d="M0,-7 L-4,6 M0,-7 L0,7 M0,-7 L4,6" stroke="#e8a0b4" stroke-width="1"/></g>
</svg>`;
}

const SUN = `<svg width="150" height="80" viewBox="0 0 150 80" aria-hidden="true" style="overflow:visible">
<defs><radialGradient id="tsunh" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffb347" stop-opacity=".5"/><stop offset=".6" stop-color="#ff7e5f" stop-opacity=".15"/><stop offset="1" stop-color="#ff7e5f" stop-opacity="0"/></radialGradient>
<linearGradient id="tsun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1b5"/><stop offset=".5" stop-color="#ffc35c"/><stop offset="1" stop-color="#ff7e5f"/></linearGradient>
<mask id="tsunm"><rect x="0" y="0" width="150" height="80" fill="#fff"/><rect x="40" y="50" width="70" height="2.5" fill="#000"/><rect x="40" y="57" width="70" height="3.5" fill="#000"/><rect x="40" y="65" width="70" height="4.5" fill="#000"/></mask></defs>
<ellipse class="tdeco-halo" cx="75" cy="58" rx="80" ry="52" fill="url(#tsunh)"/>
<circle cx="75" cy="58" r="30" fill="url(#tsun)" mask="url(#tsunm)"/>
</svg>`;

const BOAT = `<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><path d="M17 3 V26" stroke="#e8e2d6" stroke-width="1.4"/><path d="M17 4 L17 24 L4 24 Z" fill="#fff4e0"/><path d="M18 8 L18 24 L28 24 Z" fill="#ff6b6b"/><path d="M3 26 H31 L27 32 H7 Z" fill="#2b3a55"/></svg>`;
const GULL = (s) => `<svg width="${26 * s}" height="${12 * s}" viewBox="0 0 26 12" style="overflow:visible"><path class="tdeco-gull" d="M1 4 Q7 -1 13 6 Q19 -1 25 4" stroke="#f4f1ea" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// Rayons de soleil qui tombent des deux côtés de l'écran (été seulement).
export function raysHtml(theme, position = "fixed") {
  if (theme !== "ete") return "";
  return `<div class="tdeco-rays" style="position:${position};z-index:${position === "fixed" ? -9 : 2}" aria-hidden="true"><div class="tdeco-ray l"></div><div style="position:absolute;inset:0;transform:scaleX(-1)"><div class="tdeco-ray l" style="animation-delay:-6s"></div></div></div>`;
}

export function groundHtml(theme, opts = {}) {
  if (EXTRA[theme]) return EXTRA[theme].ground(opts);
  if (theme === "ete") {
    const glitter = Array.from({ length: 8 }, (_, k) => {
      const w = 34 - k * 3;
      return `<rect x="${(-w / 2 + (k % 2 ? 4 : -4)).toFixed(1)}" y="${4 + k * 5}" width="${w}" height="1.8" rx=".9" fill="#ffe8a8" class="tdeco-shine" style="animation-delay:${(k * 0.23).toFixed(2)}s"/>`;
    }).join("");
    return `<div style="position:absolute;left:30%;bottom:26px">${SUN}</div>
<div class="tdeco-boat">${BOAT}</div>
<div class="tdeco-gulls"><div style="display:flex;gap:16px;align-items:flex-end">${GULL(1)}<div style="margin-bottom:14px">${GULL(0.75)}</div></div></div>
<div class="tdeco-sea">
<div class="tdeco-wv a" style='background-image:${waveTile("#0f7fa3", "#0a4c6a", "#6fd6e6", 7, 48)}'></div>
<svg width="80" height="48" style="position:absolute;left:calc(30% + 35px);bottom:0;overflow:visible" aria-hidden="true">${glitter}</svg>
<div class="tdeco-wv b tdeco-bob" style='background-image:${waveTile("#169bbd", "#0d6f93", "#a8f0f7", 6, 36)}'></div>
<div class="tdeco-wv c" style='background-image:${waveTile("#33c6da", "#1a9fbe", "#ffffff", 5, 22, 1)}'></div>
</div>
<div class="tdeco-surf">${SURFER}</div>
<div style="position:absolute;right:0;bottom:0">${summerBeach()}</div>`;
  }
  if (theme === "paques") {
    const r = rnd(5);
    let blades = "";
    for (let i = 0; i < 160; i++) {
      const x = (i / 160) * 1200 + r() * 6;
      const h = 8 + r() * 16;
      blades += `<path d="M${x.toFixed(1)},${(66 - r() * 6).toFixed(1)} q${(2 - r() * 4).toFixed(1)},-${(h / 2).toFixed(1)} ${(r() * 6 - 3).toFixed(1)},-${h.toFixed(1)}" stroke="${r() < 0.5 ? "#5fbf5a" : "#7ad06f"}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    }
    let flowers = "";
    const fc = ["#fbcfe8", "#fde68a", "#ffffff", "#c4b5fd"];
    for (let i = 0; i < 26; i++) {
      const x = r() * 1200;
      const y = 60 + r() * 22;
      const c = fc[Math.floor(r() * fc.length)];
      flowers += `<g transform="translate(${x.toFixed(0)},${y.toFixed(0)})"><circle cx="-3" r="3" fill="${c}"/><circle cx="3" r="3" fill="${c}"/><circle cy="-3" r="3" fill="${c}"/><circle cy="3" r="3" fill="${c}"/><circle r="2" fill="#f59e0b"/></g>`;
    }
    const scene = `<svg width="380" height="250" viewBox="0 0 380 250" aria-hidden="true">
<g transform="translate(206,150)">
<path d="M10 40 Q76 -36 142 40" stroke="#a36a3a" stroke-width="7" fill="none"/><path d="M10 40 Q76 -36 142 40" stroke="#c98b52" stroke-width="3" fill="none"/>
${EGG(36, 36, "#f9a8c9", -18)}${EGG(58, 30, "#a7f3d0", 8)}${EGG(80, 33, "#fde68a", -6)}${EGG(102, 31, "#c4b5fd", 14)}${EGG(122, 38, "#bfdbfe", -10)}
<path d="M4 40 H148 L136 92 H16 Z" fill="#b97a44"/><g stroke="#8f5a2e" stroke-width="2" opacity=".7"><path d="M8 54 H144 M11 68 H141 M14 82 H138"/><path d="M30 40 L34 92 M56 40 L58 92 M82 40 L82 92 M108 40 L106 92 M132 40 L128 92"/></g>
<path d="M60 44 q16 -14 32 0 q-16 10 -32 0Z" fill="#f472b6"/><circle cx="76" cy="44" r="4" fill="#ec4899"/>
</g>
${EGG(170, 222, "#fde68a", 20, 0.9)}${EGG(30, 228, "#a7f3d0", -25, 0.85)}${EGG(120, 230, "#f9a8c9", 10, 0.8)}
<g transform="translate(60,175)"><path d="M0 50 q-6 -30 8 -50" stroke="#5fbf5a" stroke-width="3" fill="none"/><g transform="translate(8,0)"><circle cx="-6" r="7" fill="#fde68a"/><circle cx="6" r="7" fill="#fde68a"/><circle cy="-6" r="7" fill="#fde68a"/><circle cy="6" r="7" fill="#fde68a"/><circle r="5" fill="#f59e0b"/></g></g>
</svg>`;
    return `<svg width="100%" height="90" viewBox="0 0 1200 90" preserveAspectRatio="none" style="position:absolute;bottom:0"><path d="M0,62 C120,50 220,68 340,58 C470,48 560,70 700,60 C820,52 930,68 1060,56 C1120,52 1170,58 1200,55 L1200,90 L0,90 Z" fill="#4fae4c"/><path d="M0,72 C150,64 300,80 460,70 C640,60 820,82 1000,70 C1100,64 1160,72 1200,68 L1200,90 L0,90 Z" fill="#3f9a3e"/>${blades}${flowers}</svg>
<div style="position:absolute;right:0;bottom:4px">${scene}</div>
<div class="tdeco-bunnyrun">${BUNNY}</div>`;
  }
  if (theme === "halloween") {
    const scene = `<svg width="400" height="250" viewBox="0 0 400 250" aria-hidden="true">
<defs><radialGradient id="tpk" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#ff8a1f" stop-opacity="0"/></radialGradient></defs>
<g transform="translate(248,40)"><path d="M40 190 C38 140 44 100 36 60 C30 40 40 20 34 0" stroke="#45364c" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M37 90 C60 76 74 60 96 56 M38 120 C18 104 4 96 -16 98 M35 60 C20 48 12 34 0 28 M36 40 C52 30 60 18 76 14" stroke="#45364c" stroke-width="4" fill="none" stroke-linecap="round"/></g>
<g transform="translate(60,128)"><path d="M0 92 V20 Q0 0 26 0 Q52 0 52 20 V92Z" fill="#5d5868"/><path d="M0 92 V20 Q0 0 26 0 Q52 0 52 20 V92Z" fill="none" stroke="#3c3846" stroke-width="2"/><text x="26" y="36" text-anchor="middle" font-family="serif" font-size="14" font-weight="700" fill="#2e2a36">RIP</text><path d="M14 52 H38 M14 60 H34" stroke="#3c3846" stroke-width="2"/></g>
<g transform="translate(150,150)"><rect x="12" y="0" width="12" height="70" fill="#4d4858"/><rect x="0" y="16" width="36" height="11" fill="#4d4858"/></g>
<g transform="translate(196,176)"><path d="M0 50 V16 Q0 0 18 0 Q36 0 36 16 V50Z" fill="#5d5868" transform="rotate(-8 18 50)"/></g>
<g transform="translate(110,188)"><path d="M-30 34 Q0 8 30 34Z" fill="#3a2a22"/>
<g class="tdeco-arm"><path d="M0 26 L3 -6" stroke="#ece6d8" stroke-width="5" stroke-linecap="round"/><path d="M3 -6 L8 -30" stroke="#ece6d8" stroke-width="4.5" stroke-linecap="round"/><circle cx="3" cy="-6" r="3.2" fill="#ece6d8"/>
<g transform="translate(8,-32)"><ellipse rx="6" ry="5" fill="#ece6d8"/><path d="M-5 -3 L-9 -12 L-7 -18 M-2 -4 L-3 -15 L-1 -22 M1 -4 L3 -15 L4 -22 M4 -3 L8 -12 L9 -18 M5 1 L11 -2 L14 -7" stroke="#ece6d8" stroke-width="2.4" fill="none" stroke-linecap="round"/></g></g></g>
<g transform="translate(300,200)"><circle cx="0" cy="0" r="40" fill="url(#tpk)" class="tdeco-glow"/><ellipse cx="0" cy="6" rx="24" ry="19" fill="#ff8a1f"/><path d="M-11 -12 Q-18 6 -11 24 M11 -12 Q18 6 11 24 M0 -13 V25" stroke="#d06a10" stroke-width="1.6" fill="none"/><rect x="-3" y="-18" width="6" height="8" rx="1" fill="#3a5a2a"/><path d="M-12 0 l5 -6 l5 6Z M2 0 l5 -6 l5 6Z M-12 10 q12 9 24 0 l-4 3 l-4 -3 l-4 3 l-4 -3 l-4 3Z" fill="#ffe08a" class="tdeco-glow"/></g>
<g transform="translate(352,214) scale(.7)"><ellipse cx="0" cy="6" rx="24" ry="19" fill="#ff8a1f"/><rect x="-3" y="-18" width="6" height="8" rx="1" fill="#3a5a2a"/><path d="M-12 0 l5 -6 l5 6Z M2 0 l5 -6 l5 6Z M-10 10 q10 8 20 0Z" fill="#ffe08a" class="tdeco-glow"/></g>
<g transform="translate(26,206) scale(.6)"><ellipse cx="0" cy="6" rx="24" ry="19" fill="#ff8a1f"/><rect x="-3" y="-18" width="6" height="8" rx="1" fill="#3a5a2a"/></g>
</svg>`;
    return `<svg width="100%" height="90" viewBox="0 0 1200 90" preserveAspectRatio="none" style="position:absolute;bottom:0"><path d="M0,62 C120,52 220,70 340,60 C470,50 560,72 700,62 C820,54 930,70 1060,58 C1120,54 1170,60 1200,57 L1200,90 L0,90 Z" fill="#4a3428"/><path d="M0,62 C120,52 220,70 340,60 C470,50 560,72 700,62 C820,54 930,70 1060,58 C1120,54 1170,60 1200,57" fill="none" stroke="#6b4a36" stroke-width="2"/><path d="M0,74 C150,66 300,82 460,72 C640,62 820,84 1000,72 C1100,66 1160,74 1200,70 L1200,90 L0,90 Z" fill="#33241c"/></svg>
<div class="tdeco-fog"></div>
<div style="position:absolute;right:0;bottom:4px">${scene}</div>
<div class="tdeco-reaper">${REAPER}</div>`;
  }
  const scene = `<svg width="380" height="250" viewBox="0 0 380 250" aria-hidden="true"><defs>${TOWER_DEFS}</defs>${TOWER.replace("ROOF", SNOW_ROOF)}
<g transform="translate(150,150)">
<line x1="10" y1="36" x2="-8" y2="22" stroke="#5b3a24" stroke-width="2.5"/><line x1="44" y1="36" x2="62" y2="24" stroke="#5b3a24" stroke-width="2.5"/>
<circle cx="27" cy="72" r="24" fill="#f4f7ff"/><circle cx="27" cy="34" r="17" fill="#f4f7ff"/><circle cx="27" cy="6" r="13" fill="#f4f7ff"/>
<rect x="15" y="-16" width="24" height="15" rx="2" fill="#1c1c22"/><rect x="11" y="-3" width="32" height="4" rx="2" fill="#1c1c22"/><rect x="15" y="-7" width="24" height="3" fill="#d8344a"/>
<circle cx="22" cy="4" r="1.8" fill="#1c1c22"/><circle cx="32" cy="4" r="1.8" fill="#1c1c22"/><path d="M27 8 L38 10 L27 11Z" fill="#f08a2c"/>
<path d="M13 19 Q27 26 41 19 L41 24 Q27 31 13 24Z" fill="#d8344a"/><rect x="34" y="22" width="6" height="16" rx="2" fill="#b8263b"/>
<circle cx="27" cy="30" r="1.8" fill="#1c1c22"/><circle cx="27" cy="38" r="1.8" fill="#1c1c22"/></g>
<g transform="translate(14,150)">
<polygon points="20,0 2,34 38,34" fill="#1f7a45"/><polygon points="20,18 -2,56 42,56" fill="#1c6e3f"/><polygon points="20,38 -6,82 46,82" fill="#196338"/>
<rect x="16" y="82" width="8" height="10" fill="#5b3a24"/><circle cx="12" cy="50" r="2.5" fill="#ff4d5e"/><circle cx="28" cy="66" r="2.5" fill="#5cc8ff"/><circle cx="22" cy="30" r="2" fill="#ffd15c"/>
<path d="M2 34 Q20 28 38 34 L30 36 Q20 32 10 36Z M-2 56 Q20 50 42 56 L32 58 Q20 54 8 58Z" fill="#f4f7ff"/>
<polygon points="20,-9 22.5,-3 29,-3 24,1 26,7 20,3.5 14,7 16,1 11,-3 17.5,-3" fill="#ffd15c"/></g>
<g transform="translate(66,196)"><rect x="0" y="12" width="30" height="24" fill="#d8344a"/><rect x="12" y="12" width="6" height="24" fill="#ffd15c"/><path d="M15 12 Q6 2 9 10 M15 12 Q24 2 21 10" stroke="#ffd15c" stroke-width="3" fill="none"/>
<rect x="34" y="20" width="24" height="16" fill="#4aa3e0"/><rect x="43" y="20" width="6" height="16" fill="#fff"/><rect x="62" y="24" width="18" height="12" fill="#5ee38a"/><rect x="69" y="24" width="4" height="12" fill="#d8344a"/></g>
<g transform="translate(20,232)"><rect x="0" y="0" width="22" height="16" fill="#e9b949"/><rect x="9" y="0" width="4" height="16" fill="#d8344a"/></g></svg>`;
  return `<svg width="100%" height="90" viewBox="0 0 1200 90" preserveAspectRatio="none" style="position:absolute;bottom:0"><path d="M0,62 C120,48 220,70 340,58 C470,44 560,72 700,60 C820,50 930,70 1060,56 C1120,50 1170,58 1200,54 L1200,90 L0,90 Z" fill="#eef4ff" opacity="0.92"/></svg>
<div style="position:absolute;right:0;bottom:4px">${scene}</div>
<div class="tdeco-reindeer">${REINDEER}</div>`;
}

// ---------- CSS commun (animations) ----------
// ---------- Cadres de photo de profil (un par thème) ----------
// SVG posé par-dessus l'avatar rond : le cercle de la photo va de 0 à 100,
// le cadre déborde un peu tout autour (de -20 à 120).
export function frameHtml(theme) {
  const ringAt = (r, c, w, extra = "") => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${c}" stroke-width="${w}" ${extra}/>`;
  const onCircle = (deg, r = 52) => [50 + Math.cos((deg * Math.PI) / 180) * r, 50 + Math.sin((deg * Math.PI) / 180) * r];
  let g = "";
  if (theme === "noel") {
    g += ringAt(52, "#eef4ff", 4) + ringAt(55, "#c8102e", 1.6, 'stroke-dasharray="6 5"');
    g += `<path d="M16 12 Q50 -16 84 12 Q79 15 74 10 Q69 16 62 9 Q56 14 50 7 Q44 14 38 9 Q31 16 26 10 Q21 15 16 12Z" fill="#f6f9ff"/>`;
    g += `<g transform="translate(84,86) rotate(-20)"><path d="M0 0 C-8 -6 -18 -4 -24 4 C-18 4 -16 8 -12 8 C-14 12 -8 14 -4 10 C-2 14 2 12 0 0Z" fill="#1f7a45"/><path d="M0 0 C6 -8 18 -10 24 -2 C18 -2 18 4 14 4 C16 8 10 10 6 6 C4 10 0 8 0 0Z" fill="#26904f"/><circle cx="-2" cy="-4" r="4" fill="#d8344a"/><circle cx="5" cy="-2" r="4" fill="#e23b52"/><circle cx="1" cy="3" r="4" fill="#c22a40"/><circle cx="-1" cy="-5" r="1.2" fill="#fff" opacity=".7"/></g>`;
    for (const [x, y, s] of [[2, 40, 3], [104, 30, 2.5], [96, 6, 2], [-4, 70, 2]]) g += `<g stroke="#fff" stroke-width="1" class="tdeco-twk"><path d="M${x - s} ${y}H${x + s}M${x} ${y - s}V${y + s}M${x - s * 0.7} ${y - s * 0.7}L${x + s * 0.7} ${y + s * 0.7}M${x - s * 0.7} ${y + s * 0.7}L${x + s * 0.7} ${y - s * 0.7}"/></g>`;
  } else if (theme === "paques") {
    g += ringAt(52, "#fde68a", 3);
    const cols = ["#f9a8d4", "#c4b5fd", "#ffffff", "#a7f3d0", "#fde68a"];
    for (let k = 0; k < 9; k++) {
      const [x, y] = onCircle(200 + k * 17.5, 53);
      if (k % 2 === 0) g += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="6" ry="3" fill="#7ad06f" transform="rotate(${200 + k * 17.5 + 60} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
      g += `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${(Math.cos((a * Math.PI) / 180) * 4).toFixed(1)}" cy="${(Math.sin((a * Math.PI) / 180) * 4).toFixed(1)}" r="3.4" fill="${cols[k % 5]}"/>`).join("")}<circle r="2.4" fill="#fbbf24"/></g>`;
    }
    g += `<g transform="translate(88,88) rotate(15)"><ellipse rx="9" ry="12" fill="#c4b5fd"/><path d="M-9 -1 l3 -3 l3 3 l3 -3 l3 3 l3 -3 l3 3" stroke="#fff" stroke-width="1.6" fill="none"/><circle cx="-3" cy="5" r="1.4" fill="#fff"/><circle cx="3" cy="5" r="1.4" fill="#fff"/></g>`;
  } else if (theme === "halloween") {
    g += ringAt(53, "#3d2459", 5) + ringAt(53, "#ff8a1f", 1.8);
    let web = "";
    for (let k = 0; k <= 4; k++) { const a = 180 + k * 22.5; web += `M0 0 L${(Math.cos((a * Math.PI) / 180) * 34).toFixed(1)} ${(Math.sin((a * Math.PI) / 180) * 34).toFixed(1)} `; }
    for (const rr of [10, 20, 30]) web += `M${-rr} 0 Q${(-rr * 0.8).toFixed(1)} ${(-rr * 0.45).toFixed(1)} ${(-rr * 0.71).toFixed(1)} ${(-rr * 0.71).toFixed(1)} Q${(-rr * 0.45).toFixed(1)} ${(-rr * 0.8).toFixed(1)} 0 ${-rr} `;
    g += `<path d="${web}" transform="translate(16,16) scale(-1,-1) rotate(180)" stroke="#d8d2e6" stroke-opacity=".75" stroke-width=".9" fill="none"/>`;
    g += `<g transform="translate(88,90)"><ellipse rx="13" ry="10" fill="#ff8a1f"/><path d="M-6 -10 Q-10 0 -6 10 M6 -10 Q10 0 6 10" stroke="#d06a10" stroke-width="1.2" fill="none"/><rect x="-1.5" y="-14" width="3" height="5" fill="#3a5a2a"/><path d="M-6 -2 l2.5 -3 l2.5 3Z M1 -2 l2.5 -3 l2.5 3Z M-5 3 q5 4 10 0Z" fill="#ffe08a" class="tdeco-glow"/></g>`;
    g += `<g transform="translate(96,8)" class="tdeco-twk"><path d="M-3 0 Q-8 -6 -14 -1 Q-10 0 -9 3 Q-6 1 -3 2Z M3 0 Q8 -6 14 -1 Q10 0 9 3 Q6 1 3 2Z" fill="#2a2035"/><circle r="3" fill="#2a2035"/></g>`;
  } else if (theme === "ete") {
    g += ringAt(52, "#2ec4b6", 3.5) + ringAt(56, "#ffd166", 1.4, 'stroke-dasharray="2 6" stroke-linecap="round"');
    g += `<g transform="translate(10,90)"><path d="M0 0 C-4 -14 4 -26 18 -30 C10 -20 8 -10 0 0Z" fill="#26804a"/><path d="M0 0 C10 -8 24 -6 32 2 C20 0 10 2 0 0Z" fill="#3cb371"/>`;
    g += `<g transform="translate(6,-6)">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-6" rx="4.6" ry="6.6" fill="#ff5d73" transform="rotate(${a})"/>`).join("")}<circle r="3.4" fill="#c9184a"/><path d="M0 0 L5 -7" stroke="#ffd166" stroke-width="1.2"/></g></g>`;
    g += `<g transform="translate(92,8)"><circle r="8" fill="#ffd166"/><g stroke="#ffd166" stroke-width="2" stroke-linecap="round" class="tdeco-twk">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<line x1="${(Math.cos((a * Math.PI) / 180) * 11).toFixed(1)}" y1="${(Math.sin((a * Math.PI) / 180) * 11).toFixed(1)}" x2="${(Math.cos((a * Math.PI) / 180) * 15).toFixed(1)}" y2="${(Math.sin((a * Math.PI) / 180) * 15).toFixed(1)}"/>`).join("")}</g></g>`;
  } else if (theme === "nouvelan") {
    g += `<defs><linearGradient id="tfgold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#e9c46a"/><stop offset="1" stop-color="#b8862f"/></linearGradient></defs>`;
    g += ringAt(52, "url(#tfgold)", 4) + ringAt(57, "#e8ecf4", 1, 'stroke-opacity=".6"');
    for (const [x, y, r] of [[96, 4, 6], [104, 22, 3.5], [-2, 86, 5], [8, 100, 3], [84, 102, 4]]) g += `<g class="tdeco-twk" style="animation-delay:${((x + y) % 7) * 0.2}s">${star5(x, y, r, "#f7e1a0", 0.4)}</g>`;
    for (let k = 0; k < 8; k++) { const [x, y] = onCircle(150 + k * 9, 58); g += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="3.5" height="1.8" fill="${["#f2d27a", "#e8ecf4", "#ff8fd1", "#7fd6ff"][k % 4]}" transform="rotate(${k * 37} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }
  } else if (theme === "valentin") {
    g += ringAt(52, "#ff8fab", 2.4);
    for (let k = 0; k < 14; k++) { const [x, y] = onCircle(k * (360 / 14) - 90, 53); g += heart(x, y - 2, 0.42, k % 2 ? "#e2335f" : "#ffd1dc"); }
    g += `<g class="tdeco-beat">${heart(88, 82, 1.4, "#e2335f")}</g>`;
  } else if (theme === "juillet") {
    const arc = (a0, a1, c) => { const [x0, y0] = onCircle(a0, 52), [x1, y1] = onCircle(a1, 52); return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A52 52 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${c}" stroke-width="5" fill="none"/>`; };
    g += arc(150, 270, "#1d3f9a") + arc(270, 390, "#ffffff") + arc(30, 150, "#c8102e");
    g += `<g transform="translate(90,90)">${cocarde(0, 0, 11)}<path d="M-5 9 l-4 13 l5 -4 l3 5Z M5 9 l4 13 l-5 -4 l-3 5Z" fill="#c8102e"/></g>`;
    for (const [x, y, c] of [[4, 8, "#1d3f9a"], [100, 2, "#c8102e"], [-6, 44, "#ffffff"]]) g += star5(x, y, 4, c);
  } else if (theme === "anniv") {
    const cols = ["#ff6b9a", "#ffd166", "#4cc9f0", "#7ed957", "#b388ff"];
    g += ringAt(52, "#ff6b9a", 3);
    for (let k = 0; k < 16; k++) { const [x, y] = onCircle(k * 22.5, 57); g += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="4" height="2" rx="1" fill="${cols[k % 5]}" transform="rotate(${k * 41} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }
    g += `<g transform="translate(84,6) rotate(24)"><defs><clipPath id="tfcone"><path d="M0 -26 L13 8 L-13 8Z"/></clipPath></defs><path d="M0 -26 L13 8 L-13 8Z" fill="#ff6b9a"/><g clip-path="url(#tfcone)" stroke="#ffd166" stroke-width="4"><path d="M-20 -8 L20 -14 M-20 4 L20 -2"/></g><ellipse cx="0" cy="8" rx="14" ry="3" fill="#e04f86"/><circle cx="0" cy="-26" r="4" fill="#ffd166"/></g>`;
    g += `<g transform="translate(6,96)">${balloonMini("#4cc9f0")}</g><g transform="translate(16,104)">${balloonMini("#ffd166")}</g>`;
  }
  return `<svg class="tdeco-frame" viewBox="-20 -20 140 140" aria-hidden="true" style="position:absolute;left:-20%;top:-20%;width:140%;height:140%;pointer-events:none;overflow:visible">${g}</svg>`;
}
const balloonMini = (c) => `<ellipse cx="0" cy="-8" rx="6" ry="7.5" fill="${c}"/><path d="M0 0 q-2 6 1 10" stroke="#fff" stroke-opacity=".6" stroke-width=".8" fill="none"/><ellipse cx="-2" cy="-11" rx="1.5" ry="2.2" fill="#fff" opacity=".45"/>`;

// (Code des nouveaux thèmes)
// =====================================================================
// ---------- Thèmes supplémentaires : Nouvel An, Saint-Valentin, -------
// ---------- 14 juillet et Anniversaire de l'agence ---------------------
// =====================================================================

const HEART_D = "M0 -2 C-2 -6 -8 -5 -8 0 C-8 5 -2 8 0 11 C2 8 8 5 8 0 C8 -5 2 -6 0 -2Z";
const heart = (x, y, s, c, extra = "") =>
  `<path d="${HEART_D}" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${s.toFixed(2)})" style="fill:${c}" ${extra}/>`;
const star5 = (x, y, rr, c, inner = 0.45) => {
  let p = "";
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const q = k % 2 ? rr * inner : rr;
    p += `${(x + q * Math.cos(a)).toFixed(1)},${(y + q * Math.sin(a)).toFixed(1)} `;
  }
  return `<polygon points="${p}" style="fill:${c}"/>`;
};
const cocarde = (x, y, rr) =>
  `<g transform="translate(${x},${y})"><circle r="${rr}" fill="#c8102e"/><circle r="${(rr * 0.68).toFixed(1)}" fill="#ffffff"/><circle r="${(rr * 0.36).toFixed(1)}" fill="#1d3f9a"/>` +
  Array.from({ length: 16 }, (_, k) => `<line x1="0" y1="${(-rr * 0.38).toFixed(1)}" x2="0" y2="${(-rr * 0.98).toFixed(1)}" stroke="rgba(0,0,0,.12)" stroke-width=".8" transform="rotate(${k * 22.5})"/>`).join("") +
  `</g>`;
const balloonSvg = (c, w = 34) =>
  `<svg width="${w}" height="${w * 2}" viewBox="-18 -22 36 72" style="overflow:visible"><path d="M0 18 Q-4 30 2 40 Q6 48 0 50" stroke="rgba(255,255,255,.55)" stroke-width="1" fill="none"/><ellipse cx="0" cy="-2" rx="15" ry="19" style="fill:${c}"/><path d="M-3 16 L3 16 L0 20Z" style="fill:${c}"/><ellipse cx="-6" cy="-9" rx="4" ry="6" fill="#fff" opacity=".35" transform="rotate(-20 -6 -9)"/></svg>`;
const heartBalloonSvg = (c, w = 34) =>
  `<svg width="${w}" height="${w * 2}" viewBox="-18 -22 36 72" style="overflow:visible"><path d="M0 18 Q-4 30 2 40 Q6 48 0 50" stroke="rgba(255,255,255,.55)" stroke-width="1" fill="none"/><path d="M0 -8 C-4 -18 -17 -16 -17 -4 C-17 6 -6 12 0 18 C6 12 17 6 17 -4 C17 -16 4 -18 0 -8Z" style="fill:${c}"/><ellipse cx="-8" cy="-8" rx="3.5" ry="5" fill="#fff" opacity=".35" transform="rotate(-25 -8 -8)"/></svg>`;

// Feu d'artifice en CSS : une fusée qui monte puis une gerbe qui s'ouvre.
function firework(xPct, h, c, dur, delay, size = 1) {
  const rays = Array.from({ length: 16 }, (_, k) => {
    const a = (k * Math.PI) / 8;
    return `<line x1="${(Math.cos(a) * 10).toFixed(1)}" y1="${(Math.sin(a) * 10).toFixed(1)}" x2="${(Math.cos(a) * 48).toFixed(1)}" y2="${(Math.sin(a) * 48).toFixed(1)}"/><circle cx="${(Math.cos(a) * 52).toFixed(1)}" cy="${(Math.sin(a) * 52).toFixed(1)}" r="2.4"/>`;
  }).join("");
  const dots = Array.from({ length: 8 }, (_, k) => {
    const a = (k * Math.PI) / 4 + 0.39;
    return `<circle cx="${(Math.cos(a) * 30).toFixed(1)}" cy="${(Math.sin(a) * 30).toFixed(1)}" r="1.8" fill="#fff"/>`;
  }).join("");
  const s = 120 * size;
  return `<div class="tdeco-fw" style="left:${xPct}%;bottom:${h}px;--h:${h}px;--d:${dur}s;--dl:${delay}s;color:${c}"><span class="rk"></span><svg class="bs" width="${s}" height="${s}" viewBox="-60 -60 120 120" style="left:${-s / 2}px;top:${-s / 2}px"><g stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="currentColor">${rays}</g>${dots}</svg></div>`;
}

// Silhouette de ville répétée (fenêtres allumées).
function skylineTile(seed, body, lit) {
  const r = rnd(seed);
  let g = "";
  let x = 0;
  while (x < 400) {
    const w = 26 + r() * 40;
    const h = 30 + r() * 70;
    g += `<rect x="${x.toFixed(1)}" y="${(110 - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${body}"/>`;
    if (r() < 0.3) g += `<rect x="${(x + w / 2 - 1).toFixed(1)}" y="${(110 - h - 12).toFixed(1)}" width="2" height="12" fill="${body}"/>`;
    for (let wy = 110 - h + 6; wy < 104; wy += 9)
      for (let wx = x + 5; wx < x + w - 6; wx += 8) if (r() < 0.28) g += `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="3.5" height="4.5" fill="${lit}" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`;
    x += w + 2 + r() * 6;
  }
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="110" viewBox="0 0 400 110">${g}</svg>`);
}

// Haut des cartes : même principe que la neige (motif répété, marge vide dessous).
function capsFrom(sel, caps) {
  return (
    `${sel.map((s) => s + "::before").join(",")}{content:"";position:absolute;left:0;right:0;top:0;height:34px;border-top-left-radius:inherit;border-top-right-radius:inherit;z-index:2;pointer-events:none;background:${caps[0]} 0 0/560px 40px repeat-x;opacity:.95}` +
    sel.map((s) => `${s}:nth-child(3n+2)::before{background-image:${caps[1]};background-position:-140px 0}${s}:nth-child(3n)::before{background-image:${caps[2]};background-position:-310px 0}`).join("")
  );
}
const capUrl = (shapes) => svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='560' height='40' viewBox='0 0 560 40'>${shapes}</svg>`);

function tinselCap(seed) {
  const r = rnd(seed);
  let g = `<rect width='560' height='3' fill='#e9c46a'/>`;
  for (let x = 1; x < 560; x += 2.2) {
    const len = 5 + r() * (r() < 0.15 ? 17 : 9);
    const c = r() < 0.62 ? (r() < 0.5 ? "#f2d27a" : "#d4a937") : r() < 0.5 ? "#e8ecf4" : "#b9c2d3";
    g += `<line x1='${x.toFixed(1)}' y1='2' x2='${(x + (r() - 0.5) * 2).toFixed(1)}' y2='${(2 + len).toFixed(1)}' stroke='${c}' stroke-width='1.2' stroke-linecap='round'/>`;
  }
  for (let k = 0; k < 10; k++) g += `<circle cx='${(r() * 560).toFixed(1)}' cy='${(4 + r() * 8).toFixed(1)}' r='1.3' fill='#fffbe8'/>`;
  return capUrl(g);
}
function laceCap(seed) {
  const r = rnd(seed);
  let g = `<rect width='560' height='5' fill='#ffe4ee'/>`;
  const step = 28;
  for (let x = 0; x < 560; x += step) {
    g += `<path d='M${x},4 Q${x + step / 2},${(22 + r() * 2).toFixed(1)} ${x + step},4 Z' fill='#ffe4ee'/>`;
    g += `<circle cx='${x + step / 2}' cy='10' r='2.6' fill='#000' fill-opacity='.0'/>`;
    g += `<circle cx='${x + step / 2}' cy='9' r='2.4' fill='#f9a8c4'/><circle cx='${x + 7}' cy='7' r='1.2' fill='#f9a8c4'/><circle cx='${x + step - 7}' cy='7' r='1.2' fill='#f9a8c4'/>`;
  }
  for (let k = 0; k < 4; k++) {
    const hx = 40 + r() * 480;
    g += `<path d='M0 -2 C-2 -6 -8 -5 -8 0 C-8 5 -2 8 0 11 C2 8 8 5 8 0 C8 -5 2 -6 0 -2Z' transform='translate(${hx.toFixed(1)},${(18 + r() * 4).toFixed(1)}) scale(.55)' fill='#e2335f'/>`;
  }
  return capUrl(g);
}
function buntingCap(seed) {
  const r = rnd(seed);
  let g = "";
  const step = 70;
  for (let x = 0; x < 560; x += step) {
    const d = 20 + r() * 4;
    const arc = (k) => `M${x},0 L${x + step},0 Q${x + step / 2},${(d * k * 1.9).toFixed(1)} ${x},0Z`;
    g += `<path d='${arc(1)}' fill='#c8102e'/><path d='${arc(0.72)}' fill='#ffffff'/><path d='${arc(0.42)}' fill='#1d3f9a'/>`;
    g += `<circle cx='${x}' cy='2' r='3.4' fill='#e9c46a'/>`;
  }
  return capUrl(`<g transform='translate(0,1.5)' fill='rgba(0,0,0,.25)'><rect width='560' height='3'/></g>${g}<rect width='560' height='2' fill='#e9c46a'/>`);
}
function icingCap(seed) {
  const r = rnd(seed);
  let x = 560;
  let d = "M0,0 H560 V6";
  while (x > 0) {
    const w = 14 + r() * 26;
    const nx = Math.max(0, x - w);
    const deep = r() < 0.3 ? 14 + r() * 12 : 5 + r() * 5;
    d += ` Q${(x + nx) / 2},${(6 + deep * 1.7).toFixed(1)} ${nx.toFixed(1)},${(6 + r() * 2).toFixed(1)}`;
    x = nx;
  }
  d += " Z";
  const cols = ["#ffd166", "#4cc9f0", "#7ed957", "#ff6b6b", "#b388ff", "#ffffff"];
  let sp = "";
  for (let k = 0; k < 40; k++) {
    const sx = r() * 560;
    sp += `<rect x='${sx.toFixed(1)}' y='${(2 + r() * 4).toFixed(1)}' width='4' height='1.6' rx='.8' fill='${cols[k % cols.length]}' transform='rotate(${Math.round(r() * 180)} ${sx.toFixed(1)} 4)'/>`;
  }
  return capUrl(`<path d='${d}' fill='rgba(0,0,0,0.25)' transform='translate(0,2)'/><path d='${d}' fill='#ffc2d9'/><rect width='560' height='3' fill='#ffe0ec'/>${sp}`);
}

const SKY_NY = skylineTile(5, "#171230", "#ffd98a");
const SKY_FR = skylineTile(9, "#161d36", "#ffe6a8");

const EIFFEL = `<svg width="86" height="210" viewBox="0 0 86 210" aria-hidden="true"><g fill="#232b4a"><path d="M43 0 L45 22 L47 56 L52 98 L57 122 L66 166 L80 210 L64 210 Q43 172 22 210 L6 210 L20 166 L29 122 L34 98 L39 56 L41 22Z"/><rect x="26" y="96" width="34" height="5"/><rect x="16" y="162" width="54" height="6"/><rect x="36" y="54" width="14" height="4"/></g>
<g stroke="#3a4570" stroke-width="1" fill="none"><path d="M36 100 L50 120 M50 100 L36 120 M28 126 L58 160 M58 126 L28 160"/></g>
<g fill="#ffe6a8" class="tdeco-twk"><circle cx="43" cy="20" r="1.6"/><circle cx="38" cy="70" r="1.3"/><circle cx="48" cy="80" r="1.3"/><circle cx="30" cy="140" r="1.4"/><circle cx="56" cy="146" r="1.4"/><circle cx="43" cy="110" r="1.3"/></g></svg>`;

const JETS = `<div class="tdeco-pdf"><svg width="420" height="70" viewBox="0 0 420 70" aria-hidden="true" style="overflow:visible">
<defs><linearGradient id="tsmb" x1="0" x2="1"><stop offset="0" stop-color="#1d3f9a" stop-opacity="0"/><stop offset="1" stop-color="#3d6ae0" stop-opacity=".85"/></linearGradient>
<linearGradient id="tsmw" x1="0" x2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#ffffff" stop-opacity=".9"/></linearGradient>
<linearGradient id="tsmr" x1="0" x2="1"><stop offset="0" stop-color="#c8102e" stop-opacity="0"/><stop offset="1" stop-color="#ff3b55" stop-opacity=".85"/></linearGradient>
<symbol id="tjet" viewBox="0 0 40 16"><path d="M0 8 L8 6 L24 5 L36 7 Q40 8 36 9 L24 11 L8 10Z" fill="#dfe6f2"/><path d="M14 6 L22 0 L26 0 L22 6Z M14 10 L22 16 L26 16 L22 10Z M4 7 L2 2 L6 2 L9 6Z" fill="#1d3f9a"/><path d="M30 6.5 Q33 6 35 7.5" stroke="#7fb2ff" stroke-width="1.4" fill="none"/></symbol></defs>
<rect x="0" y="6" width="370" height="7" rx="3.5" fill="url(#tsmb)"/><use href="#tjet" x="366" y="1" width="40" height="16"/>
<rect x="0" y="30" width="390" height="7" rx="3.5" fill="url(#tsmw)"/><use href="#tjet" x="386" y="25" width="40" height="16"/>
<rect x="0" y="54" width="370" height="7" rx="3.5" fill="url(#tsmr)"/><use href="#tjet" x="366" y="49" width="40" height="16"/></svg></div>`;

const LETTER = `<div class="tdeco-letter"><svg width="64" height="40" viewBox="-26 -18 64 40" style="overflow:visible" aria-hidden="true">
<g class="tdeco-wingl"><path d="M-4 -2 C-16 -16 -26 -10 -24 -2 C-22 2 -12 2 -4 0Z" fill="#fff4f8"/></g>
<g class="tdeco-wingr"><path d="M16 -2 C28 -16 38 -10 36 -2 C34 2 24 2 16 0Z" fill="#fff4f8"/></g>
<rect x="-6" y="-4" width="24" height="16" rx="2" fill="#fde2ea"/><path d="M-6 -4 L6 6 L18 -4" stroke="#e2a5b8" stroke-width="1.2" fill="none"/>${heart(6, 6, 0.42, "#e2335f")}</svg></div>`;


// Saint-Valentin : de temps en temps, Cupidon arrive, tire une flèche dans le
// cœur Arcadius et ça explose en plein de petits cœurs. Tout est réglé sur un
// cycle de 32 s (vol, tir, impact, départ, puis pause).
const CUPID = `<svg width="84" height="76" viewBox="-42 -38 84 76" aria-hidden="true" style="overflow:visible">
<g class="tdeco-wingl"><path d="M-8 -6 C-22 -26 -38 -20 -34 -6 C-30 2 -18 2 -8 -2Z" fill="#fff8fb" stroke="#f3c6d6" stroke-width="1"/><path d="M-12 -6 C-22 -16 -30 -12 -28 -6" stroke="#f3c6d6" fill="none"/></g>
<ellipse cx="0" cy="10" rx="12" ry="14" fill="#f6c9a8"/>
<path d="M-12 14 Q0 26 12 14 L10 22 Q0 28 -10 22Z" fill="#ffffff"/>
<circle cx="0" cy="-12" r="11" fill="#f6c9a8"/>
<g fill="#f2c94c"><circle cx="-9" cy="-19" r="5"/><circle cx="-2" cy="-23" r="5.5"/><circle cx="6" cy="-21" r="5"/><circle cx="11" cy="-15" r="4"/><circle cx="-12" cy="-12" r="3.5"/></g>
<circle cx="-4" cy="-11" r="1.4" fill="#3a2a30"/><circle cx="4" cy="-11" r="1.4" fill="#3a2a30"/><path d="M-3 -6 Q0 -3 3 -6" stroke="#c2577a" stroke-width="1.3" fill="none" stroke-linecap="round"/>
<circle cx="-7" cy="-7" r="2" fill="#ff9ab5" opacity=".6"/><circle cx="7" cy="-7" r="2" fill="#ff9ab5" opacity=".6"/>
<path d="M-6 30 q-2 6 2 6 M6 30 q2 6 -2 6" stroke="#f6c9a8" stroke-width="5" stroke-linecap="round" fill="none"/>
<g class="tdeco-bow"><path d="M26 -18 Q42 0 26 18" stroke="#9b5b3a" stroke-width="3" fill="none" stroke-linecap="round"/>
<path class="tdeco-string" d="M26 -18 L14 0 L26 18" stroke="#fff" stroke-width="1" fill="none"/>
<path d="M10 6 Q18 2 24 0" stroke="#f6c9a8" stroke-width="5" stroke-linecap="round" fill="none"/></g>
<g class="tdeco-wingr"><path d="M8 -6 C20 -24 34 -18 30 -6 C26 1 16 1 8 -2Z" fill="#fff8fb" stroke="#f3c6d6" stroke-width="1"/></g></svg>`;
const ARROW = `<svg width="54" height="14" viewBox="0 -7 54 14" aria-hidden="true" style="overflow:visible"><line x1="4" y1="0" x2="46" y2="0" stroke="#c9a06a" stroke-width="2"/><path d="M46 -5 L54 0 L46 5Z" fill="#e2335f"/><path d="M0 -5 L8 0 L0 5 L4 0Z M6 -5 L12 0 L6 5" fill="#ff8fab"/></svg>`;
function cupidZone() {
  // Repères dans une zone de 640 x 260 collée en bas à droite : le cœur est à
  // (510, 155), la flèche part de (132, 108), encochée sur l'arc de Cupidon.
  const ax = 132, ay = 108, hx = 510, hy = 155;
  const ang = (Math.atan2(hy - ay, hx - ax) * 180) / Math.PI;
  let pop = "";
  const cols = ["#ff8fab", "#e2335f", "#ffd1dc", "#ff5d8f", "#ffffff", "#c9184a"];
  for (let k = 0; k < 30; k++) {
    const a = (k / 30) * Math.PI * 2 + (k % 3) * 0.2;
    const d = 60 + ((k * 37) % 70);
    const sz = 8 + ((k * 13) % 10);
    pop += `<span class="tdeco-pop" style="left:${hx}px;top:${hy}px;--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d * 0.8 - 20).toFixed(0)}px;--r:${(k * 47) % 360}deg"><svg width="${sz}" height="${sz}" viewBox="-9 -7 18 19" style="margin:${-sz / 2}px 0 0 ${-sz / 2}px"><path d="${HEART_D}" fill="${cols[k % cols.length]}"/></svg></span>`;
  }
  return `<div class="tdeco-cupidzone" style="--ax:${ax}px;--ay:${ay}px;--dx:${hx - ax - 50}px;--dy:${hy - ay}px;--ang:${ang.toFixed(1)}deg">
<div class="tdeco-cupid" style="left:${ax - 70}px;top:${ay - 38}px">${CUPID}</div>
<div class="tdeco-arrow" style="left:${ax}px;top:${ay - 7}px">${ARROW}</div>
<span class="tdeco-hitring" style="left:${hx}px;top:${hy}px"></span>${pop}</div>`;
}

const EXTRA_CSS = `.tdeco-fw{position:absolute;width:0;height:0}
.tdeco-fw .rk{position:absolute;left:-1.5px;top:0;width:3px;height:12px;border-radius:2px;background:currentColor;box-shadow:0 0 6px currentColor;opacity:0;animation:tdeco-rk var(--d) ease-out var(--dl) infinite}
@keyframes tdeco-rk{0%{transform:translateY(var(--h));opacity:0}3%{opacity:1}27%{transform:translateY(0);opacity:1}29%,100%{transform:translateY(0);opacity:0}}
.tdeco-fw .bs{position:absolute;opacity:0;filter:drop-shadow(0 0 4px currentColor);animation:tdeco-bs var(--d) ease-out var(--dl) infinite}
@keyframes tdeco-bs{0%,28%{transform:scale(.05);opacity:0}31%{transform:scale(.35);opacity:1}58%{transform:scale(1);opacity:.95}74%{transform:scale(1.08) translateY(8px);opacity:0}100%{opacity:0}}
.tdeco-sky{position:absolute;left:0;right:0;bottom:0;height:62px;background-repeat:repeat-x;background-position:0 100%;background-size:240px 66px;opacity:.9}
.tdeco-twk{animation:tdeco-twk 2.2s ease-in-out infinite}
@keyframes tdeco-twk{0%,100%{opacity:1}50%{opacity:.35}}
.tdeco-pdf{position:absolute;left:-460px;bottom:120px;opacity:0;animation:tdeco-pdf 44s linear infinite}
@keyframes tdeco-pdf{0%{transform:translateX(0);opacity:0}2%{opacity:1}28%{transform:translateX(var(--tdeco-run,calc(100vw + 520px)));opacity:1}29%,100%{opacity:0;transform:translateX(var(--tdeco-run,calc(100vw + 520px)))}}
.tdeco-rise{position:absolute;bottom:-90px;opacity:0;animation:tdeco-rise var(--d) linear var(--dl) infinite}
@keyframes tdeco-rise{0%{transform:translate(0,0);opacity:0}6%{opacity:1}80%{opacity:1}100%{transform:translate(var(--dx),-300px);opacity:0}}
.tdeco-rise svg{animation:tdeco-sway 3s ease-in-out infinite alternate;transform-origin:50% 100%}
@keyframes tdeco-sway{from{transform:rotate(-6deg)}to{transform:rotate(6deg)}}
.tdeco-letter{position:absolute;left:-90px;bottom:170px;opacity:0;animation:tdeco-letter 36s linear infinite}
@keyframes tdeco-letter{0%{transform:translate(0,0);opacity:0}3%{opacity:1}16%{transform:translate(calc(var(--tdeco-run,calc(100vw + 180px)) * .4),-30px)}32%{transform:translate(var(--tdeco-run,calc(100vw + 180px)),10px);opacity:1}33%,100%{opacity:0;transform:translate(var(--tdeco-run,calc(100vw + 180px)),10px)}}
.tdeco-letter svg{animation:tdeco-bob 1.6s ease-in-out infinite alternate}
@keyframes tdeco-bob{from{transform:translateY(-4px)}to{transform:translateY(4px)}}
.tdeco-wingl,.tdeco-wingr{transform-box:fill-box;animation:tdeco-flapw .32s ease-in-out infinite alternate}
.tdeco-wingl{transform-origin:100% 80%}.tdeco-wingr{transform-origin:0 80%}
@keyframes tdeco-flapw{from{transform:scaleY(1)}to{transform:scaleY(-.4)}}
.tdeco-beat{transform-box:fill-box;transform-origin:center;animation:tdeco-beat 1.6s ease-in-out infinite}
@keyframes tdeco-beat{0%,100%{transform:scale(1)}14%{transform:scale(1.12)}28%{transform:scale(1)}42%{transform:scale(1.08)}}
.tdeco-flame{transform-box:fill-box;transform-origin:50% 100%;animation:tdeco-flame .7s ease-in-out infinite alternate}
@keyframes tdeco-flame{from{transform:scaleY(.82) skewX(-4deg)}to{transform:scaleY(1.12) skewX(4deg)}}
.tdeco-cork{transform-box:fill-box;animation:tdeco-cork 9s ease-out infinite}
@keyframes tdeco-cork{0%,70%{transform:translate(0,0) rotate(0);opacity:1}80%{transform:translate(40px,-90px) rotate(260deg);opacity:1}86%,100%{transform:translate(52px,-60px) rotate(400deg);opacity:0}}
.tdeco-foam{animation:tdeco-foam 5s ease-in-out infinite}
.tdeco-finale{position:fixed;inset:0;pointer-events:none;z-index:80;overflow:hidden}
.tdeco-cupidzone{position:absolute;right:0;bottom:0;width:640px;height:260px;pointer-events:none}
.tdeco-cupid{position:absolute;opacity:0;animation:tdeco-cupid 32s ease-in-out infinite}
@keyframes tdeco-cupid{0%{transform:translate(-520px,-40px);opacity:0}2%{opacity:1}12%{transform:translate(0,0)}14%{transform:translate(0,-6px)}16%{transform:translate(0,0)}18%{transform:translate(0,-4px)}22%{transform:translate(-6px,0)}26%{transform:translate(0,-4px);opacity:1}30%{transform:translate(-60px,10px)}38%{transform:translate(-520px,60px);opacity:1}40%,100%{transform:translate(-560px,64px);opacity:0}}
.tdeco-cupid .tdeco-bow{transform-box:view-box;transform-origin:20px 0;animation:tdeco-bowpull 32s ease-in-out infinite}
@keyframes tdeco-bowpull{0%,15%{transform:translateX(0)}20.5%{transform:translateX(-4px)}21%,100%{transform:translateX(0)}}
.tdeco-cupid .tdeco-string{animation:tdeco-string 32s ease-in-out infinite}
@keyframes tdeco-string{0%,15%{d:path("M26 -18 L14 0 L26 18")}20.5%{d:path("M26 -18 L6 0 L26 18")}21.2%,100%{d:path("M26 -18 L26 0 L26 18")}}
.tdeco-arrow{position:absolute;opacity:0;transform-origin:0 50%;animation:tdeco-arrow 32s linear infinite}
@keyframes tdeco-arrow{0%,15%{transform:translate(-14px,0) rotate(var(--ang));opacity:0}16%{opacity:1;transform:translate(-14px,0) rotate(var(--ang))}20.5%{transform:translate(-22px,0) rotate(var(--ang));opacity:1}21%{transform:translate(-22px,0) rotate(var(--ang))}24%{transform:translate(var(--dx),var(--dy)) rotate(var(--ang));opacity:1}26%{transform:translate(var(--dx),var(--dy)) rotate(var(--ang));opacity:1}27%,100%{transform:translate(var(--dx),var(--dy)) rotate(var(--ang));opacity:0}}
.tdeco-hitring{position:absolute;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:3px solid #ffd1dc;opacity:0;animation:tdeco-ring 32s ease-out infinite}
@keyframes tdeco-ring{0%,23.8%{transform:scale(.2);opacity:0}24%{opacity:1;transform:scale(.4)}29%{transform:scale(7);opacity:0}100%{opacity:0}}
.tdeco-pop{position:absolute;width:0;height:0;opacity:0;animation:tdeco-pop 32s cubic-bezier(.2,.7,.3,1) infinite}
@keyframes tdeco-pop{0%,23.9%{transform:translate(0,0) scale(.2) rotate(0);opacity:0}24.3%{opacity:1;transform:translate(0,0) scale(.6)}31%{transform:translate(var(--x),var(--y)) scale(1.1) rotate(var(--r));opacity:1}37%{transform:translate(calc(var(--x) * 1.1),calc(var(--y) + 40px)) scale(.9) rotate(var(--r));opacity:0}100%{opacity:0}}
.tdeco-hit{transform-box:fill-box;transform-origin:center;animation:tdeco-hit 32s ease-out infinite}
@keyframes tdeco-hit{0%,23.9%{transform:scale(1)}25%{transform:scale(1.25)}28%{transform:scale(.95)}31%,100%{transform:scale(1)}}
@media (prefers-reduced-motion: reduce){.tdeco-fw,.tdeco-pdf,.tdeco-rise,.tdeco-letter,.tdeco-cupidzone{display:none}.tdeco-twk,.tdeco-beat,.tdeco-flame,.tdeco-cork{animation:none}}
`;

const EXTRA = {
  // ------------------------------------------------------------- Nouvel An
  nouvelan: {
    palette: (site) =>
      site
        ? { lights: [ACC[0], "#f2d27a", "#ffffff", ACC[1], "#e8ecf4", ACC[2]], balls: [ACC[1], "#f2d27a", "#c9d2e3"] }
        : { lights: ["#f2d27a", "#fff3c4", "#e8ecf4", "#d4a937", "#ffffff", "#f7c873"], balls: ["#f2d27a", "#c9d2e3", "#d4a937"] },
    wire: "#3a3550",
    garland: "bulbs",
    caps: (sel) => capsFrom(sel, [tinselCap(3), tinselCap(8), tinselCap(13)]),
    hover: { tint: "255,222,140", border: "rgba(242,210,122,.6)", glow: "rgba(242,210,122,.25)" },
    menuGlow: "rgba(242,210,122,.3)",
    corner(r, size) {
      // Serpentins dorés et argentés qui s'enroulent, étoiles et confettis.
      let g = "";
      const cols = ["#f2d27a", "#e8ecf4", "#d4a937", "#c9d2e3"];
      for (let i = 0; i < 6; i++) {
        const ang = 0.15 + (i / 5) * 1.25;
        const len = size * (0.4 + r() * 0.45);
        let d = "M0,0";
        let px = 0, py = 0;
        for (let t = 1; t <= 10; t++) {
          const f = t / 10;
          const wob = Math.sin(f * 14 + i) * 9 * f;
          const nx = Math.cos(ang) * len * f - Math.sin(ang) * wob;
          const ny = Math.sin(ang) * len * f + Math.cos(ang) * wob;
          d += ` Q${((px + nx) / 2 + (r() - 0.5) * 6).toFixed(1)},${((py + ny) / 2 + (r() - 0.5) * 6).toFixed(1)} ${nx.toFixed(1)},${ny.toFixed(1)}`;
          px = nx;
          py = ny;
        }
        g += `<path d="${d}" stroke="${cols[i % 4]}" stroke-width="${(2.4 - i * 0.2).toFixed(1)}" fill="none" stroke-linecap="round" opacity=".9"/>`;
      }
      for (let i = 0; i < 9; i++) g += star5(r() * size * 0.6, r() * size * 0.6, 3 + r() * 6, r() < 0.6 ? "#f2d27a" : "#ffffff");
      for (let i = 0; i < 18; i++) g += `<rect x="${(r() * size * 0.7).toFixed(1)}" y="${(r() * size * 0.7).toFixed(1)}" width="5" height="2.4" rx="1" fill="${cols[i % 4]}" transform="rotate(${Math.round(r() * 180)} ${(size * 0.3).toFixed(1)} ${(size * 0.3).toFixed(1)})" opacity=".85"/>`;
      return { g, haze: "#fff1c4" };
    },
    orn(side, pal, line) {
      const L = side === "left";
      const disco = (x, y) => {
        let f = "";
        for (let a = -10; a <= 10; a += 4) f += `<line x1="${x - 13}" y1="${y + a}" x2="${x + 13}" y2="${y + a}"/>`;
        for (let a = -10; a <= 10; a += 4) f += `<line x1="${x + a}" y1="${y - 13}" x2="${x + a}" y2="${y + 13}"/>`;
        return `<circle cx="${x}" cy="${y}" r="13" fill="#b9c2d3"/><g stroke="#7d879a" stroke-width=".7">${f}</g><circle cx="${x}" cy="${y}" r="13" fill="none" stroke="#e8ecf4" stroke-width="1"/><circle cx="${x - 5}" cy="${y - 5}" r="3.5" fill="#fff" opacity=".85"/><rect x="${x - 2.5}" y="${y - 16}" width="5" height="4" fill="#d4a937"/>`;
      };
      const items = L ? [[22, 46, "star"], [58, 70, "disco"], [94, 34, "star"]] : [[20, 34, "star"], [56, 74, "disco"], [92, 50, "star"]];
      let g = "";
      for (const [x, len, k] of items) g += line(x, len) + (k === "disco" ? disco(x, len + 15) : star5(x, len + 11, 11, pal.balls[0]));
      return g;
    },
    hat: `<svg width="64" height="54" viewBox="0 0 64 54" aria-hidden="true" style="position:absolute;top:-34px;left:50%;transform:translateX(-38%) rotate(-12deg);pointer-events:none">
<ellipse cx="32" cy="46" rx="30" ry="6" fill="#16131f" stroke="#3a3550" stroke-width="1"/><path d="M14 46 L16 8 Q32 2 48 8 L50 46 Z" fill="#1f1b2b" stroke="#3a3550" stroke-width="1"/><ellipse cx="32" cy="8" rx="16" ry="4" fill="#2a2539"/>
<path d="M15 34 Q32 38 49 34 L49 41 Q32 45 15 41Z" fill="#e9c46a"/>${star5(44, 30, 5, "#fff3c4")}<circle cx="22" cy="20" r="1.2" fill="#fff" class="tdeco-twk"/></svg>`,
    ground() {
      const now = new Date();
      const yr = now.getMonth() >= 6 ? now.getFullYear() + 1 : now.getFullYear();
      const fws = [firework(12, 140, "#f2d27a", 5.2, 0, 0.85), firework(30, 165, "#ff8fd1", 6.4, 1.8, 0.85), firework(48, 125, "#e8ecf4", 5.8, 3.1, 0.85), firework(64, 160, "#7fd6ff", 6.8, 0.9, 0.85), firework(80, 135, "#f7c873", 5.5, 2.4, 0.85)].join("");
      const scene = `<svg width="380" height="250" viewBox="0 0 380 250" aria-hidden="true"><defs>${TOWER_DEFS}<linearGradient id="tgold" x1="0" x2="1"><stop offset="0" stop-color="#f7e1a0"/><stop offset=".5" stop-color="#e9c46a"/><stop offset="1" stop-color="#b8862f"/></linearGradient></defs>${TOWER.replace("ROOF", `<g fill="#f2d27a" class="tdeco-twk">${Array.from({ length: 9 }, (_, k) => `<circle cx="${10 + k * 18}" cy="${80 + (k % 2) * 4}" r="1.8"/>`).join("")}</g>`)}
<g transform="translate(70,150)"><g transform="rotate(-28 20 60)"><rect x="12" y="20" width="16" height="44" rx="5" fill="#1d4d2e"/><path d="M15 20 L16 6 L24 6 L25 20Z" fill="#1d4d2e"/><rect x="15" y="0" width="10" height="12" rx="2" fill="url(#tgold)"/><rect x="12" y="34" width="16" height="14" fill="url(#tgold)"/>
<g class="tdeco-cork"><rect x="16" y="-6" width="8" height="7" rx="2" fill="#d9b98a"/></g></g>
<g class="tdeco-foam"><circle cx="40" cy="-6" r="2" fill="#fff8dc"/><circle cx="46" cy="-14" r="1.5" fill="#fff8dc"/><circle cx="36" cy="-16" r="1.2" fill="#fff8dc"/></g></g>
<g transform="translate(120,182)"><path d="M0 0 L16 0 L12 20 L4 20Z" fill="#fff3c4" opacity=".35" stroke="#e8ecf4" stroke-width="1"/><path d="M2 8 L14 8 L12 20 L4 20Z" fill="#f2d27a" opacity=".75"/><line x1="8" y1="20" x2="8" y2="34" stroke="#e8ecf4" stroke-width="1.5"/><ellipse cx="8" cy="35" rx="6" ry="1.6" fill="#e8ecf4"/>
<g transform="translate(22,4) rotate(10)"><path d="M0 0 L16 0 L12 20 L4 20Z" fill="#fff3c4" opacity=".35" stroke="#e8ecf4" stroke-width="1"/><path d="M2 8 L14 8 L12 20 L4 20Z" fill="#f2d27a" opacity=".75"/><line x1="8" y1="20" x2="8" y2="34" stroke="#e8ecf4" stroke-width="1.5"/><ellipse cx="8" cy="35" rx="6" ry="1.6" fill="#e8ecf4"/></g></g>
<text x="104" y="246" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="15" font-weight="700" fill="url(#tgold)">Bonne année ${yr}</text></svg>`;
      return `${fws}<div class="tdeco-sky" style='background-image:${SKY_NY}'></div><div style="position:absolute;right:0;bottom:2px">${scene}</div>`;
    },
    particle(p) {
      p.kind = "fizz";
      p.r = 1 + Math.random() * 2.6;
      p.s = 0.2 + Math.random() * 0.45;
    },
    burst: { kind: "confetti", cols: ["#f2d27a", "#e8ecf4", "#d4a937", "#fff3c4"] },
  },

  // -------------------------------------------------------- Saint-Valentin
  valentin: {
    palette: (site) =>
      site
        ? { lights: [ACC[0], "#ffd1dc", ACC[1], "#ffffff", ACC[2], "#ff8fab"], balls: [ACC[1], "#ff8fab", ACC[0]] }
        : { lights: ["#e2335f", "#ff8fab", "#ffd1dc", "#c9184a", "#ffffff", "#ff5d8f"], balls: ["#e2335f", "#ff8fab", "#c9184a"] },
    wire: "#e8b4c4",
    garland: "hearts",
    caps: (sel) => capsFrom(sel, [laceCap(4), laceCap(11), laceCap(19)]),
    hover: { tint: "255,170,195", border: "rgba(255,143,171,.65)", glow: "rgba(255,93,143,.25)" },
    menuGlow: "rgba(255,143,171,.32)",
    corner(r, size) {
      // Roses, feuilles et petits cœurs.
      let g = "";
      for (let i = 0; i < 5; i++) {
        const a = 0.15 + (i / 4) * 1.25;
        const len = size * (0.45 + r() * 0.35);
        const ex = Math.cos(a) * len, ey = Math.sin(a) * len;
        const nx = -Math.sin(a), ny = Math.cos(a), w = len * 0.18;
        g += `<path d="M0,0 Q${(ex / 2 + nx * w).toFixed(1)},${(ey / 2 + ny * w).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} Q${(ex / 2 - nx * w).toFixed(1)},${(ey / 2 - ny * w).toFixed(1)} 0,0Z" fill="${i % 2 ? "#2f7a4a" : "#3c9a5c"}"/>`;
      }
      const rose = (cx, cy, rr, c1, c2) => {
        let f = `<g transform="translate(${cx.toFixed(1)},${cy.toFixed(1)})"><circle r="${rr.toFixed(1)}" fill="${c1}"/>`;
        for (let k = 0; k < 5; k++) f += `<path d="M0 0 m${(rr * 0.9).toFixed(1)},0 a${(rr * 0.9).toFixed(1)},${(rr * 0.9).toFixed(1)} 0 0 1 ${(-rr * 0.9).toFixed(1)},${(rr * 0.9).toFixed(1)}" stroke="${c2}" stroke-width="${(rr * 0.12).toFixed(1)}" fill="none" transform="rotate(${k * 72})"/>`;
        f += `<path d="M${(-rr * 0.3).toFixed(1)},0 a${(rr * 0.3).toFixed(1)},${(rr * 0.3).toFixed(1)} 0 1 1 ${(rr * 0.3).toFixed(1)},${(rr * 0.3).toFixed(1)}" stroke="${c2}" stroke-width="${(rr * 0.1).toFixed(1)}" fill="none"/></g>`;
        return f;
      };
      g += rose(size * 0.18, size * 0.14, size * 0.12, "#e2335f", "#a3123a");
      g += rose(size * 0.4, size * 0.08, size * 0.08, "#ff8fab", "#d94f78");
      g += rose(size * 0.08, size * 0.38, size * 0.075, "#c9184a", "#8a0f30");
      for (let i = 0; i < 6; i++) g += heart(size * (0.2 + r() * 0.45), size * (0.2 + r() * 0.45), 0.4 + r() * 0.5, r() < 0.5 ? "#ff8fab" : "#ffd1dc", 'opacity=".85"');
      return { g, haze: "#ffd1dc" };
    },
    orn(side, pal, line) {
      const L = side === "left";
      const items = L ? [[20, 40, 1.3, pal.balls[0]], [54, 74, 1.7, pal.balls[1]], [90, 50, 1.1, pal.balls[2]]] : [[20, 56, 1.1, pal.balls[2]], [54, 34, 1.5, pal.balls[0]], [90, 78, 1.3, pal.balls[1]]];
      let g = "";
      for (const [x, len, s, c] of items) g += line(x, len) + heart(x, len + 6 * s, s, c) + `<ellipse cx="${x - 4 * s}" cy="${len + 4 * s}" rx="${1.6 * s}" ry="${2.4 * s}" fill="#fff" opacity=".4"/>`;
      return g;
    },
    hat: `<svg width="76" height="54" viewBox="0 0 76 54" aria-hidden="true" style="position:absolute;top:-36px;left:50%;transform:translateX(-50%);pointer-events:none">
<path d="M8 50 Q38 30 68 50" stroke="#e2335f" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M22 42 Q18 26 24 14" stroke="#3a2a30" stroke-width="1.6" fill="none"/><path d="M54 42 Q58 26 52 14" stroke="#3a2a30" stroke-width="1.6" fill="none"/>
<g class="tdeco-beat">${heart(24, 9, 0.95, "#e2335f")}</g><g class="tdeco-beat" style="animation-delay:.4s">${heart(52, 9, 0.95, "#ff5d8f")}</g></svg>`,
    ground() {
      const r = rnd(31);
      const bals = [[6, 14, 0, 30, "#e2335f"], [22, 17, 5, -20, "#ff8fab"], [41, 15, 9, 25, "#c9184a"], [58, 18, 3, -30, "#ff5d8f"], [72, 16, 11, 20, "#ffd1dc"]]
        .map(([x, d, dl, dx, c]) => `<div class="tdeco-rise" style="left:${x}%;--d:${d}s;--dl:${dl}s;--dx:${dx}px">${heartBalloonSvg(c, 30)}</div>`).join("");
      let roses = "";
      for (let i = 0; i < 14; i++) {
        const x = 20 + i * 24 + r() * 10, y = 196 + r() * 26, rr = 7 + r() * 5;
        roses += `<path d="M${x.toFixed(1)} ${(y + rr).toFixed(1)} q-6 10 -2 22" stroke="#2f7a4a" stroke-width="2" fill="none"/><ellipse cx="${(x - 7).toFixed(1)}" cy="${(y + rr + 8).toFixed(1)}" rx="6" ry="3" fill="#3c9a5c" transform="rotate(-30 ${(x - 7).toFixed(1)} ${(y + rr + 8).toFixed(1)})"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="${i % 3 ? "#e2335f" : "#ff8fab"}"/><path d="M${(x - rr * 0.5).toFixed(1)} ${y.toFixed(1)} a${(rr * 0.5).toFixed(1)} ${(rr * 0.5).toFixed(1)} 0 1 1 ${(rr * 0.6).toFixed(1)} ${(rr * 0.4).toFixed(1)}" stroke="rgba(0,0,0,.25)" stroke-width="1.5" fill="none"/>`;
      }
      const scene = `<svg width="380" height="250" viewBox="0 0 380 250" aria-hidden="true" style="overflow:visible"><defs><radialGradient id="thg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff8fab" stop-opacity=".55"/><stop offset="1" stop-color="#ff8fab" stop-opacity="0"/></radialGradient>
<linearGradient id="thf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5d8f"/><stop offset="1" stop-color="#c9184a"/></linearGradient></defs>
<circle cx="250" cy="150" r="90" fill="url(#thg)"/>
<g class="tdeco-hit"><g class="tdeco-beat"><path d="${HEART_D}" transform="translate(250,132) scale(5.2)" fill="url(#thf)"/><path d="M0 -2 C-2 -6 -8 -5 -8 0" transform="translate(250,132) scale(5.2)" stroke="#fff" stroke-opacity=".45" stroke-width=".7" fill="none"/>
<text x="250" y="150" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="15" fill="#fff">Arcadius</text></g></g>${roses}</svg>`;
      const cloud = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="60" viewBox="0 0 300 60"><path d="M0 34 Q20 14 50 30 Q70 6 102 26 Q128 4 160 26 Q186 8 214 28 Q242 10 270 30 Q288 16 300 34 L300 60 L0 60Z" fill="#f7b6c8" opacity=".55"/><path d="M0 44 Q28 28 60 42 Q88 24 120 40 Q150 26 180 42 Q210 28 240 42 Q270 28 300 44 L300 60 L0 60Z" fill="#ffd6e2"/></svg>`);
      return `${bals}${LETTER}<div style='position:absolute;left:0;right:0;bottom:0;height:60px;background:${cloud} 0 100%/300px 60px repeat-x'></div><div style="position:absolute;right:0;bottom:0">${scene}</div>${cupidZone()}`;
    },
    particle(p, i) {
      p.kind = "heart";
      p.r = 3 + Math.random() * 4;
      p.s = 0.15 + Math.random() * 0.35;
      p.c = ["#ff8fab", "#e2335f", "#ffd1dc", "#ff5d8f"][i % 4];
      p.spin = (Math.random() - 0.5) * 0.01;
    },
    burst: { kind: "hearts", cols: ["#ff8fab", "#e2335f", "#ffd1dc", "#ff5d8f"] },
  },

  // ------------------------------------------------------------ 14 juillet
  juillet: {
    palette: (site) =>
      site
        ? { lights: [ACC[0], "#1d3f9a", "#ffffff", ACC[1], "#c8102e", ACC[2]], balls: [ACC[1], "#1d3f9a", "#c8102e"] }
        : { lights: ["#1d3f9a", "#ffffff", "#c8102e"], balls: ["#1d3f9a", "#c8102e", "#e9c46a"] },
    wire: "#d8dce6",
    garland: "flags",
    tricolor: true,
    caps: (sel) => capsFrom(sel, [buntingCap(2), buntingCap(6), buntingCap(10)]),
    hover: { tint: "190,205,255", border: "rgba(120,150,240,.6)", glow: "rgba(200,16,46,.2)" },
    menuGlow: "rgba(120,150,240,.32)",
    corner(r, size) {
      let g = "";
      const tails = [["#1d3f9a", 0.55], ["#ffffff", 0.85], ["#c8102e", 1.15]];
      for (const [c, a] of tails) {
        const len = size * 0.8;
        const ex = Math.cos(a) * len, ey = Math.sin(a) * len;
        g += `<path d="M0,0 Q${(ex * 0.4 + 18).toFixed(1)},${(ey * 0.6 - 10).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} l-8,8 l-2,-12" stroke="${c}" stroke-width="10" fill="none" stroke-linejoin="round" opacity=".9"/>`;
      }
      for (let i = 0; i < 8; i++) g += star5(size * (0.15 + r() * 0.55), size * (0.15 + r() * 0.55), 3 + r() * 5, ["#1d3f9a", "#ffffff", "#c8102e", "#e9c46a"][i % 4]);
      g += cocarde((size * 0.22).toFixed(1), (size * 0.2).toFixed(1), size * 0.16);
      return { g, haze: "#dfe7ff" };
    },
    orn(side, pal, line) {
      const L = side === "left";
      const items = L ? [[20, 42, "c"], [56, 70, "s"], [92, 36, "c"]] : [[20, 34, "s"], [56, 66, "c"], [92, 46, "s"]];
      let g = "";
      items.forEach(([x, len, k], i) => {
        g += line(x, len) + (k === "c" ? cocarde(x, len + 13, 13) + `<path d="M${x - 5} ${len + 24} l-4 14 l5 -4 l3 5Z M${x + 5} ${len + 24} l4 14 l-5 -4 l-3 5Z" fill="#c8102e"/>` : star5(x, len + 11, 11, i % 2 ? "#c8102e" : "#1d3f9a"));
      });
      return g;
    },
    hat: `<svg width="92" height="46" viewBox="0 0 92 46" aria-hidden="true" style="position:absolute;top:-28px;left:50%;transform:translateX(-50%) rotate(-6deg);pointer-events:none">
<path d="M4 38 Q46 -6 88 38 Q46 30 4 38Z" fill="#1a2240" stroke="#3a4570" stroke-width="1"/><path d="M8 36 Q46 24 84 36" stroke="#e9c46a" stroke-width="2" fill="none"/>${cocarde(60, 20, 7)}<path d="M4 38 Q2 42 6 42 M88 38 Q90 42 86 42" stroke="#e9c46a" stroke-width="2" fill="none"/></svg>`,
    ground() {
      const fws = [firework(10, 130, "#3d6ae0", 5.6, 0, 0.85), firework(27, 160, "#ffffff", 6.2, 2.1, 0.85), firework(44, 140, "#ff3b55", 5.4, 1.0, 0.85), firework(60, 165, "#3d6ae0", 6.6, 3.0, 0.85), firework(76, 125, "#ff3b55", 5.9, 1.7, 0.85), firework(88, 155, "#ffffff", 6.0, 4.0, 0.85)].join("");
      const scene = `<svg width="380" height="250" viewBox="0 0 380 250" aria-hidden="true"><defs>${TOWER_DEFS}</defs>${TOWER.replace("ROOF", `<g transform="translate(76,-30)"><line x1="0" y1="0" x2="0" y2="34" stroke="#c9ced8" stroke-width="2"/><g class="tdeco-flag" style="transform-origin:0 0"><rect x="1" y="0" width="10" height="20" fill="#1d3f9a"/><rect x="11" y="0" width="10" height="20" fill="#fff"/><rect x="21" y="0" width="10" height="20" fill="#c8102e"/></g></g>`)}</svg>`;
      return `${fws}${JETS}<div class="tdeco-sky" style='background-image:${SKY_FR}'></div><div style="position:absolute;left:16%;bottom:0;transform:scale(.72);transform-origin:50% 100%">${EIFFEL}</div><div style="position:absolute;right:0;bottom:2px">${scene}</div>`;
    },
    particle(p, i) {
      p.kind = "confetti";
      p.r = 3 + Math.random() * 2.5;
      p.s = 0.35 + Math.random() * 0.6;
      p.c = ["#1d3f9a", "#ffffff", "#c8102e"][i % 3];
      p.spin = (Math.random() - 0.5) * 0.08;
    },
    burst: { kind: "confetti", cols: ["#1d3f9a", "#ffffff", "#c8102e"] },
  },

  // -------------------------------------------- Anniversaire de l'agence
  anniv: {
    palette: (site) =>
      site
        ? { lights: [ACC[0], "#ffd166", ACC[1], "#4cc9f0", ACC[2], "#ffffff"], balls: [ACC[1], "#ffd166", "#4cc9f0"] }
        : { lights: ["#ff6b9a", "#ffd166", "#4cc9f0", "#7ed957", "#b388ff", "#ff9f43"], balls: ["#ff6b9a", "#4cc9f0", "#ffd166"] },
    wire: "#e8d3e0",
    garland: "letters",
    caps: (sel) => capsFrom(sel, [icingCap(5), icingCap(12), icingCap(23)]),
    hover: { tint: "255,200,225", border: "rgba(255,107,154,.6)", glow: "rgba(255,209,102,.25)" },
    menuGlow: "rgba(255,107,154,.3)",
    corner(r, size) {
      // Grappe de ballons, serpentins et confettis.
      let g = "";
      const cols = ["#ff6b9a", "#ffd166", "#4cc9f0", "#7ed957", "#b388ff"];
      const bl = [[0.42, 0.22, 0.16, 0], [0.22, 0.42, 0.15, 1], [0.5, 0.48, 0.13, 2], [0.66, 0.2, 0.11, 3], [0.2, 0.66, 0.11, 4]];
      for (const [bx, by, br, ci] of bl) {
        const x = bx * size, y = by * size, rr = br * size;
        g += `<path d="M2,2 Q${(x * 0.4).toFixed(1)},${(y * 0.7).toFixed(1)} ${x.toFixed(1)},${(y + rr).toFixed(1)}" stroke="#ffffff" stroke-opacity=".5" stroke-width="1" fill="none"/>`;
        g += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(rr * 0.85).toFixed(1)}" ry="${rr.toFixed(1)}" fill="${cols[ci]}"/><ellipse cx="${(x - rr * 0.35).toFixed(1)}" cy="${(y - rr * 0.4).toFixed(1)}" rx="${(rr * 0.2).toFixed(1)}" ry="${(rr * 0.3).toFixed(1)}" fill="#fff" opacity=".4"/>`;
      }
      for (let i = 0; i < 20; i++) g += `<rect x="${(r() * size * 0.75).toFixed(1)}" y="${(r() * size * 0.75).toFixed(1)}" width="5" height="2.6" rx="1" fill="${cols[i % 5]}" transform="rotate(${Math.round(r() * 180)} ${(size * 0.35).toFixed(1)} ${(size * 0.35).toFixed(1)})"/>`;
      return { g, haze: "#ffe0ec" };
    },
    orn(side, pal, line) {
      const L = side === "left";
      const gift = (x, y, c, c2) => `<rect x="${x - 12}" y="${y}" width="24" height="20" rx="2" style="fill:${c}"/><rect x="${x - 14}" y="${y - 4}" width="28" height="6" rx="2" style="fill:${c}"/><rect x="${x - 2.5}" y="${y - 4}" width="5" height="24" fill="${c2}"/><path d="M${x} ${y - 4} q-9 -9 -10 -2 q2 4 10 2 q9 -9 10 -2 q-2 4 -10 2" fill="${c2}"/>`;
      const items = L ? [[20, 40, "s"], [56, 68, "g"], [92, 40, "s"]] : [[20, 46, "g"], [56, 34, "s"], [92, 70, "g"]];
      let g = "";
      items.forEach(([x, len, k], i) => {
        g += line(x, len) + (k === "g" ? gift(x, len + 4, pal.balls[i % 3], "#fff4e0") : star5(x, len + 11, 11, pal.balls[(i + 1) % 3]));
      });
      return g;
    },
    hat: `<svg width="56" height="62" viewBox="0 0 56 62" aria-hidden="true" style="position:absolute;top:-42px;left:50%;transform:translateX(-30%) rotate(14deg);pointer-events:none">
<defs><clipPath id="tcone"><path d="M28 6 L46 56 L10 56Z"/></clipPath></defs><path d="M28 6 L46 56 L10 56Z" fill="#ff6b9a"/>
<g clip-path="url(#tcone)" stroke-width="5"><path d="M0 24 L56 14 M0 38 L56 28 M0 52 L56 42" stroke="#ffd166"/></g>
<g clip-path="url(#tcone)"><circle cx="24" cy="31" r="1.8" fill="#4cc9f0"/><circle cx="33" cy="45" r="1.8" fill="#4cc9f0"/><circle cx="20" cy="50" r="1.6" fill="#fff"/></g>
<ellipse cx="28" cy="56" rx="19" ry="4" fill="#e04f86"/><circle cx="28" cy="6" r="5" fill="#ffd166"/><circle cx="26" cy="4" r="1.6" fill="#fff" opacity=".7"/></svg>`,
    ground(opts = {}) {
      const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
      const label = opts.name ? `JOYEUX ANNIVERSAIRE ${esc(opts.name.toUpperCase())}` : "JOYEUX ANNIVERSAIRE";
      const fit = label.length > 20 ? ` textLength="176" lengthAdjust="spacingAndGlyphs"` : "";
      const cols = ["#ff6b9a", "#ffd166", "#4cc9f0", "#7ed957", "#b388ff", "#ff9f43"];
      const bals = [[4, 15, 0, 26], [14, 18, 6, -18], [26, 16, 3, 22], [38, 19, 9, -24], [52, 17, 1, 20], [64, 15, 12, -22]]
        .map(([x, d, dl, dx], i) => `<div class="tdeco-rise" style="left:${x}%;--d:${d}s;--dl:${dl}s;--dx:${dx}px">${balloonSvg(cols[i % 6], 30)}</div>`).join("");
      const candles = [0, 1, 2, 3, 4].map((k) => {
        const x = 168 + k * 16;
        return `<rect x="${x - 2.5}" y="96" width="5" height="18" rx="1.5" fill="${cols[k]}"/><path d="M${x - 2.5} 100 l5 -3 M${x - 2.5} 106 l5 -3" stroke="#fff" stroke-width="1.2"/><g class="tdeco-flame" style="animation-delay:${(k * 0.13).toFixed(2)}s"><path d="M${x} 84 Q${x + 5} 91 ${x} 95 Q${x - 5} 91 ${x} 84Z" fill="#ffd166"/><path d="M${x} 88 Q${x + 2.5} 92 ${x} 94 Q${x - 2.5} 92 ${x} 88Z" fill="#fff4c2"/></g><circle cx="${x}" cy="90" r="9" fill="#ffd166" opacity=".18" class="tdeco-glow"/>`;
      }).join("");
      const scene = `<svg width="420" height="250" viewBox="0 0 420 250" aria-hidden="true" style="overflow:visible"><defs>${TOWER_DEFS}</defs>
<g transform="translate(40,0)">${TOWER.replace("ROOF", `<g transform="translate(-14,112)"><path d="M0 0 Q90 18 186 0 L186 22 Q90 40 0 22Z" fill="#ff6b9a"/><text x="93" y="20" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="800" letter-spacing="1.5" fill="#fff"${fit}>${label}</text></g>`)}</g>
<g transform="translate(0,0)"><ellipse cx="200" cy="232" rx="78" ry="7" fill="rgba(0,0,0,.25)"/>
<rect x="132" y="186" width="136" height="44" rx="8" fill="#ffc2d9"/><path d="M132 194 Q146 206 160 194 Q174 206 188 194 Q202 206 216 194 Q230 206 244 194 Q258 206 268 194 L268 186 L132 186Z" fill="#fff0f6"/>
<rect x="148" y="150" width="104" height="38" rx="7" fill="#b388ff"/><path d="M148 158 Q160 168 172 158 Q184 168 196 158 Q208 168 220 158 Q232 168 244 158 Q252 164 252 158 L252 150 L148 150Z" fill="#efe4ff"/>
<rect x="164" y="114" width="72" height="38" rx="6" fill="#4cc9f0"/><path d="M164 122 Q176 130 188 122 Q200 130 212 122 Q224 130 236 122 L236 114 L164 114Z" fill="#e6f8ff"/>
${candles}
<g transform="translate(286,198)"><rect x="0" y="6" width="30" height="26" fill="#ffd166"/><rect x="12" y="6" width="6" height="26" fill="#ff6b9a"/><rect x="-2" y="2" width="34" height="7" fill="#ffd166"/><path d="M15 2 q-10 -10 -11 -2 q2 4 11 2 q10 -10 11 -2 q-2 4 -11 2" fill="#ff6b9a"/></g>
<g transform="translate(92,206)"><rect x="0" y="4" width="26" height="22" fill="#7ed957"/><rect x="10" y="4" width="6" height="22" fill="#fff"/><rect x="-2" y="0" width="30" height="6" fill="#7ed957"/></g></g></svg>`;
      const cloth = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="60" height="26" viewBox="0 0 60 26"><path d="M0 0 H60 V14 Q45 26 30 14 Q15 26 0 14Z" fill="#ff6b9a"/><path d="M0 0 H60 V6 H0Z" fill="#ff8fb3"/><circle cx="30" cy="16" r="2" fill="#ffd166"/></svg>`);
      return `${bals}<div style='position:absolute;left:0;right:0;bottom:0;height:26px;background:${cloth} 0 0/60px 26px repeat-x'></div><div style="position:absolute;right:0;bottom:6px">${scene}</div>`;
    },
    particle(p, i) {
      p.kind = "confetti";
      p.r = 3 + Math.random() * 2.5;
      p.s = 0.3 + Math.random() * 0.55;
      p.c = ["#ff6b9a", "#ffd166", "#4cc9f0", "#7ed957", "#b388ff", "#ff9f43"][i % 6];
      p.spin = (Math.random() - 0.5) * 0.08;
    },
    burst: { kind: "confetti", cols: ["#ff6b9a", "#ffd166", "#4cc9f0", "#7ed957", "#b388ff"] },
  },
};

// Gerbe au survol pour les nouveaux thèmes : confettis ou petits cœurs.
function extraBurst(cfg, parent, x, y, w, position, count) {
  const n = count ? 6 : Math.max(8, Math.min(18, Math.round(w / 26)));
  for (let i = 0; i < n; i++) {
    const s = document.createElement("span");
    const c = cfg.cols[i % cfg.cols.length];
    const left = x + 12 + Math.random() * (w - 24);
    const top = y + 4 + Math.random() * 10;
    if (cfg.kind === "hearts") {
      const sz = 9 + Math.random() * 8;
      s.style.cssText = `position:${position};left:${left}px;top:${top}px;width:${sz}px;height:${sz}px;pointer-events:none;z-index:70`;
      s.innerHTML = `<svg width="${sz}" height="${sz}" viewBox="-9 -7 18 19"><path d="${HEART_D}" fill="${c}"/></svg>`;
      parent.appendChild(s);
      const dx = (Math.random() - 0.5) * 30;
      const a = s.animate(
        [
          { transform: "translate(0,0) scale(.3)", opacity: 0 },
          { transform: `translate(${dx * 0.3}px,-10px) scale(1)`, opacity: 1, offset: 0.25 },
          { transform: `translate(${dx}px,-${40 + Math.random() * 30}px) scale(.8)`, opacity: 0 },
        ],
        { duration: 1100 + Math.random() * 700, delay: Math.random() * 200, easing: "ease-out", fill: "both" }
      );
      a.onfinish = () => s.remove();
    } else {
      s.style.cssText = `position:${position};left:${left}px;top:${top}px;width:${5 + Math.random() * 3}px;height:${3 + Math.random() * 2}px;border-radius:1px;background:${c};pointer-events:none;z-index:70`;
      parent.appendChild(s);
      const dx = (Math.random() - 0.5) * 50;
      const up = -(18 + Math.random() * 26);
      const a = s.animate(
        [
          { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
          { transform: `translate(${dx * 0.5}px,${up}px) rotate(220deg)`, opacity: 1, offset: 0.3 },
          { transform: `translate(${dx}px,${40 + Math.random() * 40}px) rotate(720deg)`, opacity: 0 },
        ],
        { duration: 1200 + Math.random() * 600, easing: "cubic-bezier(.25,.6,.45,1)" }
      );
      a.onfinish = () => s.remove();
    }
  }
}

// Minuit du Nouvel An : grand feu d'artifice + pluie de confettis sur tout l'écran.
export function grandFinale(parent, position = "fixed") {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = document.createElement("div");
  box.className = "tdeco-finale";
  box.style.position = position;
  const cols = ["#f2d27a", "#ff8fd1", "#7fd6ff", "#e8ecf4", "#7ed957", "#ff6b6b"];
  let html = "";
  for (let k = 0; k < 10; k++) html += firework(6 + k * 9.5, 0, cols[k % cols.length], 3.6 + (k % 3) * 0.5, k * 0.45, 1.5);
  box.innerHTML = `<div style="position:absolute;left:0;right:0;top:10%;height:0">${html.replace(/bottom:0px;--h:0px/g, "top:0;--h:420px")}</div>`;
  parent.appendChild(box);
  const W = box.clientWidth || window.innerWidth;
  const H = box.clientHeight || window.innerHeight;
  for (let i = 0; i < 160; i++) {
    const s = document.createElement("span");
    s.style.cssText = `position:absolute;left:${Math.random() * W}px;top:-20px;width:${6 + Math.random() * 4}px;height:${3 + Math.random() * 3}px;border-radius:1px;background:${cols[i % cols.length]}`;
    box.appendChild(s);
    s.animate(
      [
        { transform: "translate(0,0) rotate(0deg)" },
        { transform: `translate(${(Math.random() - 0.5) * 160}px,${H + 40}px) rotate(${720 + Math.random() * 720}deg)` },
      ],
      { duration: 4000 + Math.random() * 4000, delay: Math.random() * 6000, easing: "linear", fill: "both" }
    );
  }
  setTimeout(() => box.remove(), 16000);
}

export const THEME_BASE_CSS = reindeerCss() + reaperCss() + summerCss() + EXTRA_CSS + `
.tdeco-bulb{position:absolute;width:9px;height:13px;border-radius:50%/60% 60% 40% 40%;transform:translateX(-50%);animation:tdeco-tw 2.4s ease-in-out infinite}
.tdeco-bulb.round{width:11px;height:11px;border-radius:50%}
.tdeco-bulb::before{content:"";position:absolute;left:2px;top:-3px;width:5px;height:4px;border-radius:1px;background:#3a4a3a}
.tdeco-bulb.round::before{left:3px}
@keyframes tdeco-tw{0%,100%{opacity:1;filter:brightness(1.15)}50%{opacity:.45;filter:brightness(.7)}}
.tdeco-orn{position:absolute;top:0;pointer-events:none;transform-origin:top center;animation:tdeco-sw 4s ease-in-out infinite}
@keyframes tdeco-sw{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
.tdeco-bunnyrun{position:absolute;left:-90px;bottom:20px;animation:tdeco-run 50s linear infinite}
@keyframes tdeco-run{0%{transform:translateX(0)}20%,24%{transform:translateX(calc(var(--tdeco-run,calc(100vw + 180px)) * .55))}40%,100%{transform:translateX(var(--tdeco-run,calc(100vw + 180px)))}}
.tdeco-hop{animation:tdeco-hop .55s ease-in-out infinite;transform-origin:50% 100%}
@keyframes tdeco-hop{0%,100%{transform:translateY(0) scaleY(.94)}50%{transform:translateY(-22px) scaleY(1.04)}}
.tdeco-arm{transform-origin:0 21px;transform-box:view-box;animation:tdeco-wave 3s ease-in-out infinite}
@keyframes tdeco-wave{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(8deg)}}
.tdeco-glow{animation:tdeco-flick 1.6s ease-in-out infinite}
@keyframes tdeco-flick{0%,100%{opacity:1}40%{opacity:.75}60%{opacity:.95}}
.tdeco-fog{position:absolute;left:0;right:0;bottom:0;height:120px;background:radial-gradient(60% 100% at 30% 100%,rgba(160,130,200,.25),transparent 70%),radial-gradient(50% 90% at 80% 100%,rgba(160,130,200,.2),transparent 70%);animation:tdeco-fog 9s ease-in-out infinite alternate}
@keyframes tdeco-fog{from{transform:translateX(-20px)}to{transform:translateX(20px)}}
.tdeco-legs{animation:tdeco-legs .35s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}
@keyframes tdeco-legs{from{transform:scaleY(1)}to{transform:scaleY(.86)}}
.tdeco-flag{transform-origin:50% 0;animation:tdeco-flag 2.6s ease-in-out infinite alternate}
@keyframes tdeco-flag{0%{transform:rotate(-5deg) skewX(3deg)}100%{transform:rotate(5deg) skewX(-3deg)}}
.tdeco-cornin{transform-origin:0 0;animation:tdeco-cornin 7s ease-in-out infinite alternate}
@keyframes tdeco-cornin{0%{transform:rotate(-1.6deg) scale(.98);opacity:.85}50%{opacity:1}100%{transform:rotate(1.8deg) scale(1.04);opacity:.9}}
@media (prefers-reduced-motion: reduce){.tdeco-bulb,.tdeco-orn,.tdeco-bunnyrun,.tdeco-hop,.tdeco-arm,.tdeco-glow,.tdeco-fog,.tdeco-cornin,.tdeco-flag{animation:none}.tdeco-bunnyrun{display:none}}
`;

// ---------- Particules (neige / pétales / feuilles et chauves-souris) ----------
export function makeParticles(theme, count, w, h) {
  return Array.from({ length: count }, (_, i) => {
    const p = { x: Math.random() * w, y: Math.random() * h, drift: Math.random() * 6.283, rot: Math.random() * 6.283, spin: (Math.random() - 0.5) * 0.03, kind: "dot", r: 2, s: 0.5, c: "#fff" };
    if (theme === "noel") {
      const crystal = Math.random() < 0.16;
      p.kind = crystal ? "crystal" : "dot";
      p.r = crystal ? 4 + Math.random() * 5 : 0.8 + Math.random() * 2.2;
      p.s = crystal ? 0.25 + Math.random() * 0.45 : 0.3 + Math.random() * 0.8;
      p.spin = (Math.random() - 0.5) * 0.01;
    } else if (EXTRA[theme]) {
      EXTRA[theme].particle(p, i);
    } else if (theme === "ete") {
      p.kind = "glint";
      p.r = 1.2 + Math.random() * 2.4;
      p.s = 0.08 + Math.random() * 0.22;
    } else if (theme === "paques") {
      p.kind = "petal";
      p.r = 3 + Math.random() * 3;
      p.s = 0.35 + Math.random() * 0.6;
      p.c = ["#fbcfe8", "#ffffff", "#fde68a", "#f9a8d4", "#e9d5ff"][i % 5];
    } else {
      const bat = i % 9 === 0;
      p.kind = bat ? "bat" : "leaf";
      p.r = bat ? 7 + Math.random() * 5 : 4 + Math.random() * 3;
      p.s = bat ? 0.8 + Math.random() * 0.8 : 0.35 + Math.random() * 0.6;
      p.c = ["#ff8a1f", "#c2410c", "#a16207", "#ea580c"][i % 4];
      if (bat) p.y = Math.random() * h * 0.6;
    }
    return p;
  });
}

export function stepParticle(p, w, h) {
  p.drift += 0.01;
  p.rot += p.spin;
  if (p.kind === "bat") {
    p.x += p.s * 1.6;
    p.y += Math.sin(p.drift * 3) * 0.6;
    if (p.x > w + 30) {
      p.x = -30 - Math.random() * w;
      p.y = Math.random() * h * 0.6;
    }
    return;
  }
  if (p.kind === "glint" || p.kind === "fizz" || p.kind === "heart") {
    p.y -= p.s;
    p.x += Math.sin(p.drift * 1.5) * 0.25;
    if (p.y < -10) {
      p.y = h + 10;
      p.x = Math.random() * w;
    }
    return;
  }
  p.y += p.s;
  p.x += Math.sin(p.drift) * (p.kind === "dot" || p.kind === "crystal" ? 0.35 : 0.8);
  if (p.y > h + 10) {
    p.y = -10;
    p.x = Math.random() * w;
  }
}

export function drawParticle(ctx, p, alpha) {
  if (p.kind === "dot") {
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, 6.283);
    ctx.fill();
    return;
  }
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.globalAlpha = alpha;
  if (p.kind === "fizz") {
    // Bulles de champagne dorées qui remontent.
    ctx.strokeStyle = "rgba(242,210,122,.85)";
    ctx.lineWidth = 1;
    ctx.fillStyle = "rgba(255,236,170,.15)";
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, 6.283);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,240,.9)";
    ctx.beginPath();
    ctx.arc(-p.r * 0.35, -p.r * 0.35, p.r * 0.28, 0, 6.283);
    ctx.fill();
  } else if (p.kind === "heart") {
    ctx.rotate(Math.sin(p.drift * 2 + p.rot) * 0.25);
    ctx.globalAlpha = alpha * 0.7;
    const k = p.r / 8;
    ctx.scale(k, k);
    ctx.fillStyle = p.c;
    ctx.fill(new Path2D("M0 -2 C-2 -6 -8 -5 -8 0 C-8 5 -2 8 0 11 C2 8 8 5 8 0 C8 -5 2 -6 0 -2Z"));
  } else if (p.kind === "confetti") {
    ctx.rotate(p.rot);
    ctx.scale(1, Math.abs(Math.cos(p.drift * 4 + p.rot)) * 0.8 + 0.2);
    ctx.fillStyle = p.c;
    ctx.globalAlpha = alpha * 0.85;
    ctx.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9);
  } else if (p.kind === "glint") {
    // Poussière dorée qui flotte dans la lumière et scintille doucement.
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(p.drift * 3 + p.rot));
    ctx.globalAlpha = alpha * tw;
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r * 3);
    gr.addColorStop(0, "rgba(255,240,190,.95)");
    gr.addColorStop(0.35, "rgba(255,214,120,.45)");
    gr.addColorStop(1, "rgba(255,200,90,0)");
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(0, 0, p.r * 3, 0, 6.283);
    ctx.fill();
  } else if (p.kind === "crystal") {
    ctx.rotate(p.rot);
    ctx.strokeStyle = "rgba(255,255,255,.95)";
    ctx.lineWidth = 1.2;
    ctx.lineCap = "round";
    for (let k = 0; k < 6; k++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -p.r);
      ctx.moveTo(0, -p.r * 0.55);
      ctx.lineTo(p.r * 0.28, -p.r * 0.8);
      ctx.moveTo(0, -p.r * 0.55);
      ctx.lineTo(-p.r * 0.28, -p.r * 0.8);
      ctx.stroke();
    }
  } else if (p.kind === "petal") {
    ctx.rotate(p.rot);
    ctx.scale(1, 0.55 + Math.abs(Math.sin(p.drift * 2)) * 0.45);
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r, p.r * 0.6, 0, 0, 6.283);
    ctx.fill();
  } else if (p.kind === "leaf") {
    ctx.rotate(p.rot);
    ctx.scale(1, 0.4 + Math.abs(Math.sin(p.drift * 2)) * 0.6);
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.moveTo(0, -p.r);
    ctx.quadraticCurveTo(p.r, 0, 0, p.r);
    ctx.quadraticCurveTo(-p.r, 0, 0, -p.r);
    ctx.fill();
  } else if (p.kind === "bat") {
    const f = Math.sin(p.drift * 18) * 0.6 + 0.4;
    const s = p.r;
    ctx.fillStyle = "#2a2035";
    ctx.strokeStyle = "rgba(150,130,190,.55)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-s * 0.6, -s * f, -s * 1.6, -s * 0.2 * f);
    ctx.quadraticCurveTo(-s, 0, -s * 0.9, s * 0.35);
    ctx.quadraticCurveTo(-s * 0.4, s * 0.1, 0, s * 0.35);
    ctx.quadraticCurveTo(s * 0.4, s * 0.1, s * 0.9, s * 0.35);
    ctx.quadraticCurveTo(s, 0, s * 1.6, -s * 0.2 * f);
    ctx.quadraticCurveTo(s * 0.6, -s * f, 0, 0);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.3, 0, 6.283);
    ctx.fill();
  }
  ctx.restore();
}

// ---------- Petite gerbe au survol ----------
export function burst(theme, parent, x, y, w, position, count) {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (EXTRA[theme]) return extraBurst(EXTRA[theme].burst, parent, x, y, w, position, count);
  if (theme === "halloween") {
    // Une araignée descend au bout de son fil, gigote un peu, puis remonte.
    if (count) return; // menu : juste la lueur orange
    if (document.querySelectorAll(".tdeco-spd").length >= 3) return;
    const len = 46 + Math.random() * 40;
    const px = x + w * (0.2 + Math.random() * 0.6);
    const wrap = document.createElement("span");
    wrap.className = "tdeco-spd";
    wrap.style.cssText = `position:${position};left:${px}px;top:${y}px;width:0;height:0;pointer-events:none;z-index:70`;
    wrap.innerHTML =
      `<span style="position:absolute;left:0;top:0;width:1px;height:${len}px;background:rgba(216,210,230,.7);transform-origin:50% 0;transform:scaleY(0)"></span>` +
      `<span style="position:absolute;left:-16px;top:-17px;width:32px;height:35px;transform:translateY(0)"><svg width="32" height="35" viewBox="-13 -12 26 28" style="overflow:visible"><g fill="none" stroke="#4a3d5e" stroke-width="1.6" stroke-linecap="round"><path class="tdeco-legs" d="M-4 0 L-10 -6 L-12 -2 M-4 3 L-11 2 L-13 6 M-4 5 L-10 10 L-11 14 M4 0 L10 -6 L12 -2 M4 3 L11 2 L13 6 M4 5 L10 10 L11 14"/></g><ellipse cx="0" cy="4" rx="5.5" ry="6.5" fill="#1a1420" stroke="#8a77b0" stroke-width=".8"/><circle cx="0" cy="-3" r="3.6" fill="#1a1420" stroke="#8a77b0" stroke-width=".8"/><circle cx="-1.3" cy="-3.6" r=".9" fill="#ff8a1f"/><circle cx="1.3" cy="-3.6" r=".9" fill="#ff8a1f"/></svg></span>`;
    parent.appendChild(wrap);
    const [thread, spider] = wrap.children;
    const dur = 4200;
    const kf = [0, 0.3, 0.36, 0.42, 0.7, 1];
    thread.animate(
      [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }, { transform: "scaleY(.93)" }, { transform: "scaleY(1)" }, { transform: "scaleY(1)" }, { transform: "scaleY(0)" }].map((f, i) => ({ ...f, offset: kf[i] })),
      { duration: dur, easing: "ease-in-out", fill: "both" }
    );
    const sp = spider.animate(
      [
        { transform: "translateY(0) rotate(0deg)", opacity: 0 },
        { transform: `translateY(${len}px) rotate(4deg)`, opacity: 1 },
        { transform: `translateY(${len * 0.93}px) rotate(-6deg)`, opacity: 1 },
        { transform: `translateY(${len}px) rotate(5deg)`, opacity: 1 },
        { transform: `translateY(${len}px) rotate(-3deg)`, opacity: 1 },
        { transform: "translateY(0) rotate(0deg)", opacity: 0 },
      ].map((f, i) => ({ ...f, offset: kf[i] })),
      { duration: dur, easing: "ease-in-out", fill: "both" }
    );
    sp.onfinish = () => wrap.remove();
    return;
  }
  if (theme === "ete") {
    // Été : quelques reflets de soleil qui scintillent sur place, sans rien qui tombe.
    const ns = count ? 3 : Math.max(4, Math.min(8, Math.round(w / 90)));
    for (let i = 0; i < ns; i++) {
      const g = document.createElement("span");
      const sz = 8 + Math.random() * 8;
      g.style.cssText = `position:${position};left:${x + 10 + Math.random() * (w - 20)}px;top:${y + 2 + Math.random() * 16}px;width:${sz}px;height:${sz}px;pointer-events:none;z-index:70;opacity:0;background:radial-gradient(circle,#fff8d6 0 18%,transparent 22%),linear-gradient(90deg,transparent 44%,#ffe38a 50%,transparent 56%),linear-gradient(0deg,transparent 44%,#ffe38a 50%,transparent 56%)`;
      parent.appendChild(g);
      const a = g.animate(
        [
          { transform: "scale(.2) rotate(0deg)", opacity: 0 },
          { transform: "scale(1) rotate(45deg)", opacity: 1, offset: 0.4 },
          { transform: "scale(.3) rotate(90deg)", opacity: 0 },
        ],
        { duration: 900 + Math.random() * 500, delay: Math.random() * 300, easing: "ease-in-out", fill: "both" }
      );
      a.onfinish = () => g.remove();
    }
    return;
  }
  const n = count || Math.max(10, Math.min(26, Math.round(w / 18)));
  const cols = theme === "paques" ? ["#fbcfe8", "#fde68a", "#ffffff", "#c4b5fd", "#a7f3d0"] : theme === "ete" ? ["#7fe3f0", "#ffffff", "#4ecdc4", "#bff4fb"] : ["#f4f9ff"];
  for (let i = 0; i < n; i++) {
    const s = document.createElement("span");
    const size = theme === "halloween" ? 3 + Math.random() * 3 : 2 + Math.random() * 3.5;
    const c = cols[i % cols.length];
    const shape = theme === "paques" ? "border-radius:60% 40% 60% 40%" : theme === "halloween" ? "border-radius:50% 50% 50% 50%/40% 40% 60% 60%" : "border-radius:50%";
    const glow = theme === "noel" ? ";box-shadow:0 0 4px rgba(255,255,255,.7)" : "";
    s.style.cssText = `position:${position};left:${x + 12 + Math.random() * (w - 24)}px;top:${y + 4 + Math.random() * 10}px;width:${size}px;height:${theme === "halloween" ? size * 1.3 : size}px;${shape};background:${c}${glow};pointer-events:none;z-index:70`;
    parent.appendChild(s);
    const dx = (Math.random() - 0.5) * (theme === "halloween" ? 10 : 34);
    const dy = 22 + Math.random() * 48;
    const up = theme === "ete" ? -(14 + Math.random() * 18) : -(4 + Math.random() * 10);
    const dur = 650 + Math.random() * 650;
    const anim = s.animate(
      [
        { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
        { transform: `translate(${dx * 0.4}px,${up}px) rotate(40deg)`, opacity: 1, offset: 0.25 },
        { transform: `translate(${dx}px,${dy}px) rotate(160deg)`, opacity: 0 },
      ],
      { duration: dur, easing: theme === "halloween" ? "cubic-bezier(.5,0,.9,.6)" : "cubic-bezier(.3,.6,.5,1)" }
    );
    anim.onfinish = () => s.remove();
  }
}
