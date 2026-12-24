import type { ReactNode } from 'react';
import { SW_COLORS, SW_FONTS, SW_MOTION, SW_RADIUS, SW_SHADOWS } from '../design/tokens';

/**
 * The canvas view switcher, in one place.
 *
 * Build's 2D · ISO · PROCESS pill and Run's ISO · TOP · HEAT · LOGIC · PML
 * pill were the same control drawn twice — different padding, radius,
 * typography and backdrop, one of them in raw hex, and only one of them a
 * real tablist or reacting to hover. They sit in the same spot on screen and
 * do the same job, so they should be the same component.
 *
 * By default it floats over the top-centre of a canvas. `inline` drops the
 * floating so the same pill can sit in a toolbar (STATISTICS puts it at the
 * right end of its title bar). A label may be an icon; give such an option a
 * `title`, which then doubles as its accessible name.
 */
export function ViewSwitch<T extends string>({
  value,
  options,
  onChange,
  title,
  inline = false,
}: {
  value: T;
  options: { value: T; label: ReactNode; title?: string }[];
  onChange: (v: T) => void;
  /** Tooltip for the group as a whole. */
  title?: string;
  /** Lay out in the normal flow instead of floating over a canvas. */
  inline?: boolean;
}) {
  return (
    <div
      role="tablist"
      title={title}
      style={{
        ...(inline
          ? { flex: 'none' }
          : {
              position: 'absolute' as const,
              top: 12,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 6,
            }),
        display: 'flex',
        gap: 1,
        background: inline ? SW_COLORS.segTrack : SW_COLORS.paper,
        padding: 3,
        borderRadius: SW_RADIUS.sm,
        border: inline ? 'none' : `1px solid ${SW_COLORS.line}`,
        boxShadow: inline ? 'none' : SW_SHADOWS.float,
      }}
    >
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          title={o.title}
          aria-label={typeof o.label === 'string' ? undefined : o.title}
          onClick={() => onChange(o.value)}
          onMouseEnter={(e) => {
            if (value !== o.value) e.currentTarget.style.color = SW_COLORS.ink;
          }}
          onMouseLeave={(e) => {
            if (value !== o.value) e.currentTarget.style.color = SW_COLORS.muted;
          }}
          style={{
            fontFamily: SW_FONTS.body,
            fontSize: 12.5,
            fontWeight: value === o.value ? 600 : 500,
            lineHeight: 1.4,
            background: value === o.value ? SW_COLORS.segOn : 'transparent',
            color: value === o.value ? SW_COLORS.segOnInk : SW_COLORS.muted,
            border: 'none',
            padding: '5px 13px',
            display: 'inline-flex',
            alignItems: 'center',
            cursor: 'pointer',
            borderRadius: SW_RADIUS.xs,
            boxShadow: value === o.value ? SW_SHADOWS.card : 'none',
            transition: `background ${SW_MOTION.instant}ms ${SW_MOTION.standard}, color ${SW_MOTION.instant}ms ${SW_MOTION.standard}`,
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
