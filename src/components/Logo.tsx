import { SW_COLORS, SW_FONTS } from '../design/tokens';

/** The stitched-square mark on its own. */
export function LogoMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" style={{ display: 'block', flex: 'none' }}>
      <rect x="2" y="2" width="28" height="28" rx="7" fill={SW_COLORS.brand} />
      <g fill="none" stroke={SW_COLORS.onAccent} strokeWidth="2.4">
        <path d="M9 9 L23 9 M9 16 L23 16 M9 23 L23 23" strokeDasharray="2 2" />
        <path d="M9 9 Q9 16 23 16 Q23 23 9 23" />
      </g>
    </svg>
  );
}

/** Mark and name together. */
export function Logo({ size = 24 }: { size?: number }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <LogoMark size={size} />
      <span
        style={{
          fontFamily: SW_FONTS.display,
          fontSize: size * 0.66,
          fontWeight: 700,
          letterSpacing: '-0.01em',
          color: SW_COLORS.ink,
        }}
      >
        StitchWorks
      </span>
    </span>
  );
}
