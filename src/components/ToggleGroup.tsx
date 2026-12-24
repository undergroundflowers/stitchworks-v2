import { type ReactNode } from 'react';
import { SW_COLORS, SW_FONTS, SW_RADIUS, SW_SHADOWS } from '../design/tokens';

export interface ToggleOption<T extends string> {
  value: T;
  /** ReactNode so an option can carry its mathematical symbol alongside the
   *  floor-language name, e.g. `Saturation (ρ)`. */
  label: ReactNode;
}

interface ToggleGroupProps<T extends string> {
  value: T;
  options: ToggleOption<T>[];
  onChange: (value: T) => void;
}

export function ToggleGroup<T extends string>({
  value,
  options,
  onChange,
}: ToggleGroupProps<T>) {
  return (
    <div
      style={{
        // `flex` + wrap rather than `inline-flex`: the five service-time
        // codes do not fit one row inside a narrow Inspector, and an
        // inline-flex row clipped them at the pane edge instead of wrapping.
        display: 'flex',
        flexWrap: 'wrap',
        background: SW_COLORS.paperEdge,
        borderRadius: SW_RADIUS.sm,
        padding: 2,
        gap: 2,
      }}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            style={{
              background: active ? SW_COLORS.paper : 'transparent',
              border: 'none',
              padding: '5px 11px',
              borderRadius: SW_RADIUS.xs,
              whiteSpace: 'nowrap',
              fontFamily: SW_FONTS.body,
              fontSize: 12,
              fontWeight: active ? 600 : 500,
              color: active ? SW_COLORS.ink : SW_COLORS.muted,
              cursor: 'pointer',
              boxShadow: active ? SW_SHADOWS.card : 'none',
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
