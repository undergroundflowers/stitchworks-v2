import { describe, it, expect } from 'vitest';
import { isTypoOf, suggestStationOps, type SuggestStationRef } from './suggest-ob-matches';
import type { GarmentTemplate, MachineCode, Operation } from '../domain';

/**
 * Suggestions are offered to the user, never applied. What has to hold is that
 * the right operation is near the top when the layout words it differently, and
 * that "strong" is kept for matches that can be confirmed in bulk: a tie, a
 * different part of the garment or the wrong kind of machine must not get it.
 *
 * The bulletin and every station name below are made up.
 */

function op(id: string, name: string, machineCode: MachineCode = 'SNL'): Operation {
  return { id, code: id.toUpperCase(), name, smv: 0.5, machineCode };
}

const JACKET: GarmentTemplate = {
  id: 'ob-jacket',
  name: 'Style 5150 rain jacket',
  description: '',
  operations: [
    op('hood-join', 'Hood panel join center *2'),
    op('hood-ol', 'Hood seam overlock', '5OL'),
    op('hood-hem', 'Hood opening hem with cord insert'),
    op('hood-press', 'Hood final press', 'PRESS'),
    op('flap-f', 'Front storm flap attach'),
    op('flap-b', 'Back storm flap attach'),
    op('belt-make', 'Belt loop make and trim'),
    op('belt-pair', 'Belt pair with jacket', 'MNL'),
    op('zip-1', 'Zipper attach with facing'),
    op('welt', 'Welt pocket top stitch'),
    op('tab-b', 'Button placket attach'),
    op('tab-h', 'Button hole placket attach'),
    op('side-ol', 'Side seam overlock * 2', '5OL'),
    op('gusset', 'Gusset set at underarm'),
  ],
  totalSmv: 7,
  hourlyTarget100: 0,
};

const suggest = (name: string, extra: Partial<SuggestStationRef> = {}) =>
  suggestStationOps([{ name, ...extra }], JACKET)[0];

describe('isTypoOf', () => {
  it('accepts one dropped, doubled or swapped letter', () => {
    expect(isTypoOf('gusst', 'gusset')).toBe(true);
    expect(isTypoOf('gussset', 'gusset')).toBe(true);
    expect(isTypoOf('gusste', 'gusset')).toBe(true);
    expect(isTypoOf('eblt', 'belt')).toBe(true);
  });

  it('keeps short words that are different work apart', () => {
    expect(isTypoOf('tack', 'tuck')).toBe(false);
    expect(isTypoOf('back', 'tack')).toBe(false);
    expect(isTypoOf('hem', 'ham')).toBe(false);
  });
});

describe('suggestStationOps', () => {
  it('ignores a piece count and connecting words', () => {
    expect(suggest('HOOD PANEL JOIN AT CENTER')).toMatchObject({ opIds: ['hood-join'], strong: true });
  });

  it('reads shop shorthand', () => {
    expect(suggest('SIDE SEAM O/L')).toMatchObject({ opIds: ['side-ol'], strong: true });
    expect(suggest('SIDE SEAM OL-5')).toMatchObject({ opIds: ['side-ol'], strong: true });
    expect(suggest('ZIP ATTACH')?.opIds).toEqual(['zip-1']);
  });

  it('sees through a misspelling and a joined-up word', () => {
    expect(suggest('WELT POKCET TOPSTITCH')).toMatchObject({ opIds: ['welt'], strong: true });
    expect(suggest('WELT POCKET TOPTSTITCH')).toMatchObject({ opIds: ['welt'], strong: true });
  });

  it('tells opposites apart', () => {
    expect(suggest('BACK STORM FLAP')?.opIds).toEqual(['flap-b']);
    expect(suggest('FRONT STORM FLAP')?.opIds).toEqual(['flap-f']);
  });

  it('tells a button placket from a buttonhole placket', () => {
    expect(suggest('BUTTONHOLE PLACKET ATTACH')).toMatchObject({ opIds: ['tab-h'], strong: true });
    expect(suggest('BTN PLACKET ATTACH')).toMatchObject({ opIds: ['tab-b'], strong: true });
  });

  it('is not strong when two operations fit about as well', () => {
    const s = suggest('STORM FLAP ATTACH');
    expect(s?.strong).toBe(false);
    expect(s?.candidates.slice(0, 2).map((c) => c.opId).sort()).toEqual(['flap-b', 'flap-f']);
  });

  it('is not strong when the machine is a different kind', () => {
    expect(suggest('WELT POCKET TOP STITCH SEAM', { catalogId: 'a_snls' })?.strong).toBe(true);
    expect(suggest('WELT POCKET TOP STITCH SEAM', { catalogId: 'fx_press' })).toMatchObject({ opIds: ['welt'], strong: false });
    expect(suggest('WELT POCKET TOP STITCH SEAM', { catalogId: 'fx_table', rawMachine: 'HD' })?.strong).toBe(false);
  });

  it('does not hold an unrecognised machine against a match', () => {
    // An unknown machine also lands on `fx_table`; that says nothing about it.
    expect(suggest('WELT POCKET TOP STITCH SEAM', { catalogId: 'fx_table', rawMachine: 'SPECIAL' })?.strong).toBe(true);
  });

  it('does not place a helper on another part of the garment', () => {
    expect(suggest('PAIR HOOD WITH JACKET', { rawMachine: 'HD' })?.opIds).not.toEqual(['belt-pair']);
  });

  it('offers both operations when a station joins two', () => {
    expect(suggest('HOOD SEAM O/L & SIDE SEAM O/L')).toMatchObject({ opIds: ['hood-ol', 'side-ol'], strong: true });
  });

  it('keeps "&" inside one operation together', () => {
    expect(suggest('BELT LOOP MAKE & TRIM')).toMatchObject({ opIds: ['belt-make'], strong: true });
  });

  it('suggests nothing for work the bulletin does not have', () => {
    expect(suggest('FINAL CHECK POINT', { catalogId: 'a_inspect_table' })).toBeNull();
    expect(suggest('BARCODE SCAN')).toBeNull();
    expect(suggest('***')).toBeNull();
  });

  it('answers for every station, best candidate first', () => {
    const all = suggestStationOps([{ name: 'HOOD HEM' }, { name: 'BARCODE SCAN' }, { name: 'GUSSET SET' }], JACKET);
    expect(all).toHaveLength(3);
    expect(all[1]).toBeNull();
    for (const s of all) {
      const scores = s?.candidates.map((c) => c.score) ?? [];
      expect([...scores].sort((a, b) => b - a)).toEqual(scores);
    }
  });
});
