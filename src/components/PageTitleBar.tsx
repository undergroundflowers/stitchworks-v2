import type { ReactNode } from 'react';
import { Button } from './Button';
import { ViewTitle } from './ViewTitle';

export interface PageTitleBarProps {
  title: string;
  /** Set on the screens that work inside one factory, to step back out to the
   *  list. The rest are a top-bar click away and need no button. */
  onBack?: () => void;
  /** Shown beside the title — a count, a warning chip. */
  aside?: ReactNode;
  /** Held at the true centre of the bar — the control that says what the
   *  page is pointed at (a line scope, a factory). */
  center?: ReactNode;
  /** Right-aligned actions. */
  right?: ReactNode;
}

/** "‹ Factories" — leaves the open factory for the list. */
export function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <Button onClick={onClick} title="Back to your factories">
      <span aria-hidden="true">‹</span> Factories
    </Button>
  );
}

/**
 * The first row of a surface: its name, optionally a way back out, a centred
 * scope control and right-hand actions. It sits straight on the page.
 *
 * Three cells. The outer two take equal flex shares, which is what puts
 * `center` in the middle of the row rather than merely between two clusters of
 * different widths; neither shrinks below its content, so on a narrow window
 * the centre slides aside instead of anything overlapping.
 */
export function PageTitleBar({
  title,
  onBack,
  aside,
  center,
  right,
}: PageTitleBarProps) {
  const side = { flex: '1 1 0', minWidth: 'max-content', display: 'flex', alignItems: 'center' };
  return (
    <div
      style={{
        flex: 'none',
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        padding: '14px 20px 12px',
      }}
    >
      <div style={{ ...side, gap: 12 }}>
        {onBack && <BackButton onClick={onBack} />}
        <ViewTitle title={title} large={!onBack} />
        {aside}
      </div>
      {center}
      <div style={{ ...side, justifyContent: 'flex-end', gap: 8 }}>{right}</div>
    </div>
  );
}
