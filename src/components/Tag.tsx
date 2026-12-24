import type { ReactNode } from 'react';
import { SW_COLORS, SW_TYPE } from '../design/tokens';
import { alpha, textTone } from '../design/color-utils';

interface TagProps {
  children: ReactNode;
  color?: string;
  bg?: string;
  soft?: boolean;
  dot?: boolean;
}

export function Tag({ children, color = SW_COLORS.ink, bg, soft, dot }: TagProps) {
  const _bg = bg || (soft ? alpha(color, 0.09) : color);
  const _fg = soft ? textTone(color) : color === SW_COLORS.warn ? SW_COLORS.onWarn : '#fff';
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        background: _bg,
        color: _fg,
        borderRadius: 999,
        padding: '3px 9px',
        ...SW_TYPE.caption,
        fontWeight: 700,
        letterSpacing: '0.2px',
        whiteSpace: 'nowrap',
      }}
    >
      {dot && (
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: _fg,
          }}
        />
      )}
      {children}
    </span>
  );
}
