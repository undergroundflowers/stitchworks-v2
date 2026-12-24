/**
 * Colour helpers for deriving alpha/shade variants from design tokens.
 *
 * Tokens are CSS variables, whose value is only known to the browser, so for
 * those the result is a `color-mix()` the browser resolves. Literal
 * colours are still computed here.
 */

import { SW_COLORS } from './tokens';

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const pct = (n: number) => `${Math.round(clamp01(n) * 1000) / 10}%`;
const isVar = (color: string) => /^(var|color-mix)\(/.test(color.trim());

function parseColor(color: string): { r: number; g: number; b: number; a: number } | null {
  const c = color.trim();
  if (c.startsWith('#')) {
    const hex = c.slice(1);
    if (hex.length === 3) {
      const [r, g, b] = hex.split('').map((ch) => parseInt(ch + ch, 16));
      return { r, g, b, a: 1 };
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      return { r, g, b, a };
    }
    return null;
  }
  const m = c.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/);
  if (m) {
    return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] !== undefined ? Number(m[4]) : 1 };
  }
  return null;
}

/** `alpha('#0F1419', 0.45)` → `'rgba(15,20,25,0.45)'`. Accepts #RGB/#RRGGBB/#RRGGBBAA/rgb()/rgba(). */
export function alpha(color: string, a: number): string {
  if (isVar(color)) return `color-mix(in srgb, ${color} ${pct(a)}, transparent)`;
  const p = parseColor(color);
  if (!p) return color;
  return `rgba(${Math.round(p.r)},${Math.round(p.g)},${Math.round(p.b)},${Math.max(0, Math.min(1, a))})`;
}

/** Mix `f` (0–1) of white into a colour. */
export function lighten(color: string, f: number): string {
  if (isVar(color)) return `color-mix(in srgb, ${color} ${pct(1 - f)}, white)`;
  const p = parseColor(color);
  if (!p) return color;
  const t = (v: number) => Math.round(v + (255 - v) * clamp01(f));
  return `rgba(${t(p.r)},${t(p.g)},${t(p.b)},${p.a})`;
}

/** Darken by factor `f` (0–1), e.g. `darken(c, 0.15)` = 15% darker. Prefer explicit deep tokens where they exist. */
export function darken(color: string, f: number): string {
  if (isVar(color)) return `color-mix(in srgb, ${color} ${pct(1 - f)}, black)`;
  const p = parseColor(color);
  if (!p) return color;
  const k = 1 - Math.max(0, Math.min(1, f));
  return `rgba(${Math.round(p.r * k)},${Math.round(p.g * k)},${Math.round(p.b * k)},${p.a})`;
}

/**
 * A legible glyph colour — near-black or near-white — for a solid fill.
 *
 * Straight YIQ luma against a 150 threshold. Lives beside `alpha` because both
 * the PROCESS block face and the Inspector's block chip need it, and it is a
 * pure function of a colour with no design opinion beyond "stay readable".
 */
export function contrastInk(hex: string): string {
  const h = hex.replace('#', '');
  if (h.length < 6) return '#FFFFFF';
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 150 ? '#1A1A1A' : '#FFFFFF';
}

const INK_OF: Record<string, string> = {
  [SW_COLORS.brand]: SW_COLORS.brandText,
  [SW_COLORS.ok]: SW_COLORS.okInk,
  [SW_COLORS.warn]: SW_COLORS.warnInk,
  [SW_COLORS.alarm]: SW_COLORS.alarmInk,
  [SW_COLORS.fabric]: darken(SW_COLORS.fabric, 0.3),
  [SW_COLORS.thread]: darken(SW_COLORS.thread, 0.3),
  [SW_COLORS.bobbin]: darken(SW_COLORS.bobbin, 0.15),
};

/**
 * The text shade of a tone. The solid brand, status and series colours are fills: on a
 * light card, amber or green words in them are close to unreadable. Components
 * that take one `color` for both a bar and its label run the label through this.
 */
export function inkOf(color: string): string {
  return INK_OF[color] ?? color;
}
