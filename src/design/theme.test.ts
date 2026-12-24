import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PML_CATEGORY_TINT, SW_COLORS, SW_SHADOWS } from './tokens';
import { alpha, darken, textTone, wellText } from './color-utils';

const css = readFileSync(new URL('./theme.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

function block(selector: string): Map<string, string> {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  return new Map([...body.matchAll(/(--sw-[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

const light = block(':root');
const dark = block(":root[data-theme='dark']");

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(fg: string, bg: string): number {
  const [hi, lo] = [luminance(light.get(fg)!), luminance(light.get(bg)!)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

describe('theme.css', () => {
  it('defines the same variables in both themes', () => {
    expect([...light.keys()].sort()).toEqual([...dark.keys()].sort());
  });

  it('defines every variable the tokens name', () => {
    const used = JSON.stringify([SW_COLORS, SW_SHADOWS, PML_CATEGORY_TINT]).match(/--sw-[\w-]+/g) ?? [];
    expect(used.filter((name) => !light.has(name))).toEqual([]);
  });
});

describe('light theme contrast (WCAG AA)', () => {
  const surfaces = ['--sw-paper', '--sw-steel', '--sw-paper-deep'];
  const text = [
    'ink', 'muted', 'faint', 'brand', 'brand-text', 'ok', 'warn-text', 'alarm',
    'thread', 'fabric', 'bobbin', 'press', 'trim', 'ship',
  ];

  it.each(text)('%s reads as text on cards, panels and the page', (name) => {
    for (const surface of surfaces) expect(contrast(`--sw-${name}`, surface)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([
    ['on-brand', 'brand-fill'],
    ['on-action', 'brand-fill'],
    ['on-brand', 'brand-fill-hover'],
    ['on-warn', 'warn'],
    ['brand-text', 'brand-lite'],
    ['ink', 'alarm-well'],
    ['rail-text', 'rail'],
    ['rail-text', 'rail-hover'],
    ['rail-active-text', 'rail-active'],
    ['stage-text', 'stage-lo'],
  ])('%s reads on %s', (fg, bg) => {
    expect(contrast(`--sw-${fg}`, `--sw-${bg}`)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('colour helpers on tokens', () => {
  it('derives with color-mix, because only the browser knows the value', () => {
    expect(alpha(SW_COLORS.brand, 0.14)).toBe('color-mix(in srgb, var(--sw-brand) 14%, transparent)');
    expect(darken(SW_COLORS.brand, 0.25)).toBe('color-mix(in srgb, var(--sw-brand) 75%, black)');
  });

  it('sets rather than compounds the opacity of a translucent grey', () => {
    expect(alpha(SW_COLORS.line, 0.5)).toBe(alpha(SW_COLORS.ink, 0.5));
  });

  it('still computes literals', () => {
    expect(alpha('#0F1419', 0.45)).toBe('rgba(15,20,25,0.45)');
  });

  it('swaps the amber fill for its text shade and leaves other tones alone', () => {
    expect(textTone(SW_COLORS.warn)).toBe(SW_COLORS.warnText);
    expect(textTone(SW_COLORS.ok)).toBe(SW_COLORS.ok);
    expect(wellText(SW_COLORS.warn)).toContain(SW_COLORS.warnText);
  });
});
