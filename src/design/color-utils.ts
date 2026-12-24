/**
 * Colour helpers for deriving alpha/shade variants from design tokens.
 *
 * Tokens are CSS variables, whose value only the browser knows, so for those
 * the result is a `color-mix()` it resolves. Literal colours are computed here.
 */

import { SW_COLORS } from './tokens';

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const pct = (n: number) => `${Math.round(clamp01(n) * 1000) / 10}%`;
const isCssColor = (color: string) => /^(var|color-mix)\(/.test(color.trim());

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

/** Greys that are already see-through `ink` in the dark theme. `alpha()` sets an
 *  opacity rather than compounding one, so these are taken back to `ink`. */
const TRANSLUCENT: ReadonlySet<string> = new Set([
  SW_COLORS.muted, SW_COLORS.faint, SW_COLORS.line, SW_COLORS.lineSoft,
]);

/** `alpha('#0F1419', 0.45)` → `'rgba(15,20,25,0.45)'`. Accepts tokens and #RGB/#RRGGBB/#RRGGBBAA/rgb()/rgba(). */
export function alpha(color: string, a: number): string {
  if (isCssColor(color)) return `color-mix(in srgb, ${TRANSLUCENT.has(color) ? SW_COLORS.ink : color} ${pct(a)}, transparent)`;
  const p = parseColor(color);
  if (!p) return color;
  return `rgba(${Math.round(p.r)},${Math.round(p.g)},${Math.round(p.b)},${Math.max(0, Math.min(1, a))})`;
}

/** Darken by factor `f` (0–1), e.g. `darken(c, 0.15)` = 15% darker. Prefer explicit deep tokens where they exist. */
export function darken(color: string, f: number): string {
  if (isCssColor(color)) return `color-mix(in srgb, ${color} ${pct(1 - f)}, black)`;
  const p = parseColor(color);
  if (!p) return color;
  const k = 1 - Math.max(0, Math.min(1, f));
  return `rgba(${Math.round(p.r * k)},${Math.round(p.g * k)},${Math.round(p.b * k)},${p.a})`;
}

/**
 * The readable form of a tone. Components that take one `color` for both a bar
 * and its label run the label through this: solid amber is a fill, and amber
 * words on a light card need the darker `warnText`.
 */
export function textTone(color: string): string {
  return color === SW_COLORS.warn ? SW_COLORS.warnText : color;
}

/**
 * Text in a tone, on a well tinted with that same tone (severity chips). The
 * tint costs contrast on the light theme, so the text is pulled toward `ink`
 * there; on the dark theme it is the tone unchanged.
 */
export function wellText(color: string): string {
  return `color-mix(in srgb, ${textTone(color)} var(--sw-well-text-mix), ${SW_COLORS.ink})`;
}
