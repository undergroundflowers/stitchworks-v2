/**
 * Suggest which bulletin operation a layout station is probably doing.
 *
 * `bind-ob-to-layout` only binds a station whose text IS a bulletin operation.
 * On a real pair of sheets that can be a handful: the bulletin comes out of an
 * ERP library, the layout is typed by hand on the floor, and the same work is
 * worded, abbreviated and misspelt differently on each. This module ranks the
 * likely operations for the stations left over.
 *
 * Nothing here is ever applied by itself. A suggestion is a prompt for the
 * user to confirm, and only a confirmed one reaches the station's cycle time.
 *
 * How a pair of names is scored:
 *
 *   • words are normalised first — shop abbreviations expanded, plurals
 *     dropped, spelling corrected against the bulletin's own words;
 *   • each word counts by how rare it is in the bulletin, so "zipper" says a
 *     great deal and "attach" very little;
 *   • opposites ("front" against "back"), a different part of the garment and
 *     a different kind of machine pull the score down, because they usually
 *     mean a neighbouring operation.
 */

import type { GarmentTemplate, MachineCode, Operation } from '../domain';

export interface SuggestStationRef {
  /** Operation text as written on the layout. */
  name: string;
  /** Fixture the layout's machine was mapped to, when known. */
  catalogId?: string;
  /** Machine as written on the layout ("SN", "HD", "IRON"). */
  rawMachine?: string;
}

export interface OpCandidate {
  opId: string;
  /** 0…1. Comparable within one bulletin, not a probability. */
  score: number;
}

export interface StationSuggestion {
  /** The operations to offer first. More than one only when the station's
   *  text joins several ("hood hem & hood press"). */
  opIds: string[];
  /** Close wording, the right kind of machine, and clearly ahead of the
   *  runner-up. Weaker suggestions are worth showing, but should be looked at
   *  one by one. */
  strong: boolean;
  /** Best single operations, highest score first. */
  candidates: OpCandidate[];
}

/** Below this a candidate shares too little with the station to be shown. */
const MIN_SCORE = 0.42;
/** At or above this, and `STRONG_LEAD` ahead of the next, it is strong. */
const STRONG_SCORE = 0.68;
const STRONG_LEAD = 0.08;
/** Share of the station's own words a strong match has to account for. Less
 *  means the station does something more that the operation does not cover. */
const STRONG_COVER = 0.7;
/** Each half of "A & B" has to score this to be offered as two operations. */
const PART_SCORE = 0.6;
const MAX_CANDIDATES = 5;

// ── Words ─────────────────────────────────────────────────────────────────

/** Shorthand written with a slash, expanded before the text is split. */
const SLASH_FORMS: [RegExp, string][] = [
  [/\bo\s*\/\s*l\s*-?\s*\d?\b/g, ' overlock '],
  [/\be\s*\/\s*(?=stitch|s\b)/g, ' edge '],
  [/\bt\s*\/\s*(?=stitch|s\b)/g, ' top '],
  [/\ba\s*\/\s*h\b/g, ' armhole '],
  [/\bw\s*\/\s*b(and)?\b/g, ' waist band '],
  [/\bs\s*\/\s*(?=seam)/g, ' side '],
  [/\bc\s*\/\s*(?=seam)/g, ' center '],
  [/\bb\s*\/\s*hole\b/g, ' button hole '],
];

const SHORTHAND: Record<string, string> = {
  ol: 'overlock', serge: 'overlock', serging: 'overlock', overlocking: 'overlock',
  btn: 'button', pnl: 'panel', lng: 'lining', lg: 'lining', shld: 'shoulder',
  slv: 'sleeve', frt: 'front', bk: 'back', pkt: 'pocket', plkt: 'placket',
  lbl: 'label', zip: 'zipper', zipp: 'zipper', centre: 'center', shirring: 'shirr',
  stich: 'stitch', stch: 'stitch',
};

/** One written word, two actual ones. The bulletins use both spellings. */
const COMPOUNDS: Record<string, string[]> = {
  waistband: ['waist', 'band'], neckband: ['neck', 'band'], neckline: ['neck', 'line'],
  buttonhole: ['button', 'hole'], topstitch: ['top', 'stitch'], runstitch: ['run', 'stitch'],
  pinstitch: ['pin', 'stitch'], staystitch: ['stay', 'stitch'], edgestitch: ['edge', 'stitch'],
};

const STOP_WORDS = new Set(['and', 'the', 'a', 'at', 'of', 'to', 'by', 'in', 'on', 'for', 'with', 'from', 'all']);

/** Words that go with almost any operation. They still count, but a station
 *  should not be placed on the strength of "mark" or "make". */
const FILLER = new Set(['mark', 'make', 'ready', 'extra', 'time', 'around', 'round', 'regular', 'continue', 'body', 'both']);

/** Naming one side of a pair and not the other means a different operation. */
const OPPOSITES: [string, string][] = [
  ['front', 'back'], ['inner', 'outer'], ['upper', 'lower'], ['shell', 'lining'], ['left', 'right'],
];

/** What is being worked on. Two names that share none of these are different
 *  jobs even when the verbs agree ("pair hood with body", "pair belt with
 *  body"). */
const GARMENT_PARTS = new Set([
  'collar', 'cuff', 'sleeve', 'pocket', 'placket', 'yoke', 'waist', 'fly', 'zipper', 'label', 'tab',
  'neck', 'shoulder', 'armhole', 'armpit', 'hood', 'belt', 'loop', 'dart', 'pleat', 'rise', 'inseam',
  'bottom', 'strap', 'bow', 'ruffle', 'elastic', 'button', 'hook', 'side',
]);

const singular = (w: string) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);

function rawWords(name: string): string[] {
  let s = name.toLowerCase();
  for (const [re, to] of SLASH_FORMS) s = s.replace(re, to);
  // "*2" and "(2 layer)" count pieces; they do not name the work.
  return s
    .replace(/\*\s*\d+/g, ' ')
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !/^\d+$/.test(w))
    .map((w) => SHORTHAND[w] ?? SHORTHAND[singular(w)] ?? singular(w))
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

/**
 * True when `a` is `b` with one slip of the keyboard: a letter dropped, doubled
 * or swapped with its neighbour, or — in longer words only — a wrong one. Short
 * words are held tighter because "tack", "tuck" and "back" are different work.
 */
export function isTypoOf(a: string, b: string): boolean {
  if (a === b) return true;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (short.length < 4 || long.length - short.length > 1) return false;
  let i = 0;
  while (i < short.length && short[i] === long[i]) i++;
  if (long.length > short.length) return i > 0 && short.slice(i) === long.slice(i + 1);
  const swapped = short[i] === long[i + 1] && short[i + 1] === long[i];
  if (swapped && short.slice(i + 2) === long.slice(i + 2)) return true;
  return i > 0 && short.length >= 6 && short.slice(i + 1) === long.slice(i + 1);
}

/** Split a name into comparable words, correcting spelling against `known`. */
function words(name: string, known: ReadonlySet<string>): Set<string> {
  const out = new Set<string>();
  for (const w of rawWords(name)) {
    const compound = COMPOUNDS[w];
    if (compound) { compound.forEach((p) => out.add(p)); continue; }
    if (known.has(w)) { out.add(w); continue; }
    const bent = Object.keys(COMPOUNDS).find((c) => isTypoOf(w, c));
    if (bent) { COMPOUNDS[bent].forEach((p) => out.add(p)); continue; }
    let fixed = w;
    for (const k of known) if (isTypoOf(w, k)) { fixed = k; break; }
    out.add(fixed);
  }
  return out;
}

// ── Machines ──────────────────────────────────────────────────────────────

type Family = 'needle' | 'overlock' | 'cover' | 'press' | 'hand' | 'bartack' | 'buttonhole' | 'buttonsew';

const OP_FAMILY: Partial<Record<MachineCode, Family>> = {
  SNL: 'needle', DNL: 'needle', '4OL': 'overlock', '5OL': 'overlock',
  FL: 'cover', FB: 'cover', KS: 'cover', BT: 'bartack', BH: 'buttonhole', BS: 'buttonsew',
  PRESS: 'press', STEAM: 'press', FUSE: 'press', MNL: 'hand', INSP: 'hand',
};

const FIXTURE_FAMILY: Record<string, Family> = {
  a_snls: 'needle', a_dnls: 'needle', a_3ol: 'overlock', a_4ol: 'overlock', a_5ol: 'overlock',
  a_flatlock: 'cover', a_foa: 'cover', a_kansai: 'cover', a_bartack: 'bartack',
  a_buttonhole: 'buttonhole', a_buttonsew: 'buttonsew', fx_press: 'press', a_inspect_table: 'hand',
  // `fx_table` is left out: it is also where unrecognised machines land.
};

const MACHINE_MISMATCH = 0.85;
const NAME_CONFLICT = 0.5;

/** False only when both machines are known and are different kinds. */
function machineFits(station: SuggestStationRef, op: Operation): boolean {
  const byHand = /\b(hd|hand|helper|manual|mnl)\b/i.test(station.rawMachine ?? '');
  const s = byHand ? 'hand' : FIXTURE_FAMILY[station.catalogId ?? ''];
  const o = OP_FAMILY[op.machineCode];
  return !s || !o || s === o;
}

// ── Scoring ───────────────────────────────────────────────────────────────

/** Do the two names point at different work, whatever words they share? */
function namesConflict(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  for (const [x, y] of OPPOSITES) {
    const ax = a.has(x) && !a.has(y);
    const ay = a.has(y) && !a.has(x);
    const bx = b.has(x) && !b.has(y);
    const by = b.has(y) && !b.has(x);
    if ((ax && by) || (ay && bx)) return true;
  }
  // "Button placket" and "button hole placket" are the two different fronts.
  if (a.has('button') && b.has('button') && a.has('hole') !== b.has('hole')) return true;
  const aParts = Array.from(a).filter((w) => GARMENT_PARTS.has(w));
  const bParts = Array.from(b).filter((w) => GARMENT_PARTS.has(w));
  return aParts.length > 0 && bParts.length > 0 && !aParts.some((w) => b.has(w));
}

/** Suggest operations for every station; null where nothing is close. */
export function suggestStationOps(
  stations: SuggestStationRef[],
  ob: GarmentTemplate,
): (StationSuggestion | null)[] {
  const none = new Set<string>();
  const opWords = ob.operations.map((op) => words(op.name, none));
  const seenIn = new Map<string, number>();
  for (const ws of opWords) for (const w of ws) seenIn.set(w, (seenIn.get(w) ?? 0) + 1);
  const known = new Set(seenIn.keys());

  const weight = (w: string) =>
    Math.log(1 + ob.operations.length / (seenIn.get(w) ?? 0.5)) * (FILLER.has(w) ? 0.4 : 1);
  const total = (ws: ReadonlySet<string>) => {
    let sum = 0;
    for (const w of ws) sum += weight(w);
    return sum;
  };
  const opTotals = opWords.map(total);

  const opIndex = new Map(ob.operations.map((op, i) => [op.id, i]));

  const sharedWeight = (ws: ReadonlySet<string>, i: number) => {
    let sum = 0;
    for (const w of ws) if (opWords[i].has(w)) sum += weight(w);
    return sum;
  };

  /** Every operation close to `text`, best first, and whether the best one is
   *  close enough to be taken without a second look. */
  const rank = (text: string, station: SuggestStationRef): { list: OpCandidate[]; strong: boolean } => {
    const ws = words(text, known);
    const stationTotal = total(ws);
    if (stationTotal === 0) return { list: [], strong: false };
    const list = ob.operations
      .map((op, i) => {
        const shared = sharedWeight(ws, i);
        if (shared === 0) return { opId: op.id, score: 0 };
        // The layout's text is the shorter of the two, so how much of IT is
        // explained matters more than how much of the bulletin's is.
        const wording = 0.65 * (shared / stationTotal) + 0.35 * (shared / opTotals[i]);
        return {
          opId: op.id,
          score: wording
            * (namesConflict(ws, opWords[i]) ? NAME_CONFLICT : 1)
            * (machineFits(station, op) ? 1 : MACHINE_MISMATCH),
        };
      })
      .filter((c) => c.score >= MIN_SCORE)
      .sort((a, b) => b.score - a.score);
    if (list.length === 0) return { list, strong: false };
    const best = opIndex.get(list[0].opId)!;
    const strong = list[0].score >= STRONG_SCORE
      && list[0].score - (list[1]?.score ?? 0) >= STRONG_LEAD
      && sharedWeight(ws, best) / stationTotal >= STRONG_COVER
      && machineFits(station, ob.operations[best]);
    return { list, strong };
  };

  return stations.map((station) => {
    const whole = rank(station.name, station);

    // "A & B" is offered as both operations when the halves fit the bulletin
    // better apart than together. Together comes first because "&" is also
    // used inside a single operation ("mark & attach").
    const parts = station.name.split(/\s*[&+]\s*/).filter((p) => p.trim());
    if (parts.length > 1) {
      const ranked = parts.map((p) => rank(p, station));
      const tops = ranked.map((p) => p.list[0]);
      if (tops.every((c) => c && c.score >= PART_SCORE)) {
        const opIds = Array.from(new Set(tops.map((c) => c.opId)));
        const mean = tops.reduce((sum, c) => sum + c.score, 0) / tops.length;
        if (opIds.length === parts.length && mean > (whole.list[0]?.score ?? 0)) {
          const rest = whole.list.filter((c) => !opIds.includes(c.opId));
          return {
            opIds,
            strong: ranked.every((p) => p.strong),
            candidates: [...tops, ...rest].slice(0, Math.max(MAX_CANDIDATES, opIds.length)),
          };
        }
      }
    }
    if (whole.list.length === 0) return null;
    return {
      opIds: [whole.list[0].opId],
      strong: whole.strong,
      candidates: whole.list.slice(0, MAX_CANDIDATES),
    };
  });
}
