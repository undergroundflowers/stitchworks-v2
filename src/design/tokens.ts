/**
 * Design tokens — the app's semantic names for the OnTrack design language.
 *
 * The values live in `theme.css` as CSS variables and the objects here only
 * name them, so there is one place to compare with OnTrack.
 *
 * Because the colours are `var(--…)` strings, they cannot be parsed or have
 * hex alpha glued on: use `alpha()` / `darken()` from `color-utils.ts`.
 */
import type { CSSProperties } from 'react';

export const SW_COLORS = {
  // Surfaces. A page is `paperDeep`; the cards, bars and controls on it are
  // `paper`; insets and hovers inside a card step to `well` / `steelLite`.
  ink: 'var(--ink)',
  inkSoft: 'var(--ink2)',
  paper: 'var(--panel)',
  paperDeep: 'var(--bg)',
  well: 'var(--panel2)',
  paperEdge: 'var(--fill)',
  steel: 'var(--panel)',
  steelLite: 'var(--panel-hov)',
  /** Ground of the factory floor and every other canvas. */
  stage: 'var(--stage)',

  // Brand — the one colour that means "act on this".
  brand: 'var(--accent)',
  brandDeep: 'var(--accent-hov)',
  brandLite: 'var(--accent-tint)',
  brandEdge: 'var(--accent-ghost)',
  /** Accent-coloured text. Solid `brand` is a fill, not a text colour. */
  brandText: 'var(--accent-ink)',
  /** Text and icons sitting on a solid brand, ok, warn or alarm fill. */
  onAccent: 'var(--on-accent)',

  /** The bar across the top of the app, over a blur. */
  topBar: 'var(--topbar)',

  // Segmented controls — the track and the one active segment.
  segTrack: 'var(--topbar-track)',
  segOn: 'var(--seg-on-bg)',
  segOnInk: 'var(--seg-on-ink)',

  // Data palette — named after garment-factory artefacts so they're memorable.
  // Cool hues only, so a department can never be mistaken for a status.
  thread: 'var(--d-thread)', // QC, inspection
  fabric: 'var(--d-fabric)', // cutting, spreading
  bobbin: 'var(--d-bobbin)', // sewing floor, overlock
  press: 'var(--d-press)', // finishing, pressing
  trim: 'var(--d-trim)', // storage, materials
  ship: 'var(--d-ship)', // outbound, dispatch

  // Status — the utilisation ramp. Each comes as a solid (dots, bars, fills),
  // an ink (text), a well (tinted ground) and an edge (that ground's border).
  ok: 'var(--g)', // util < 60% · flowing
  okInk: 'var(--g-ink)',
  okWell: 'var(--g-tint)',
  okEdge: 'var(--g-bd)',
  warn: 'var(--a)', // 60–85% · warming
  warnInk: 'var(--a-ink)',
  warnWell: 'var(--a-tint)',
  warnEdge: 'var(--a-bd)',
  alarm: 'var(--r)', // >= 85% · choked
  alarmInk: 'var(--r-ink)',
  alarmWell: 'var(--r-tint)',
  alarmEdge: 'var(--r-bd)',

  // Lines and greys.
  /** Card and panel edges. */
  line: 'var(--line)',
  /** Row dividers inside a card. */
  lineSoft: 'var(--line2)',
  /** Edges of things you can press or type in. */
  lineStrong: 'var(--line3)',
  muted: 'var(--muted)',
  faint: 'var(--faint)',
  /** Canvas grid: cell tier, sub-cell tier, and the x = 0 / y = 0 rules that
   *  the Inspector's "Position (cells)" numbers are measured from. */
  gridLine: 'var(--stage-line)',
  gridLineSub: 'var(--stage-line-sub)',
  gridAxis: 'var(--grid-month)',
  gridAxisText: 'var(--faint)',
  /** Lines between stations. */
  flow: 'var(--sum-bar)',
  /** Modal backdrop. */
  overlay: 'var(--overlay)',
} as const;

/**
 * Accent + well per PML block category — the colour vocabulary of the PROCESS
 * canvas, the BLOCKS palette and the Inspector's block chip.
 *
 * Lives here rather than in `pages/Builder.tsx` because three surfaces render
 * it and a fourth (`domain/iso.ts`, the ISO floor's `pml_*` fixtures) used to
 * carry a hand-copied duplicate that had silently drifted on five of six
 * categories while its comment still claimed parity. One table, no drift.
 *
 * Typed `Record<string, …>` rather than `Record<PmlCategory, …>` on purpose:
 * `domain` imports from `design`, not the reverse, and a type import back the
 * other way would invert that. Callers coalesce a miss to a neutral surface.
 */
export const PML_CATEGORY_TINT: Record<string, { fill: string; stroke: string }> = {
  lifecycle: { fill: 'rgba(217,138,0,0.14)', stroke: '#D98A00' },
  buffer:    { fill: 'rgba(63,118,214,0.14)', stroke: '#3F76D6' },
  service:   { fill: 'rgba(229,52,43,0.14)',  stroke: '#E5342B' },
  routing:   { fill: 'rgba(31,158,142,0.14)', stroke: '#1F9E8E' },
  batch:     { fill: 'rgba(122,91,214,0.14)', stroke: '#7A5BD6' },
  movement:  { fill: 'rgba(154,107,63,0.14)', stroke: '#9A6B3F' },
};

/**
 * One hue per sewing line, keyed by the colour name stored on the line. The
 * keys are saved in project files, so they stay; the hues are the bar colours
 * of OnTrack's plan.
 */
export const LINE_COLORS: Record<string, string> = {
  fabric: '#d9822b',
  thread: '#1f9e8e',
  brand: '#3f76d6',
  red: '#c94f8c',
  blue: '#1d8fb8',
  yellow: '#b8860b',
  green: '#4f9d43',
  cream: '#7a5bd6',
};

export const SW_FONTS = {
  /** Headings and headline numerals. */
  display: 'var(--font-display)',
  body: 'var(--font-ui)',
  /** Numbers and ids — the interface face; pair with tabular figures. */
  mono: 'var(--font-num)',
  /** Source code and formulas — monospaced. */
  code: 'var(--mono)',
} as const;

/** Corner radii, by what they go on. */
export const SW_RADIUS = {
  /** Segments, chips and small icon buttons nested inside a control. */
  xs: 'var(--r-sm)',
  /** Buttons, fields, menus. */
  sm: 'var(--r-md)',
  /** Tiles and floating panels. */
  tile: 'var(--r-lg)',
  /** Cards. */
  md: 'var(--r-xl)',
  /** Dialogs. */
  lg: 'var(--r-xl)',
  pill: 'var(--r-pill)',
} as const;

export const SW_SHADOWS = {
  card: 'var(--sh1)',
  pop: 'var(--sh2)',
  hi: 'var(--sh-hi)',
  /** Floating popovers/tooltips anchored to content. */
  float: 'var(--sh-float)',
  /** Modal/dialog panels above a backdrop. */
  overlay: 'var(--sh-win)',
  /** HUD dropdown panels (select menus, pickers) and canvas panels. */
  hud: 'var(--sh-hud)',
} as const;

/**
 * Spacing — base 4, with one sub-base step at 2 for hairline insets. Everything
 * else is a multiple of 4. Before this the app had no scale at all: 2/4/6/8/10/
 * 12/14/16/18/24/32 all appeared, chosen per call site by habit.
 */
export const SW_SPACE = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  huge: 48,
} as const;

/**
 * Control sizes — the metrics every small chrome control shares so a panel
 * header row reads as one system instead of three sizes stacked side by side.
 *
 * `height` is the row unit: a header chip (STN/BLK), a square icon button and
 * a segmented pill all measure this tall, so they sit level with each other.
 * `chevron` is the disclosure box — one size for every triangle in the app,
 * whether it opens a palette section, an inspector group or a legend.
 */
export const SW_CONTROL = {
  /** Header chip / pill / icon-button height. */
  height: 28,
  /** Square side of an icon-only button (« », +, −). Same as `height`. */
  icon: 28,
  /** Disclosure / caret glyph box — square, so rotation never nudges layout.
   *  Sized so the triangle is a comfortable click target and reads as a
   *  control rather than a punctuation mark next to its label. */
  chevron: 20,
} as const;

/**
 * Border widths. `accent` is the 3px left bar, and is reserved for status cards
 * and toasts — never a general-purpose edge.
 */
export const SW_BORDER = { hairline: 1, base: 1, thick: 2, accent: 3 } as const;

/**
 * Stacking order. Replaces an ad-hoc range that ran from 1 to 2147483646 —
 * anything floating must pick a layer from here so two overlays can never be
 * ambiguous about which wins.
 */
export const SW_Z = {
  base: 0,
  raised: 1,
  sticky: 10,
  canvasPanel: 20,
  dropdown: 100,
  drawer: 200,
  modal: 300,
  toast: 400,
  tooltip: 500,
  /**
   * Anything anchored to a control but rendered at the document root: the
   * HudSelect panel, first and so far only.
   *
   * Off the scale above on purpose. A portalled popover has to clear whatever
   * it was opened from, and `Dialog` paints its overlay at a legacy 10040 —
   * so a dropdown inside the station-type dialog would open behind the dialog
   * at any value the rest of this scale offers.
   */
  popover: 10050,
} as const;

/**
 * Motion — four durations, three curves. `standard` for state changes, `enter`
 * for things arriving, `exit` for things leaving (faster, so dismissal feels
 * immediate). Respect `prefers-reduced-motion` at the call site.
 */
export const SW_MOTION = {
  instant: 80, // hover, press, tooltip
  fast: 140, // view switch, modal exit
  base: 220, // panel, modal, toast enter
  slow: 360, // drawer, canvas fly-to
  standard: 'cubic-bezier(.2, 0, 0, 1)',
  enter: 'cubic-bezier(.05, .7, .1, 1)',
  exit: 'cubic-bezier(.3, 0, .8, .15)',
} as const;

export type SwColor = (typeof SW_COLORS)[keyof typeof SW_COLORS];

/**
 * Type scale — the app's system text styles. Spread into inline styles
 * (`{...SW_TYPE.caption, color: …}`) and override per-site where needed.
 */
export const SW_TYPE = {
  /** Hero/stat numerals. */
  display: { fontFamily: SW_FONTS.display, fontSize: 34, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1, fontVariantNumeric: 'tabular-nums' },
  /** Page titles, default stat value. */
  displaySm: { fontFamily: SW_FONTS.display, fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.05, fontVariantNumeric: 'tabular-nums' },
  /** Titles of full-height work screens, dialog titles. */
  title: { fontFamily: SW_FONTS.display, fontSize: 19, fontWeight: 700, letterSpacing: '-0.01em', lineHeight: 1.2 },
  /** Panel headers. */
  subhead: { fontFamily: SW_FONTS.display, fontSize: 16, fontWeight: 700, letterSpacing: '-0.01em', lineHeight: 1.25 },
  /** Card and section headers. */
  heading: { fontFamily: SW_FONTS.body, fontSize: 14, fontWeight: 650, lineHeight: 1.3 },
  /** Default prose, table cells. */
  body: { fontFamily: SW_FONTS.body, fontSize: 13, fontWeight: 400, lineHeight: 1.5 },
  /** Buttons, field labels. */
  label: { fontFamily: SW_FONTS.body, fontSize: 12.5, fontWeight: 600, lineHeight: 1.35 },
  /** Helper text. */
  caption: { fontFamily: SW_FONTS.body, fontSize: 11.5, fontWeight: 400, lineHeight: 1.45 },
  /**
   * Every in-table number, so columns align. Tabular figures are the whole
   * point — a right-aligned proportional numeral column still looks ragged.
   */
  numeric: { fontFamily: SW_FONTS.mono, fontSize: 12.5, fontWeight: 500, lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' },
  /** Op codes, HUD readouts. */
  micro: { fontFamily: SW_FONTS.mono, fontSize: 11, fontWeight: 600, fontVariantNumeric: 'tabular-nums' },
  /** The small capitals above a figure or a group of fields. */
  kicker: { fontFamily: SW_FONTS.body, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', lineHeight: 1.2 },
  /** Table column headers. */
  overline: { fontFamily: SW_FONTS.body, fontSize: 10, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', lineHeight: 1.2 },
} as const satisfies Record<string, CSSProperties>;
