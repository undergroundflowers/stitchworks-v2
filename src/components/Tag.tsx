import type { ReactNode } from 'react';
import { SW_COLORS, SW_FONTS, SW_RADIUS } from '../design/tokens';
import { alpha, inkOf } from '../design/color-utils';

interface TagProps {
  children: ReactNode;
  color?: string;
  bg?: string;
  /** Leave off the edge, for a tag sitting inside a tinted row. */
  soft?: boolean;
  dot?: boolean;
}

/** A tinted status pill: the tone's text on a wash of the same tone. */
export function Tag({ children, color = SW_COLORS.muted, bg, soft, dot }: TagProps) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        background: bg ?? alpha(color, 0.12),
        color: inkOf(color),
        border: `1px solid ${soft ? 'transparent' : alpha(color, 0.3)}`,
        borderRadius: SW_RADIUS.pill,
        padding: '2px 8px',
        fontFamily: SW_FONTS.body,
        fontSize: 11,
        fontWeight: 650,
        lineHeight: 1.4,
        whiteSpace: 'nowrap',
      }}
    >
      {dot && <span style={{ width: 6, height: 6, borderRadius: '50%', background: color }} />}
      {children}
    </span>
  );
}
