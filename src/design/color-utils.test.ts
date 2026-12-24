import { describe, expect, it } from 'vitest';
import { alpha, contrastInk, darken, inkOf, lighten } from './color-utils';
import { SW_COLORS } from './tokens';

describe('alpha', () => {
  it('computes literal colours', () => {
    expect(alpha('#0F1419', 0.45)).toBe('rgba(15,20,25,0.45)');
    expect(alpha('#fff', 2)).toBe('rgba(255,255,255,1)');
  });

  it('leaves tokens for the browser to mix', () => {
    expect(alpha(SW_COLORS.brand, 0.125)).toBe('color-mix(in srgb, var(--accent) 12.5%, transparent)');
  });

  it('nests over an already derived colour', () => {
    expect(alpha(darken('var(--x)', 0.2), 0.5)).toBe(
      'color-mix(in srgb, color-mix(in srgb, var(--x) 80%, black) 50%, transparent)',
    );
  });
});

describe('lighten and darken', () => {
  it('mix literals and tokens alike', () => {
    expect(darken('#ffffff', 0.5)).toBe('rgba(128,128,128,1)');
    expect(lighten('#000000', 1)).toBe('rgba(255,255,255,1)');
    expect(lighten('var(--x)', 0.25)).toBe('color-mix(in srgb, var(--x) 75%, white)');
  });
});

describe('inkOf', () => {
  it('gives the text shade of a fill', () => {
    expect(inkOf(SW_COLORS.warn)).toBe(SW_COLORS.warnInk);
    expect(inkOf(SW_COLORS.alarm)).toBe(SW_COLORS.alarmInk);
  });

  it('passes through anything already meant for text', () => {
    expect(inkOf(SW_COLORS.ink)).toBe(SW_COLORS.ink);
  });
});

describe('contrastInk', () => {
  it('picks the readable glyph colour', () => {
    expect(contrastInk('#FFFFFF')).toBe('#1A1A1A');
    expect(contrastInk('#0071E3')).toBe('#FFFFFF');
  });
});
