import { SW_COLORS, SW_FONTS, SW_RADIUS } from '../design/tokens';
import { alpha } from '../design/color-utils';
import type { Operation } from '../domain';
import type { StationSuggestion } from '../lib/suggest-ob-matches';
import { HudSelect } from './HudSelect';

export interface StationOpCellProps {
  /** Every operation of the bulletin, in bulletin order. */
  operations: Operation[];
  /** Ids of the operations the station carries now. */
  assigned: readonly string[];
  /** True once the user has made the choice for this station. */
  picked: boolean;
  suggestion: StationSuggestion | null;
  /** Set the station's operations. An empty list means "no operation". */
  onPick: (opIds: string[]) => void;
  /** Forget the user's choice and go back to the name match. */
  onReset: () => void;
}

const NO_OPERATION = '__none__';

/**
 * The bulletin operations of one layout station, in the import preview.
 *
 * Three states: carrying operations (chips, each removable), unmatched with a
 * suggestion (one button that confirms it), or unmatched with nothing close.
 * The picker beside it is the same in all three. It lists the near matches
 * first and then the whole bulletin, and adds to what is already there,
 * because one station often does several operations.
 */
export function StationOpCell({ operations, assigned, picked, suggestion, onPick, onReset }: StationOpCellProps) {
  const byId = new Map(operations.map((o) => [o.id, o]));
  const nameOf = (id: string) => byId.get(id)?.name.trim() ?? id;
  const near = (suggestion?.candidates ?? []).map((c) => c.opId);
  const nearSet = new Set(near);
  const free = (id: string) => !assigned.includes(id);
  const options = [
    ...near.filter(free).map((id) => ({ value: id, label: nameOf(id), tag: 'CLOSE', meta: byId.get(id)?.smv.toFixed(3) })),
    { value: NO_OPERATION, label: 'No operation at this station' },
    ...operations
      .filter((o) => !nearSet.has(o.id) && free(o.id))
      .map((o) => ({ value: o.id, label: o.name.trim(), meta: o.smv.toFixed(3) })),
  ];
  const suggested = assigned.length === 0 && !picked && suggestion ? suggestion : null;

  return (
    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
      {assigned.map((id) => (
        <span
          key={id}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 4px 2px 7px',
            border: `1px solid ${picked ? SW_COLORS.ok : SW_COLORS.line}`,
            borderRadius: SW_RADIUS.sm, fontSize: 11, color: SW_COLORS.ink,
          }}
        >
          {nameOf(id)}
          <button
            type="button"
            aria-label={`Remove ${nameOf(id)}`}
            title="Remove from this station"
            onClick={() => onPick(assigned.filter((a) => a !== id))}
            style={{ border: 'none', background: 'transparent', color: SW_COLORS.muted, cursor: 'pointer', padding: '0 3px', fontSize: 12 }}
          >
            ×
          </button>
        </span>
      ))}
      {suggested && (
        <button
          type="button"
          title="Confirm this match"
          onClick={() => onPick(suggested.opIds)}
          style={{
            padding: '3px 8px', textAlign: 'left', cursor: 'pointer',
            border: `1px dashed ${suggested.strong ? SW_COLORS.brand : SW_COLORS.muted}`,
            background: suggested.strong ? alpha(SW_COLORS.brand, 0.1) : 'transparent',
            borderRadius: SW_RADIUS.sm, fontFamily: SW_FONTS.body, fontSize: 11, color: SW_COLORS.ink,
          }}
        >
          <strong style={{ color: suggested.strong ? SW_COLORS.brand : SW_COLORS.muted }}>
            {suggested.strong ? 'Confirm' : 'Maybe'}
          </strong>{' '}
          {suggested.opIds.map(nameOf).join(' + ')}
        </button>
      )}
      {assigned.length === 0 && !suggested && (
        <span style={{ fontSize: 11, color: picked ? SW_COLORS.muted : SW_COLORS.warnText }}>
          {picked ? 'No operation' : 'No match'}
        </span>
      )}
      <HudSelect
        value=""
        options={options}
        onChange={(v) => onPick(v === NO_OPERATION ? [] : [...assigned, v])}
        placeholder={assigned.length > 0 ? 'Add…' : 'Choose…'}
        title="Pick from the bulletin"
        variant="light"
        size="sm"
        width={104}
        minPanelWidth={340}
      />
      {picked && (
        <button
          type="button"
          onClick={onReset}
          title="Undo your choice for this station"
          style={{ border: 'none', background: 'transparent', color: SW_COLORS.muted, cursor: 'pointer', fontSize: 11, textDecoration: 'underline', padding: 0 }}
        >
          Undo
        </button>
      )}
    </div>
  );
}
