"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Copy, RotateCcw, Save, Trash2 } from "lucide-react";
import { PageShell, PageHeader } from "@/components/PageShell";
import LabeledSelect from "@/components/LabeledSelect";
import { useCanEdit } from "@/lib/use-can-edit";
import { useToast } from "@/components/ToastProvider";
import { BANNER_LOGO } from "@/lib/banner-logo";

// Générateur de bannières Discord (admins) : tout se dessine dans un canvas,
// rien n'est envoyé au serveur. Les modèles perso sont gardés dans le
// navigateur (localStorage).

const FONTS: { family: string; weights: number[] }[] = [
  { family: "Montserrat", weights: [400, 600, 700, 800, 900] },
  { family: "Poppins", weights: [400, 600, 700, 800, 900] },
  { family: "Raleway", weights: [400, 600, 700, 800, 900] },
  { family: "Unbounded", weights: [400, 600, 700, 800, 900] },
  { family: "Exo 2", weights: [400, 600, 700, 800, 900] },
  { family: "Orbitron", weights: [400, 600, 700, 800, 900] },
  { family: "Cinzel", weights: [400, 600, 700, 800, 900] },
  { family: "Playfair Display", weights: [400, 600, 700, 800, 900] },
  { family: "Cormorant Garamond", weights: [400, 600, 700] },
  { family: "Lora", weights: [400, 600, 700] },
  { family: "Oswald", weights: [400, 600, 700] },
  { family: "Anton", weights: [400] },
  { family: "Bebas Neue", weights: [400] },
  { family: "Archivo Black", weights: [400] },
  { family: "Russo One", weights: [400] },
  { family: "Black Ops One", weights: [400] },
  { family: "Audiowide", weights: [400] },
  { family: "Righteous", weights: [400] },
  { family: "Bungee", weights: [400] },
  { family: "Monoton", weights: [400] },
  { family: "Lobster", weights: [400] },
  { family: "Pacifico", weights: [400] },
  { family: "Great Vibes", weights: [400] },
  { family: "Dancing Script", weights: [400, 600, 700] },
];

const FONTS_URL =
  "https://fonts.googleapis.com/css2?" +
  FONTS.map((f) =>
    f.weights.length > 1
      ? `family=${f.family.replace(/ /g, "+")}:wght@${f.weights.join(";")}`
      : `family=${f.family.replace(/ /g, "+")}`
  ).join("&") +
  "&display=swap";

const FORMATS = {
  long: { w: 1800, h: 260, label: "Longue (2700 × 390)" },
  tres: { w: 2000, h: 220, label: "Très longue (3000 × 330)" },
  large: { w: 1600, h: 400, label: "Large (2400 × 600)" },
  carre: { w: 1200, h: 600, label: "Haute (1800 × 900)" },
} as const;
type FormatKey = keyof typeof FORMATS;

type Settings = {
  format: FormatKey;
  title: string;
  top: string;
  sub: string;
  upper: boolean;
  font: string;
  weight: number;
  spacing: number; // espacement des lettres, en % de la taille
  maxSize: number; // taille max du titre (à 260 px de haut)
  subFont: string;
  subWeight: number;
  subItalic: boolean;
  topFont: string;
  // couleurs
  bg: string;
  glow: string;
  glowPower: number;
  bottomGlow: string;
  neon: string;
  neonCore: string;
  neonPower: number;
  titleTop: string;
  titleBottom: string;
  titleGlow: string;
  titleGlowPower: number;
  titleShadow: boolean;
  topColor: string;
  rules: string;
  subColor: string;
  frame: string;
  city: string;
  windows: string;
  sparks: string;
  logoTint: string;
  logoOriginal: boolean;
  // éléments
  showNeon: boolean;
  showFrame: boolean;
  showCity: boolean;
  showSparks: boolean;
  showLogos: boolean;
  showRules: boolean;
  spread: number; // écart des néons (en % de la largeur)
  slant: number; // inclinaison des néons
};

const BASE: Settings = {
  format: "long",
  title: "TARIFS BOUTIQUE",
  top: "ARCADIUS",
  sub: "",
  upper: true,
  font: "Montserrat",
  weight: 800,
  spacing: 8,
  maxSize: 76,
  subFont: "Great Vibes",
  subWeight: 400,
  subItalic: false,
  topFont: "Montserrat",
  bg: "#040a1f",
  glow: "#3b82f6",
  glowPower: 60,
  bottomGlow: "#0a2a6b",
  neon: "#5aa2ff",
  neonCore: "#ffffff",
  neonPower: 100,
  titleTop: "#ffffff",
  titleBottom: "#8fc1ff",
  titleGlow: "#3b82f6",
  titleGlowPower: 90,
  titleShadow: true,
  topColor: "#ffffff",
  rules: "#8fc1ff",
  subColor: "#9cc8ff",
  frame: "#8fc1ff",
  city: "#60a5fa",
  windows: "#5aa2ff",
  sparks: "#ffffff",
  logoTint: "#3b82f6",
  logoOriginal: true,
  showNeon: true,
  showFrame: true,
  showCity: true,
  showSparks: true,
  showLogos: true,
  showRules: true,
  spread: 25,
  slant: 100,
};

const PRESETS: { name: string; s: Partial<Settings> }[] = [
  { name: "Bleu Arcadius", s: {} },
  {
    name: "Bleu & or",
    s: {
      bg: "#050a1d", glow: "#2563eb", bottomGlow: "#0b1a46", neon: "#ffb347", neonCore: "#fff3c4",
      titleTop: "#fff3c4", titleBottom: "#d99a3a", titleGlow: "#2563eb", topColor: "#fff3c4", rules: "#d99a3a",
      subColor: "#ffb35c", frame: "#d99a3a", city: "#3b82f6", windows: "#ffb347", sparks: "#fff3c4",
    },
  },
  {
    name: "Nuit dorée",
    s: {
      bg: "#0b0705", glow: "#ea781e", glowPower: 45, bottomGlow: "#2a160a", neon: "#ff9a3c", neonCore: "#fff1c9",
      titleTop: "#fff1c9", titleBottom: "#c98a2e", titleGlow: "#ea781e", topColor: "#fff1c9", rules: "#c98a2e",
      subColor: "#ff9d45", frame: "#c98a2e", city: "#ff963c", windows: "#ff9a3c", sparks: "#fff1c9",
    },
  },
  {
    name: "Rose néon",
    s: {
      bg: "#0c0610", glow: "#ec4899", bottomGlow: "#3b0a2a", neon: "#ff4fb4", neonCore: "#ffe4f3",
      titleTop: "#ffffff", titleBottom: "#f9a8d4", titleGlow: "#ec4899", topColor: "#ffe4f3", rules: "#f9a8d4",
      subColor: "#f9a8d4", frame: "#f9a8d4", city: "#ec4899", windows: "#ff4fb4", sparks: "#ffe4f3",
      logoOriginal: false, logoTint: "#ec4899",
    },
  },
  {
    name: "Violet cyber",
    s: {
      bg: "#07051a", glow: "#7c3aed", bottomGlow: "#1e0b4b", neon: "#22d3ee", neonCore: "#ecfeff",
      titleTop: "#ffffff", titleBottom: "#c4b5fd", titleGlow: "#7c3aed", topColor: "#e9d5ff", rules: "#22d3ee",
      subColor: "#67e8f9", frame: "#a78bfa", city: "#8b5cf6", windows: "#22d3ee", sparks: "#ecfeff",
      font: "Orbitron", weight: 900, logoOriginal: false, logoTint: "#a78bfa",
    },
  },
];

// Thèmes de saison : couleurs + police + sous-titre prêts à l'emploi.
const THEMES: { name: string; s: Partial<Settings> }[] = [
  {
    name: "🎃 Halloween",
    s: {
      bg: "#0b0705", glow: "#ea580c", glowPower: 55, bottomGlow: "#2e1065", neon: "#ff7a1a", neonCore: "#ffedd5",
      titleTop: "#fff1c9", titleBottom: "#f59e0b", titleGlow: "#ea580c", topColor: "#fde68a", rules: "#f59e0b",
      subColor: "#fb923c", frame: "#c2410c", city: "#7c3aed", windows: "#ff7a1a", sparks: "#fde68a",
      font: "Cinzel", weight: 900, subFont: "Great Vibes", sub: "Joyeux Halloween",
    },
  },
  {
    name: "🎄 Noël",
    s: {
      bg: "#06120c", glow: "#16a34a", bottomGlow: "#3b0a0a", neon: "#ef4444", neonCore: "#fff1f1",
      titleTop: "#ffffff", titleBottom: "#fcd34d", titleGlow: "#dc2626", topColor: "#fef3c7", rules: "#fcd34d",
      subColor: "#fca5a5", frame: "#fcd34d", city: "#22c55e", windows: "#fcd34d", sparks: "#ffffff",
      font: "Cinzel", weight: 900, subFont: "Great Vibes", sub: "Joyeuses fêtes",
    },
  },
  {
    name: "🥂 Nouvel An",
    s: {
      bg: "#07060a", glow: "#a16207", glowPower: 50, bottomGlow: "#1f1a0a", neon: "#facc15", neonCore: "#fffbeb",
      titleTop: "#fffbeb", titleBottom: "#eab308", titleGlow: "#ca8a04", topColor: "#fef9c3", rules: "#eab308",
      subColor: "#fde047", frame: "#ca8a04", city: "#a1a1aa", windows: "#facc15", sparks: "#fffbeb",
      font: "Playfair Display", weight: 900, subFont: "Great Vibes", sub: "Bonne année",
    },
  },
  {
    name: "💘 Saint-Valentin",
    s: {
      bg: "#12040a", glow: "#e11d48", bottomGlow: "#4c0519", neon: "#fb7185", neonCore: "#fff1f2",
      titleTop: "#ffffff", titleBottom: "#fda4af", titleGlow: "#e11d48", topColor: "#ffe4e6", rules: "#fda4af",
      subColor: "#fb7185", frame: "#fda4af", city: "#be123c", windows: "#fb7185", sparks: "#fff1f2",
      font: "Playfair Display", weight: 800, subFont: "Great Vibes", sub: "Joyeuse Saint-Valentin",
      logoOriginal: false, logoTint: "#e11d48",
    },
  },
  {
    name: "🐣 Pâques",
    s: {
      bg: "#0a0f14", glow: "#a78bfa", bottomGlow: "#14532d", neon: "#fde047", neonCore: "#fefce8",
      titleTop: "#ffffff", titleBottom: "#c4b5fd", titleGlow: "#8b5cf6", topColor: "#ecfccb", rules: "#86efac",
      subColor: "#fde047", frame: "#a7f3d0", city: "#34d399", windows: "#fde047", sparks: "#fefce8",
      font: "Poppins", weight: 800, subFont: "Dancing Script", subWeight: 700, sub: "Joyeuses Pâques",
    },
  },
  {
    name: "☀️ Été",
    s: {
      bg: "#04121a", glow: "#06b6d4", bottomGlow: "#7c2d12", neon: "#fb923c", neonCore: "#fff7ed",
      titleTop: "#ffffff", titleBottom: "#67e8f9", titleGlow: "#0891b2", topColor: "#cffafe", rules: "#fdba74",
      subColor: "#fdba74", frame: "#67e8f9", city: "#0e7490", windows: "#fb923c", sparks: "#fff7ed",
      font: "Righteous", weight: 400, subFont: "Pacifico", sub: "Bel été à Los Santos",
    },
  },
];

const STORE_KEY = "arcadius-bannieres";
const SPARKS = [[.167, .19, .7], [.828, .23, .8], [.1, .42, .4], [.9, .15, .5], [.944, .46, .35], [.053, .27, .5], [.456, .1, .35], [.556, .89, .4]];

function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// Immeubles : toujours les mêmes (graine fixe).
function makeCity() {
  let seed = 7;
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const out: { side: number; x: number; w: number; h: number; wins: [number, number][] }[] = [];
  for (const side of [0, 1]) {
    let x = 0;
    while (x < 640) {
      const w = 26 + R() * 32, h = 45 + R() * 105;
      const wins: [number, number][] = [];
      const n = 1 + Math.floor(R() * 5);
      for (let i = 0; i < n; i++) wins.push([4 + R() * (w - 12), 10 + R() * (h - 24)]);
      out.push({ side, x, w, h, wins });
      x += w + 2 + R() * 8;
    }
  }
  return out;
}
const CITY = makeCity();

function drawBanner(cv: HTMLCanvasElement, s: Settings, logo: HTMLCanvasElement | HTMLImageElement | null) {
  const { w: W, h: H } = FORMATS[s.format];
  const SC = 1.5;
  cv.width = W * SC;
  cv.height = H * SC;
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  const k = H / 260;
  ctx.setTransform(SC, 0, 0, SC, 0, 0);
  ctx.fillStyle = s.bg;
  ctx.fillRect(0, 0, W, H);

  // Lueurs du fond
  const ellipse = (cx: number, cy: number, rx: number, ry: number, color: string, a: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx / ry, 1);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, ry);
    g.addColorStop(0, hexA(color, a));
    g.addColorStop(0.7, hexA(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(-ry, -ry, ry * 2, ry * 2);
    ctx.restore();
  };
  ellipse(W / 2, H * 1.3, W * 0.56, H, s.bottomGlow, 1);
  ellipse(W / 2, H * 0.6, W * 0.35, H * 0.65, s.glow, s.glowPower / 100);

  // Ville
  if (s.showCity) {
    for (const b of CITY) {
      const fade = Math.max(0, 1 - Math.max(0, b.x - W * 0.11) / (W * 0.17));
      if (fade <= 0) continue;
      const bh = b.h * k, bw = b.w * Math.min(k, 1.3);
      const bx = b.side ? W - b.x * Math.min(k, 1.3) - bw : b.x * Math.min(k, 1.3);
      const by = H - bh;
      ctx.globalAlpha = fade;
      const g = ctx.createLinearGradient(0, by, 0, H + 90 * k);
      g.addColorStop(0, hexA(s.city, 0.22));
      g.addColorStop(1, hexA(s.city, 0));
      ctx.fillStyle = g;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = hexA(s.city, 0.22);
      ctx.fillRect(bx, by, bw, 1);
      ctx.fillStyle = s.windows;
      ctx.globalAlpha = fade * 0.55;
      for (const [wx, wy] of b.wins) ctx.fillRect(bx + wx * Math.min(k, 1.3), H - wy * k - 4, 3, 4);
    }
    ctx.globalAlpha = 1;
  }
  for (const side of [0, 1]) {
    const sw = W * 0.34;
    const g = ctx.createLinearGradient(side ? W : 0, 0, side ? W - sw : sw, 0);
    g.addColorStop(0, "rgba(0,0,0,.55)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(side ? W - sw : 0, 0, sw, H);
  }

  // Néons (prolongés au-delà des bords)
  const spread = (s.spread / 100) * W;
  const slant = s.slant * k * 0.5;
  if (s.showNeon) {
    const beams: [number, number, number, number][] = [-1, 1].map((d) => {
      const x1 = W / 2 + d * (spread + slant), x2 = W / 2 + d * (spread - slant);
      const dx = x2 - x1, dy = -H;
      return [x1 - dx * 0.15, H - dy * 0.15, x2 + dx * 0.15, 0 + dy * 0.15];
    });
    const p = s.neonPower / 100;
    const passes = [
      { w: 26, blur: 60, a: 0.35 * p, c: s.neon },
      { w: 14, blur: 34, a: 0.55 * p, c: s.neon },
      { w: 7, blur: 16, a: Math.min(1, 0.95 * p), c: s.neon },
      { w: 3.2, blur: 6, a: 1, c: s.neonCore },
    ];
    ctx.lineCap = "round";
    for (const ps of passes) {
      for (const [x1, y1, x2, y2] of beams) {
        ctx.save();
        ctx.globalAlpha = ps.a;
        ctx.strokeStyle = ps.c;
        ctx.lineWidth = ps.w;
        ctx.shadowColor = s.neon;
        ctx.shadowBlur = ps.blur * p;
        if (ps.w > 10) ctx.filter = `blur(${ps.w / 2}px)`;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Cadre
  if (s.showFrame) {
    ctx.strokeStyle = s.frame;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(11.75, 11.75, W - 23.5, H - 23.5);
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 1;
    ctx.strokeRect(17.5, 17.5, W - 35, H - 35);
    ctx.globalAlpha = 1;
  }

  // Étincelles
  if (s.showSparks) {
    for (const [x, y, o] of SPARKS) {
      ctx.save();
      ctx.globalAlpha = o;
      ctx.fillStyle = s.sparks;
      ctx.shadowColor = s.neon;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(x * W, y * H, 1.6, 0, 7);
      ctx.fill();
      ctx.restore();
    }
  }

  // Textes
  const title = (s.upper ? s.title.toUpperCase() : s.title).trim() || "TITRE";
  const top = (s.upper ? s.top.toUpperCase() : s.top).trim();
  const sub = s.sub.trim();
  const maxW = s.showNeon ? 2 * (spread - slant * 0.35) - 70 : W - 120;
  const hasTop = !!top || s.showLogos;
  const topH = hasTop ? 34 * k : 0;
  const topGap = hasTop ? 10 * k : 0;

  const titleFont = (sz: number) => `${s.weight} ${sz}px "${s.font}"`;
  const fit = (sz: number) => {
    ctx.font = titleFont(sz);
    ctx.letterSpacing = `${(sz * s.spacing) / 100}px`;
    return ctx.measureText(title).width;
  };
  let size = s.maxSize * k;
  let subSize = sub ? size * 0.55 : 0;
  const blockH = () => topH + topGap + size * 0.78 + (sub ? 10 * k + subSize * 0.85 : 0);
  while ((fit(size) > maxW || blockH() > H - 50 * k) && size > 20) {
    size -= 2;
    subSize = sub ? size * 0.55 : 0;
  }
  if (sub) {
    ctx.font = `${s.subItalic ? "italic " : ""}${s.subWeight} ${subSize}px "${s.subFont}"`;
    ctx.letterSpacing = "0px";
    while (ctx.measureText(sub).width > maxW && subSize > 14) {
      subSize -= 2;
      ctx.font = `${s.subItalic ? "italic " : ""}${s.subWeight} ${subSize}px "${s.subFont}"`;
    }
  }
  const y0 = (H - blockH()) / 2 + 4 * k;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  if (hasTop) {
    const fs = 15 * k;
    ctx.font = `600 ${fs}px "${s.topFont}"`;
    ctx.letterSpacing = `${fs * 0.42}px`;
    const tw = top ? ctx.measureText(top).width - fs * 0.42 : 0;
    const cx = W / 2, ly = y0 + 17 * k;
    const lw = s.showLogos ? 34 * k : 0, pad = 18 * k;
    const half = tw / 2 + (s.showLogos ? pad + lw : 0) + pad;
    if (s.showRules) {
      for (const dir of [-1, 1]) {
        const xs = cx + dir * half, xe = xs + dir * 120 * k;
        const g = ctx.createLinearGradient(xe, 0, xs, 0);
        g.addColorStop(0, hexA(s.rules, 0));
        g.addColorStop(1, s.rules);
        ctx.fillStyle = g;
        ctx.fillRect(Math.min(xs, xe), ly - 0.75, 120 * k, 1.5);
      }
    }
    if (s.showLogos && logo) {
      ctx.save();
      ctx.shadowColor = hexA(s.logoOriginal ? s.glow : s.logoTint, 0.8);
      ctx.shadowBlur = 10;
      if (top) {
        ctx.drawImage(logo, cx - tw / 2 - pad - lw, ly - 17 * k, lw, 33 * k);
        ctx.drawImage(logo, cx + tw / 2 + pad, ly - 17 * k, lw, 33 * k);
      } else {
        ctx.drawImage(logo, cx - lw / 2, ly - 17 * k, lw, 33 * k);
      }
      ctx.restore();
    }
    if (top) {
      ctx.fillStyle = s.topColor;
      ctx.textBaseline = "middle";
      ctx.fillText(top, cx - tw / 2, ly + 1);
      ctx.textBaseline = "alphabetic";
    }
  }

  fit(size);
  const w = ctx.measureText(title).width - (size * s.spacing) / 100;
  const tx = W / 2 - w / 2;
  const ty = y0 + topH + topGap + size * 0.78;
  if (s.titleShadow) {
    ctx.fillStyle = "rgba(0,0,0,.55)";
    ctx.fillText(title, tx, ty + 3 * k);
  }
  if (s.titleGlowPower > 0) {
    ctx.save();
    ctx.shadowColor = hexA(s.titleGlow, Math.min(1, s.titleGlowPower / 100));
    ctx.shadowBlur = 22 * (s.titleGlowPower / 90);
    ctx.fillStyle = s.titleBottom;
    ctx.fillText(title, tx, ty);
    ctx.restore();
  }
  const tg = ctx.createLinearGradient(0, ty - size * 0.75, 0, ty);
  tg.addColorStop(0.15, s.titleTop);
  tg.addColorStop(0.85, s.titleBottom);
  ctx.fillStyle = tg;
  ctx.fillText(title, tx, ty);

  if (sub) {
    ctx.font = `${s.subItalic ? "italic " : ""}${s.subWeight} ${subSize}px "${s.subFont}"`;
    ctx.letterSpacing = "0px";
    const sw = ctx.measureText(sub).width;
    const sy = ty + 10 * k + subSize * 0.85;
    ctx.save();
    ctx.shadowColor = hexA(s.titleGlow, 0.8);
    ctx.shadowBlur = 16;
    ctx.fillStyle = s.subColor;
    ctx.fillText(sub, W / 2 - sw / 2, sy);
    ctx.restore();
  }
  ctx.letterSpacing = "0px";
}

/** Logo recoloré (ou d'origine) dans un petit canvas. */
function tintedLogo(img: HTMLImageElement, s: Settings) {
  if (s.logoOriginal) return img;
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const x = c.getContext("2d");
  if (!x) return img;
  x.drawImage(img, 0, 0);
  x.globalCompositeOperation = "color";
  x.fillStyle = s.logoTint;
  x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = "destination-in";
  x.drawImage(img, 0, 0);
  return c;
}

function Color({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm py-1">
      <span className="text-[rgb(var(--muted))]">{label}</span>
      <span className="flex items-center gap-2">
        <span className="text-[11px] font-mono text-[rgb(var(--muted))] uppercase">{value}</span>
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-9 h-9 rounded-lg cursor-pointer bg-transparent border border-white/10 p-0.5"
        />
      </span>
    </label>
  );
}

function Range({ label, value, min, max, step = 1, unit = "", onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <label className="flex flex-col gap-1 text-sm py-1">
      <span className="flex justify-between text-[rgb(var(--muted))]">
        {label}
        <span className="text-[rgb(var(--foreground))]">
          {value}
          {unit}
        </span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[rgb(var(--brand-500))]" />
    </label>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm py-1 cursor-pointer">
      <span className="text-[rgb(var(--muted))]">{label}</span>
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="w-4 h-4 accent-[rgb(var(--brand-500))]" />
    </label>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="card-hover glass-strong rounded-xl p-4 flex flex-col gap-1">
      <p className="text-xs uppercase tracking-wide text-[rgb(var(--muted))] mb-1">{title}</p>
      {children}
    </div>
  );
}

const TEXT_INPUT = "glass rounded-lg px-3 py-2 text-sm w-full outline-none border border-transparent focus:border-[rgb(var(--brand-500)/0.5)]";

export default function BannieresPage() {
  const { isAdmin } = useCanEdit();
  const toast = useToast();
  const [s, setS] = useState<Settings>(BASE);
  const [saved, setSaved] = useState<{ name: string; s: Settings }[]>([]);
  const [saveName, setSaveName] = useState("");
  const [fontsReady, setFontsReady] = useState(0);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const logoRef = useRef<HTMLImageElement | null>(null);
  const set = <K extends keyof Settings>(key: K, v: Settings[K]) => setS((p) => ({ ...p, [key]: v }));

  // Polices Google + logo + modèles enregistrés.
  useEffect(() => {
    if (!document.getElementById("banner-fonts")) {
      const l = document.createElement("link");
      l.id = "banner-fonts";
      l.rel = "stylesheet";
      l.href = FONTS_URL;
      document.head.appendChild(l);
    }
    const img = new Image();
    img.onload = () => {
      logoRef.current = img;
      setFontsReady((n) => n + 1);
    };
    img.src = BANNER_LOGO;
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const d = JSON.parse(raw) as { last?: Settings; saved?: { name: string; s: Settings }[] };
        if (d.last) setS({ ...BASE, ...d.last });
        if (Array.isArray(d.saved)) setSaved(d.saved);
      }
    } catch {}
  }, []);

  // La police choisie doit être chargée avant de dessiner.
  useEffect(() => {
    let off = false;
    Promise.all([
      document.fonts.load(`${s.weight} 40px "${s.font}"`),
      document.fonts.load(`${s.subItalic ? "italic " : ""}${s.subWeight} 40px "${s.subFont}"`),
      document.fonts.load(`600 20px "${s.topFont}"`),
    ])
      .catch(() => {})
      .then(() => !off && setFontsReady((n) => n + 1));
    // Le fichier des polices peut arriver un peu après : on redessine encore une fois.
    const t = setTimeout(() => !off && setFontsReady((n) => n + 1), 1200);
    return () => {
      off = true;
      clearTimeout(t);
    };
  }, [s.font, s.weight, s.subFont, s.subWeight, s.subItalic, s.topFont]);

  useEffect(() => {
    if (!cvRef.current) return;
    drawBanner(cvRef.current, s, logoRef.current ? tintedLogo(logoRef.current, s) : null);
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ last: s, saved }));
    } catch {}
  }, [s, saved, fontsReady]);

  const fileName = () =>
    "banniere-" +
    (s.title.trim() || "arcadius")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") +
    ".png";

  function download() {
    cvRef.current?.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName();
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }, "image/png");
  }

  function copy() {
    cvRef.current?.toBlob(async (blob) => {
      if (!blob) return;
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        toast("Image copiée — colle-la dans Discord avec Ctrl+V.");
      } catch {
        toast("Copie impossible ici, utilise « Télécharger ».", "error");
      }
    }, "image/png");
  }

  function saveModel() {
    const name = saveName.trim() || s.title.trim() || "Mon modèle";
    setSaved((list) => [...list.filter((m) => m.name !== name), { name, s }]);
    setSaveName("");
    toast(`Modèle « ${name} » enregistré.`);
  }

  if (!isAdmin) {
    return (
      <PageShell>
        <PageHeader title="Banner Discord" subtitle="Accès réservé aux administrateurs" />
        <p className="text-sm text-[rgb(var(--muted))]">Tu n&apos;as pas accès à cette page.</p>
      </PageShell>
    );
  }

  const fontOptions = FONTS.map((f) => ({ value: f.family, label: f.family }));
  const weightsOf = (fam: string) => FONTS.find((f) => f.family === fam)?.weights ?? [400];
  const weightLabel: Record<number, string> = { 400: "Normal", 600: "Semi-gras", 700: "Gras", 800: "Très gras", 900: "Extra" };

  return (
    <PageShell>
      <Link
        href="/administration"
        className="flex items-center gap-1.5 text-xs text-[rgb(var(--muted))] hover:text-[rgb(var(--brand-400))] mb-3"
      >
        <ArrowLeft size={13} />
        Administration
      </Link>
      <PageHeader title="Banner Discord" subtitle="Crée une bannière de titre pour tes messages Discord : tout se met à jour en direct" />

      <div className="rounded-xl overflow-hidden border border-white/10 shadow-2xl mb-3 bg-black/40">
        <canvas ref={cvRef} className="block w-full h-auto" />
      </div>

      <div className="flex flex-wrap gap-2 items-center mb-5">
        <button onClick={download} className="inline-flex items-center gap-2 text-sm font-medium rounded-xl px-4 py-2.5 bg-[rgb(var(--brand-500))] text-white">
          <Download size={14} /> Télécharger
        </button>
        <button onClick={copy} className="inline-flex items-center gap-2 text-sm rounded-xl px-4 py-2.5 glass">
          <Copy size={14} /> Copier l&apos;image
        </button>
        <span className="flex-1" />
        <span className="text-xs text-[rgb(var(--muted))]">Styles :</span>
        {PRESETS.map((p) => (
          <button
            key={p.name}
            onClick={() => setS((cur) => ({ ...BASE, ...p.s, title: cur.title, top: cur.top, sub: p.s.sub ?? cur.sub, format: cur.format }))}
            className="text-xs rounded-full px-3 py-1.5 border border-white/10 hover:border-[rgb(var(--brand-500)/0.6)] bg-white/[0.03]"
          >
            {p.name}
          </button>
        ))}
        <span className="w-full" />
        <span className="flex-1" />
        <span className="text-xs text-[rgb(var(--muted))]">Thèmes :</span>
        {THEMES.map((p) => (
          <button
            key={p.name}
            onClick={() => setS((cur) => ({ ...BASE, ...p.s, title: cur.title, top: cur.top, format: cur.format }))}
            className="text-xs rounded-full px-3 py-1.5 border border-white/10 hover:border-[rgb(var(--brand-500)/0.6)] bg-white/[0.03]"
          >
            {p.name}
          </button>
        ))}
        <button
          onClick={() => setS(BASE)}
          className="inline-flex items-center gap-1 text-xs text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))] px-2"
          title="Tout remettre comme au début"
        >
          <RotateCcw size={12} /> Réinitialiser
        </button>
      </div>

      <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))" }}>
        <Panel title="Textes">
          <label className="text-sm text-[rgb(var(--muted))] flex flex-col gap-1 py-1">
            Titre
            <input value={s.title} onChange={(e) => set("title", e.target.value)} className={TEXT_INPUT} maxLength={50} />
          </label>
          <label className="text-sm text-[rgb(var(--muted))] flex flex-col gap-1 py-1">
            Petit texte au-dessus (vide = rien)
            <input value={s.top} onChange={(e) => set("top", e.target.value)} className={TEXT_INPUT} maxLength={40} />
          </label>
          <label className="text-sm text-[rgb(var(--muted))] flex flex-col gap-1 py-1">
            Sous-titre en dessous (vide = rien)
            <input value={s.sub} onChange={(e) => set("sub", e.target.value)} className={TEXT_INPUT} maxLength={60} placeholder="ex. Joyeuses fêtes" />
          </label>
          <Toggle label="Tout en majuscules" value={s.upper} onChange={(v) => set("upper", v)} />
        </Panel>

        <Panel title="Police du titre">
          <LabeledSelect
            fullWidth
            value={s.font}
            onChange={(v) => setS((p) => ({ ...p, font: v, weight: weightsOf(v).includes(p.weight) ? p.weight : weightsOf(v).slice(-1)[0] }))}
            options={fontOptions}
          />
          {weightsOf(s.font).length > 1 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {weightsOf(s.font).map((wt) => (
                <button
                  key={wt}
                  onClick={() => set("weight", wt)}
                  className={`text-xs rounded-full px-2.5 py-1 border ${
                    s.weight === wt ? "border-[rgb(var(--brand-500))] bg-[rgb(var(--brand-500)/0.15)]" : "border-white/10 text-[rgb(var(--muted))]"
                  }`}
                >
                  {weightLabel[wt] ?? wt}
                </button>
              ))}
            </div>
          )}
          <Range label="Taille max" value={s.maxSize} min={30} max={140} onChange={(v) => set("maxSize", v)} unit=" px" />
          <Range label="Espacement des lettres" value={s.spacing} min={-5} max={40} onChange={(v) => set("spacing", v)} unit=" %" />
          <p className="text-xs text-[rgb(var(--muted))] mt-1">Police du petit texte</p>
          <LabeledSelect fullWidth value={s.topFont} onChange={(v) => set("topFont", v)} options={fontOptions} />
        </Panel>

        <Panel title="Sous-titre">
          <LabeledSelect
            fullWidth
            value={s.subFont}
            onChange={(v) => setS((p) => ({ ...p, subFont: v, subWeight: weightsOf(v)[0] }))}
            options={fontOptions}
          />
          {weightsOf(s.subFont).length > 1 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {weightsOf(s.subFont).map((wt) => (
                <button
                  key={wt}
                  onClick={() => set("subWeight", wt)}
                  className={`text-xs rounded-full px-2.5 py-1 border ${
                    s.subWeight === wt ? "border-[rgb(var(--brand-500))] bg-[rgb(var(--brand-500)/0.15)]" : "border-white/10 text-[rgb(var(--muted))]"
                  }`}
                >
                  {weightLabel[wt] ?? wt}
                </button>
              ))}
            </div>
          )}
          <Toggle label="Italique" value={s.subItalic} onChange={(v) => set("subItalic", v)} />
          <Color label="Couleur" value={s.subColor} onChange={(v) => set("subColor", v)} />
          <p className="text-xs text-[rgb(var(--muted))]">S&apos;affiche seulement si tu écris un sous-titre.</p>
        </Panel>

        <Panel title="Couleurs du titre">
          <Color label="Haut du dégradé" value={s.titleTop} onChange={(v) => set("titleTop", v)} />
          <Color label="Bas du dégradé" value={s.titleBottom} onChange={(v) => set("titleBottom", v)} />
          <Color label="Lueur" value={s.titleGlow} onChange={(v) => set("titleGlow", v)} />
          <Range label="Force de la lueur" value={s.titleGlowPower} min={0} max={200} onChange={(v) => set("titleGlowPower", v)} unit=" %" />
          <Toggle label="Ombre portée" value={s.titleShadow} onChange={(v) => set("titleShadow", v)} />
          <Color label="Petit texte" value={s.topColor} onChange={(v) => set("topColor", v)} />
          <Color label="Filets à côté" value={s.rules} onChange={(v) => set("rules", v)} />
        </Panel>

        <Panel title="Néons">
          <Toggle label="Afficher les néons" value={s.showNeon} onChange={(v) => set("showNeon", v)} />
          <Color label="Couleur du néon" value={s.neon} onChange={(v) => set("neon", v)} />
          <Color label="Cœur du néon" value={s.neonCore} onChange={(v) => set("neonCore", v)} />
          <Range label="Intensité" value={s.neonPower} min={20} max={200} onChange={(v) => set("neonPower", v)} unit=" %" />
          <Range label="Écart" value={s.spread} min={12} max={45} onChange={(v) => set("spread", v)} unit=" %" />
          <Range label="Inclinaison" value={s.slant} min={-200} max={200} onChange={(v) => set("slant", v)} />
        </Panel>

        <Panel title="Fond">
          <Color label="Fond" value={s.bg} onChange={(v) => set("bg", v)} />
          <Color label="Lumière au centre" value={s.glow} onChange={(v) => set("glow", v)} />
          <Range label="Force de la lumière" value={s.glowPower} min={0} max={100} onChange={(v) => set("glowPower", v)} unit=" %" />
          <Color label="Lumière du bas" value={s.bottomGlow} onChange={(v) => set("bottomGlow", v)} />
          <Toggle label="Cadre" value={s.showFrame} onChange={(v) => set("showFrame", v)} />
          <Color label="Couleur du cadre" value={s.frame} onChange={(v) => set("frame", v)} />
        </Panel>

        <Panel title="Ville et étincelles">
          <Toggle label="Immeubles sur les côtés" value={s.showCity} onChange={(v) => set("showCity", v)} />
          <Color label="Immeubles" value={s.city} onChange={(v) => set("city", v)} />
          <Color label="Fenêtres" value={s.windows} onChange={(v) => set("windows", v)} />
          <Toggle label="Étincelles" value={s.showSparks} onChange={(v) => set("showSparks", v)} />
          <Color label="Couleur des étincelles" value={s.sparks} onChange={(v) => set("sparks", v)} />
        </Panel>

        <Panel title="Logos Arcadius">
          <Toggle label="Afficher les logos" value={s.showLogos} onChange={(v) => set("showLogos", v)} />
          <Toggle label="Couleurs d'origine" value={s.logoOriginal} onChange={(v) => set("logoOriginal", v)} />
          {!s.logoOriginal && <Color label="Couleur des logos" value={s.logoTint} onChange={(v) => set("logoTint", v)} />}
          <Toggle label="Filets à côté du petit texte" value={s.showRules} onChange={(v) => set("showRules", v)} />
        </Panel>

        <Panel title="Format et modèles">
          <LabeledSelect
            fullWidth
            value={s.format}
            onChange={(v) => set("format", v as FormatKey)}
            options={(Object.keys(FORMATS) as FormatKey[]).map((key) => ({ value: key, label: FORMATS[key].label }))}
          />
          <div className="flex gap-2 mt-3">
            <input value={saveName} onChange={(e) => setSaveName(e.target.value)} placeholder="Nom du modèle" className={TEXT_INPUT} />
            <button onClick={saveModel} className="shrink-0 inline-flex items-center gap-1.5 text-xs rounded-lg px-3 glass" title="Enregistrer ce réglage">
              <Save size={13} /> Garder
            </button>
          </div>
          {saved.length > 0 && (
            <div className="flex flex-col gap-1 mt-2">
              {saved.map((m) => (
                <div key={m.name} className="flex items-center gap-2 text-sm rounded-lg px-2 py-1.5 hover:bg-white/[0.04]">
                  <button onClick={() => setS({ ...BASE, ...m.s })} className="flex-1 text-left truncate">
                    {m.name}
                  </button>
                  <button
                    onClick={() => setSaved((l) => l.filter((x) => x.name !== m.name))}
                    className="text-[rgb(var(--muted))] hover:text-[rgb(var(--danger))] p-1"
                    aria-label={`Supprimer ${m.name}`}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-[rgb(var(--muted))] mt-1">Tes modèles sont gardés sur cet ordinateur.</p>
        </Panel>
      </div>
    </PageShell>
  );
}
