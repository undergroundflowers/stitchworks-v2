/**
 * Design tokens — the app's names for its colours, fonts, radii and shadows.
 *
 * Colours and shadows are CSS variables whose values live in `theme.css`, one
 * set per theme, so switching theme repaints the app without re-rendering it
 * (a running simulation is not disturbed). Because a colour here is a
 * `var(--…)` string it cannot be parsed or have hex alpha glued on: derive
 * with `alpha()` / `darken()` from `color-utils.ts`.
 *
 * Comments below give each token's ROLE. Pick by role, never by how a value
 * happens to look in one theme.
 */
import type { CSSProperties } from 'react';

export const SW_COLORS = {
  /** Foreground: headings, values, body text. */
  ink: 'var(--sw-ink)',
  /** Cards, fields, bars: the surface work happens on. */
  paper: 'var(--sw-paper)',
  /** The page behind the cards, and wells inside them. */
  paperDeep: 'var(--sw-paper-deep)',
  paperEdge: 'var(--sw-paper-edge)',
  /** Side panels and floating HUD panels. */
  steel: 'var(--sw-steel)',
  steelLite: 'var(--sw-steel-lite)',
  /** Deepest ground: the canvas stage and segmented-control wells. A surface;
   *  for text on a brand fill use `onBrand`. */
  void: 'var(--sw-void)',

  // Brand — the one colour that means "act on this".
  brand: 'var(--sw-brand)',
  brandDeep: 'var(--sw-brand-deep)',
  /** Tinted well behind brand-coloured text. */
  brandLite: 'var(--sw-brand-lite)',
  /** Hairline for brand-tinted chips/wells — brand at 1/3 alpha, so the edge
   *  reads orange without competing with a solid brand fill. */
  brandEdge: 'var(--sw-brand-edge)',
  /** Brand-tinted *text* on `brandLite` and other wells. */
  brandText: 'var(--sw-brand-text)',
  /** Solid brand GROUND: primary buttons, active tabs, the logo. `brand` itself
   *  is for text, lines and marks, which need more contrast on a light page. */
  brandFill: 'var(--sw-brand-fill)',
  brandFillHover: 'var(--sw-brand-fill-hover)',
  /** Text and glyphs on `brandFill`. */
  onBrand: 'var(--sw-on-brand)',
  /** The same, for primary Buttons and the logo, which dark sets in white. */
  onAction: 'var(--sw-on-action)',

  // The navigation rail.
  rail: 'var(--sw-rail)',
  railInk: 'var(--sw-rail-ink)',
  railText: 'var(--sw-rail-text)',
  railHover: 'var(--sw-rail-hover)',
  railActive: 'var(--sw-rail-active)',
  railActiveText: 'var(--sw-rail-active-text)',
  railLine: 'var(--sw-rail-line)',

  // Data palette — named after garment-factory artefacts so they're memorable.
  // Cool hues only, so a department can never be mistaken for a status.
  thread: 'var(--sw-thread)', // QC, inspection
  fabric: 'var(--sw-fabric)', // cutting, spreading
  bobbin: 'var(--sw-bobbin)', // sewing floor, overlock
  press: 'var(--sw-press)', // finishing, pressing
  trim: 'var(--sw-trim)', // storage, materials
  ship: 'var(--sw-ship)', // outbound, dispatch

  // Status — the utilisation ramp. Warm on purpose: the data palette is cool,
  // so status can never be mistaken for a department.
  ok: 'var(--sw-ok)', // util < 60% · flowing
  /** Amber FILL. For amber words use `warnText`, or `textTone()` on a variable. */
  warn: 'var(--sw-warn)', // 60–85% · warming
  warnText: 'var(--sw-warn-text)',
  /** Text on a solid `warn` fill. */
  onWarn: 'var(--sw-on-warn)',
  alarm: 'var(--sw-alarm)', // >= 85% · choked
  // Pressed/hover shades of ok/alarm — mirrors brandDeep.
  okDeep: 'var(--sw-ok-deep)',
  alarmDeep: 'var(--sw-alarm-deep)',
  /** Red-tinted well — the ground for bottleneck callouts, error chips and
   *  "what to fix" advice cards. A surface, never a text colour. */
  alarmWell: 'var(--sw-alarm-well)',

  // UI greys.
  line: 'var(--sw-line)',
  muted: 'var(--sw-muted)',
  faint: 'var(--sw-faint)',
  /** Placeholder and side notes in HUD dropdowns. */
  hudMeta: 'var(--sw-hud-meta)',
  /** Hairline for gridlines and disabled ticks — never text. */
  lineSoft: 'var(--sw-line-soft)',
  /** Canvas grid, cell tier — the dominant ruling on every canvas. Far
   *  fainter than `lineSoft`: a floor grid is a ruler you consult, not a
   *  structure you read, and at 40px pitch it covers the whole viewport. */
  gridLine: 'var(--sw-grid-line)',
  /** Canvas grid, sub-cell tier. Drawn under the cell tier so cell
   *  boundaries stay visually dominant as the grid subdivides on zoom. */
  gridLineSub: 'var(--sw-grid-line-sub)',
  /** Canvas grid, axis tier — the `x = 0` and `y = 0` rules. Several steps
   *  up from `gridLine` because these two lines are the only ones the user
   *  has to be able to pick out of the lattice: they are what the
   *  Inspector's "Position (cells)" numbers are measured from. */
  gridAxis: 'var(--sw-grid-axis)',
  /** Cell-coordinate tick labels along the axes, and the origin marker. */
  gridAxisText: 'var(--sw-grid-axis-text)',
  /** Modal/dialog backdrop. */
  overlay: 'var(--sw-overlay)',

  /** Lit centre and falloff of the Builder's canvas ground. */
  canvasHi: 'var(--sw-canvas-hi)',
  canvasLo: 'var(--sw-canvas-lo)',

  // The Run floor. Its labels float over the stage rather than sit on a card.
  /** Lit centre and falloff of the floor's radial ground. */
  stageHi: 'var(--sw-stage-hi)',
  stageLo: 'var(--sw-stage-lo)',
  /** Station labels and callouts on the floor. */
  stagePanel: 'var(--sw-stage-panel)',
  /** Text, glyphs and hairlines (through `alpha()`) on `stagePanel`. */
  stageInk: 'var(--sw-stage-ink)',
  /** Stat tiles in the Run HUD. */
  stageCard: 'var(--sw-stage-card)',
  /** Secondary text on `stagePanel`. */
  stageText: 'var(--sw-stage-text)',
  /** Outline of people, bundles and carts on the floor. */
  spriteEdge: 'var(--sw-sprite-edge)',
} as const;

const pmlFill = (c: string) => `color-mix(in srgb, var(--sw-pml-${c}) 14%, transparent)`;
/** Glyph on the two categories whose dark-theme solid is itself light. */
const PML_ON_LIGHT = 'var(--sw-pml-on-light)';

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
export const PML_CATEGORY_TINT: Record<string, { fill: string; stroke: string; on: string }> = {
  lifecycle: { fill: pmlFill('lifecycle'), stroke: 'var(--sw-pml-lifecycle)', on: PML_ON_LIGHT },
  buffer:    { fill: pmlFill('buffer'), stroke: 'var(--sw-pml-buffer)', on: '#FFFFFF' },
  service:   { fill: pmlFill('service'), stroke: 'var(--sw-pml-service)', on: '#FFFFFF' },
  routing:   { fill: pmlFill('routing'), stroke: 'var(--sw-pml-routing)', on: '#FFFFFF' },
  batch:     { fill: pmlFill('batch'), stroke: 'var(--sw-pml-batch)', on: '#FFFFFF' },
  movement:  { fill: pmlFill('movement'), stroke: 'var(--sw-pml-movement)', on: PML_ON_LIGHT },
};

/**
 * Saira is a technical grotesk with a real weight axis, so the display slot
 * finally gets a working 700 instead of asking Archivo Black for a 900 it does
 * not ship. Plex Sans and Plex Mono were designed as one system, which is what
 * a load-bearing mono slot needs.
 */
export const SW_FONTS = {
  display: '"Saira", "Inter", system-ui, sans-serif',
  body: '"IBM Plex Sans", "Inter", system-ui, sans-serif',
  mono: '"IBM Plex Mono", "JetBrains Mono", ui-monospace, monospace',
} as const;

/**
 * Corner radii. These are the values the app has actually been rendering:
 * `applyVibe` overwrote SW_RADIUS on every boot with 6/10/14/22, so a later
 * tightening of this object to 4/8/12/18 never took effect. Now that the vibe
 * system is gone the declaration is the truth, so it carries the live numbers
 * — deleting the mutation must not silently restyle every corner in the app.
 */
export const SW_RADIUS = { sm: 6, md: 10, lg: 14, xl: 22 } as const;

/** Elevation, lowest to highest. Values are per theme, in `theme.css`. */
export const SW_SHADOWS = {
  card: 'var(--sw-shadow-card)',
  pop: 'var(--sw-shadow-pop)',
  hi: 'var(--sw-shadow-hi)',
  /** Floating popovers/tooltips anchored to content. */
  float: 'var(--sw-shadow-float)',
  /** Modal/dialog panels above a backdrop. */
  overlay: 'var(--sw-shadow-overlay)',
  /** HUD dropdown panels (select menus, pickers) and canvas panels. */
  hud: 'var(--sw-shadow-hud)',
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
 *
 * Still getters, but now only for laziness, not correctness: SW_FONTS no
 * longer changes at runtime, so hoisting a `SW_TYPE.x` read is no longer a
 * stale-capture hazard.
 */
export const SW_TYPE = {
  /** Hero/stat numerals. */
  get display(): CSSProperties {
    return { fontFamily: SW_FONTS.display, fontSize: 40, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1 };
  },
  /** Page titles, default stat value. */
  get displaySm(): CSSProperties {
    return { fontFamily: SW_FONTS.display, fontSize: 28, fontWeight: 700, letterSpacing: '-0.015em', lineHeight: 1.05 };
  },
  /** Card headings, dialog titles (SectionHeader). */
  get title(): CSSProperties {
    return { fontFamily: SW_FONTS.display, fontSize: 22, fontWeight: 600, letterSpacing: '-0.01em', lineHeight: 1.15 };
  },
  /** Panel headers. Fills the 22 → 15 gap the old scale left open. */
  get subhead(): CSSProperties {
    return { fontFamily: SW_FONTS.display, fontSize: 17, fontWeight: 600, lineHeight: 1.25 };
  },
  /** Group headers inside panels. */
  get heading(): CSSProperties {
    return { fontFamily: SW_FONTS.body, fontSize: 15, fontWeight: 600, lineHeight: 1.3 };
  },
  /** Default prose, table cells. */
  get body(): CSSProperties {
    return { fontFamily: SW_FONTS.body, fontSize: 13, fontWeight: 400, lineHeight: 1.45 };
  },
  /** Buttons, field labels. */
  get label(): CSSProperties {
    return { fontFamily: SW_FONTS.body, fontSize: 12, fontWeight: 500, letterSpacing: '0.005em', lineHeight: 1.35 };
  },
  /** Helper text. Floor raised from 11 to 12 — this is prose, so it must read. */
  get caption(): CSSProperties {
    return { fontFamily: SW_FONTS.body, fontSize: 12, fontWeight: 400, lineHeight: 1.4 };
  },
  /**
   * Every in-table number, so columns align. Tabular figures are the whole
   * point — a right-aligned proportional numeral column still looks ragged.
   */
  get numeric(): CSSProperties {
    return {
      fontFamily: SW_FONTS.mono,
      fontSize: 13,
      fontWeight: 500,
      lineHeight: 1.2,
      fontVariantNumeric: 'tabular-nums',
    };
  },
  /** Op codes, HUD readouts. */
  get micro(): CSSProperties {
    return {
      fontFamily: SW_FONTS.mono,
      fontSize: 11,
      fontWeight: 500,
      letterSpacing: '0.04em',
      textTransform: 'uppercase',
    };
  },
  /** Uppercase mono kicker above titles, column headers (SectionHeader). */
  get kicker(): CSSProperties {
    return { fontFamily: SW_FONTS.mono, fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', lineHeight: 1.1 };
  },
  /** Uppercase mono table/HUD column headers — the only 10px left in the scale. */
  get overline(): CSSProperties {
    return { fontFamily: SW_FONTS.mono, fontSize: 10, fontWeight: 500, letterSpacing: '0.18em', textTransform: 'uppercase', lineHeight: 1.1 };
  },
} as const;
