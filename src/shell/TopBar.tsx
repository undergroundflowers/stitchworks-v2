import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { SW_COLORS, SW_FONTS, SW_RADIUS, SW_SHADOWS, SW_Z } from '../design/tokens';
import { DRILL_PARENTS, ROUTES, type RouteDef } from '../lib/routes';

/**
 * Which segment to light up for a path.
 *
 * Longest prefix wins, so a nested route still lights its surface. Paths that
 * are real surfaces but not nav entries (a station drill-down) belong to the
 * surface they were opened from, and anything unknown falls back to the menu.
 */
function routeIdFor(pathname: string): string {
  if (pathname === '/') return 'menu';
  const byLength = [...ROUTES]
    .filter((r) => r.path !== '/')
    .sort((a, b) => b.path.length - a.path.length);
  return (
    byLength.find((r) => pathname === r.path || pathname.startsWith(`${r.path}/`))?.id
    ?? [...DRILL_PARENTS]
      .sort((a, b) => b[0].length - a[0].length)
      .find(([prefix]) => pathname.startsWith(prefix))?.[1]
    ?? 'menu'
  );
}

/** Where we are in this tab's history. React Router stamps the index. */
function historyIndex(): number {
  const idx: unknown = (window.history.state as { idx?: unknown } | null)?.idx;
  return typeof idx === 'number' ? idx : 0;
}

/**
 * The app's one bar: name, back and forward, the surfaces as a segmented
 * control, and Help and Settings on the right.
 */
export function TopBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const current = routeIdFor(location.pathname);

  // Forward is only offered for steps taken back in this visit: the furthest
  // index reached is ours to track, because the browser does not expose it.
  const idx = historyIndex();
  const [seen, setSeen] = useState({ key: location.key, idx, furthest: idx });
  if (seen.key !== location.key || seen.idx !== idx) {
    setSeen({ key: location.key, idx, furthest: Math.max(seen.furthest, idx) });
  }

  const main = ROUTES.filter((r) => r.id !== 'help' && r.id !== 'settings');
  const aside = ROUTES.filter((r) => r.id === 'help' || r.id === 'settings');

  return (
    <header
      style={{
        flex: 'none',
        position: 'relative',
        zIndex: SW_Z.sticky,
        display: 'flex',
        alignItems: 'center',
        gap: 13,
        padding: '9px 20px',
        background: SW_COLORS.topBar,
        backdropFilter: 'blur(14px)',
        borderBottom: `1px solid ${SW_COLORS.line}`,
        color: SW_COLORS.ink,
        fontFamily: SW_FONTS.body,
      }}
    >
      <button
        type="button"
        onClick={() => navigate('/')}
        aria-label="StitchWorks, your factories"
        style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer', flex: 'none' }}
      >
        <Logo size={22} />
      </button>

      <div style={trackStyle}>
        <StepButton glyph="◀" title="Back to the previous screen" disabled={idx <= 0} onClick={() => navigate(-1)} />
        <StepButton glyph="▶" title="Forward" disabled={idx >= seen.furthest} onClick={() => navigate(1)} />
      </div>

      <nav aria-label="Main" style={{ ...trackStyle, minWidth: 0, overflowX: 'auto', scrollbarWidth: 'none' }}>
        {main.map((r) => (
          <Segment key={r.id} route={r} active={current === r.id} onClick={() => navigate(r.path)} />
        ))}
      </nav>

      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, flex: 'none' }}>
        {aside.map((r) => {
          const active = current === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => navigate(r.path)}
              aria-current={active ? 'page' : undefined}
              style={{
                border: `1px solid ${active ? SW_COLORS.brand : SW_COLORS.lineStrong}`,
                background: active ? SW_COLORS.brandLite : SW_COLORS.paper,
                color: active ? SW_COLORS.brandText : SW_COLORS.ink,
                borderRadius: SW_RADIUS.sm,
                padding: '5.5px 12px',
                font: 'inherit',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {r.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}

const trackStyle = {
  display: 'flex',
  gap: 1,
  padding: 3,
  background: SW_COLORS.segTrack,
  borderRadius: SW_RADIUS.sm,
} as const;

function Segment({ route, active, onClick }: { route: RouteDef; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      style={{
        border: 'none',
        borderRadius: SW_RADIUS.xs,
        padding: '6px 14px',
        background: active ? SW_COLORS.segOn : 'transparent',
        color: active ? SW_COLORS.segOnInk : SW_COLORS.muted,
        boxShadow: active ? SW_SHADOWS.card : 'none',
        font: 'inherit',
        fontSize: 12.5,
        fontWeight: active ? 600 : 500,
        whiteSpace: 'nowrap',
        cursor: 'pointer',
      }}
    >
      {route.label}
    </button>
  );
}

function StepButton({ glyph, title, disabled, onClick }: {
  glyph: string;
  title: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      style={{
        border: 'none',
        borderRadius: SW_RADIUS.xs,
        padding: '6px 9px',
        background: 'transparent',
        color: disabled ? SW_COLORS.faint : SW_COLORS.muted,
        opacity: disabled ? 0.5 : 1,
        font: 'inherit',
        fontSize: 13,
        lineHeight: 1,
        cursor: disabled ? 'default' : 'pointer',
      }}
    >
      {glyph}
    </button>
  );
}
