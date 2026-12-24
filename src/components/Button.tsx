import { useState, type CSSProperties, type ReactNode } from 'react';
import { SW_COLORS, SW_RADIUS, SW_TYPE } from '../design/tokens';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'success'
  | 'danger'
  | 'dangerSolid';

export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  full?: boolean;
  disabled?: boolean;
  style?: CSSProperties;
  /** Hover text — the full name when the label is a short form. */
  title?: string;
}

const VARIANTS: Record<ButtonVariant, { bg: string; fg: string; bgHov: string; border: string }> = {
  primary: { bg: SW_COLORS.brand, fg: SW_COLORS.onAccent, bgHov: SW_COLORS.brandDeep, border: SW_COLORS.brand },
  secondary: { bg: SW_COLORS.paper, fg: SW_COLORS.ink, bgHov: SW_COLORS.steelLite, border: SW_COLORS.lineStrong },
  ghost: { bg: 'transparent', fg: SW_COLORS.muted, bgHov: SW_COLORS.paperEdge, border: 'transparent' },
  success: { bg: SW_COLORS.okWell, fg: SW_COLORS.okInk, bgHov: SW_COLORS.okEdge, border: SW_COLORS.okEdge },
  // Quiet on a page, where it sits beside everyday actions …
  danger: { bg: SW_COLORS.paper, fg: SW_COLORS.alarmInk, bgHov: SW_COLORS.alarmWell, border: SW_COLORS.alarmEdge },
  // … and solid in the dialog that asks whether you mean it.
  dangerSolid: { bg: SW_COLORS.alarmInk, fg: SW_COLORS.onAccent, bgHov: SW_COLORS.alarmInk, border: SW_COLORS.alarmInk },
};

const SIZES: Record<ButtonSize, { p: string; f: number }> = {
  sm: { p: '6px 10px', f: 11.5 },
  md: { p: '7px 13px', f: 12.5 },
  lg: { p: '9px 16px', f: 13 },
};

export function Button({
  children,
  onClick,
  variant = 'secondary',
  size = 'md',
  icon,
  full,
  disabled,
  style,
  title,
}: ButtonProps) {
  const [hov, setHov] = useState(false);
  const v = VARIANTS[variant];
  const sz = SIZES[size];
  return (
    <button
      onClick={disabled ? undefined : onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      disabled={disabled}
      title={title}
      style={{
        background: hov && !disabled ? v.bgHov : v.bg,
        color: v.fg,
        border: `1px solid ${v.border}`,
        borderRadius: SW_RADIUS.sm,
        padding: sz.p,
        ...SW_TYPE.label,
        fontSize: sz.f,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        width: full ? '100%' : 'auto',
        justifyContent: 'center',
        whiteSpace: 'nowrap',
        transition: 'background 140ms',
        ...style,
      }}
    >
      {icon && <span style={{ fontSize: sz.f + 2 }}>{icon}</span>}
      {children}
    </button>
  );
}
