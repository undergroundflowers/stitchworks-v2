import { useState, type CSSProperties, type ReactNode } from 'react';
import { SW_COLORS, SW_RADIUS, SW_SHADOWS, SW_TYPE } from '../design/tokens';

interface CardProps {
  children: ReactNode;
  padding?: number;
  accent?: string;
  style?: CSSProperties;
  onClick?: () => void;
  hover?: boolean;
  raised?: boolean;
}

export function Card({
  children,
  padding = 18,
  accent,
  style,
  onClick,
  hover,
  raised,
}: CardProps) {
  const [hov, setHov] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => hover && setHov(true)}
      onMouseLeave={() => hover && setHov(false)}
      style={{
        background: SW_COLORS.paper,
        border: `1px solid ${SW_COLORS.line}`,
        borderRadius: SW_RADIUS.md,
        padding,
        boxShadow: raised || hov ? SW_SHADOWS.pop : SW_SHADOWS.card,
        position: 'relative',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'box-shadow 140ms',
        ...style,
      }}
    >
      {accent && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            height: '100%',
            width: 3,
            background: accent,
            borderRadius: `${SW_RADIUS.md} 0 0 ${SW_RADIUS.md}`,
          }}
        />
      )}
      {children}
    </div>
  );
}

/** Title row across the top of a card, ruled off from the rows below it. Give
 *  the card `padding={0}`. */
export function CardHeader({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '13px 16px',
        borderBottom: `1px solid ${SW_COLORS.lineSoft}`,
      }}
    >
      <span style={{ ...SW_TYPE.heading, color: SW_COLORS.ink }}>{title}</span>
      {sub && <span style={{ ...SW_TYPE.caption, color: SW_COLORS.muted }}>{sub}</span>}
      {right && <span style={{ marginLeft: 'auto' }}>{right}</span>}
    </div>
  );
}
