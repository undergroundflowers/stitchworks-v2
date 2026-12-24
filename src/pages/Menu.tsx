import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Button, Chevron, Tag, Icon, PageTitleBar, useConfirm } from '../components';
import { SW_COLORS, SW_FONTS, SW_RADIUS, SW_SHADOWS, SW_TYPE, SW_Z } from '../design/tokens';
import { useTwin, selectActiveTwin } from '../store/twin';
import {
  useProject,
  useFactoryLibrary,
  useFileLink,
  useRecentFiles,
  archiveAndStartFresh,
  openSwprojAsFactory,
  openRecentFile,
  forgetRecentFile,
  resolveRecentOverlap,
  isFactoryNameTaken,
  pickSwprojFile,
  type SavedFactory,
  type RecentFile,
} from '../store';
import { getFlag, setFlag } from '../lib/safeStorage';

/** One row of RECENT FACTORIES after merging the two places a factory lives. */
type RecentRow =
  | { kind: 'slot'; at: string; slot: SavedFactory }
  | { kind: 'file'; at: string; file: RecentFile };

/**
 * Splash / main menu — entry point of the app. A single column: brand mark,
 * hero copy, the "new factory" CTA, and the RECENT FACTORIES list.
 *
 * Ported from SWMainMenu in STITCHWORKS.html (lines 1032–1199). Two panels
 * that once shared this screen are gone: the mock isometric "live factory"
 * illustration (invented telemetry for a floor the splash cannot see) and the
 * TODAY calendar card, which only ever rendered an empty state waiting on a
 * planner module. Opening the app should show you your factories and nothing
 * else.
 */
export function MenuPage() {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const factoryName = useProject((s) => s.meta.name);
  const activeScenarioCount = useProject((s) => s.scenarios.length);
  const activeStationCount = useTwin((s) => selectActiveTwin(s).workstations.length);
  const savedFactories = useFactoryLibrary((s) => s.savedFactories);
  const loadFactory = useFactoryLibrary((s) => s.loadFactory);
  const deleteFactory = useFactoryLibrary((s) => s.deleteFactory);
  const togglePin = useFactoryLibrary((s) => s.togglePin);
  const activeHandle = useFileLink((s) => s.handle);
  const activeFileName = useFileLink((s) => s.fileName);
  const recentFiles = useRecentFiles((s) => s.files);

  // A factory you have opened lives in one of two places: a factory you
  // switched away from is kept as a browser copy (the library), and a
  // `.swproj` you opened or saved is remembered as a recent file. The list
  // merges both by when you last had them open. A recent file that is the
  // open factory's file, or a library factory's file, already has a row —
  // that overlap is resolved asynchronously (comparing file handles), and
  // file rows wait for it so they never flash in and then vanish.
  const [overlap, setOverlap] = useState<{ hiddenIds: Set<string>; slotFileNames: Record<string, string> } | null>(null);
  useEffect(() => {
    let cancelled = false;
    void resolveRecentOverlap(savedFactories.map((f) => f.id), activeHandle, recentFiles)
      .then((r) => { if (!cancelled) setOverlap(r); });
    return () => { cancelled = true; };
  }, [savedFactories, activeHandle, recentFiles]);

  // Pinned factories float to the top (favorites stay closest to hand); the
  // rest follow most-recently-open first.
  const recentRows = useMemo<RecentRow[]>(() => {
    const rows: RecentRow[] = savedFactories.map((slot) => ({ kind: 'slot', at: slot.savedAt, slot }));
    if (overlap) {
      for (const file of recentFiles) {
        if (!overlap.hiddenIds.has(file.id)) rows.push({ kind: 'file', at: file.openedAt, file });
      }
    }
    const pinned = (r: RecentRow) => (r.kind === 'slot' && r.slot.pinned ? 1 : 0);
    return rows.sort((a, b) => pinned(b) - pinned(a) || b.at.localeCompare(a.at));
  }, [savedFactories, recentFiles, overlap]);

  // Recent factories is a collapsible disclosure — its header toggles the
  // list open/closed. Defaults open (so the active factory is visible on first
  // load); the choice is remembered across sessions ('0' = collapsed).
  const [libraryOpen, setLibraryOpen] = useState<boolean>(() => getFlag('sw_lib_open') !== '0');
  const toggleLibrary = () => {
    setLibraryOpen((open) => {
      const next = !open;
      setFlag('sw_lib_open', next ? '1' : '0');
      return next;
    });
  };
  // New-factory dialog state. Native `window.prompt` is suppressed in
  // embedded preview / iframe contexts (and looks unstyled even when it
  // does fire), so we drive the flow through an in-app modal.
  const [newFactoryOpen, setNewFactoryOpen] = useState(false);
  const [newFactoryName, setNewFactoryName] = useState('New Factory');

  const openNewFactoryDialog = () => {
    // Pick a starting name that doesn't already collide.
    let seed = 'New Factory';
    if (isFactoryNameTaken(seed)) {
      for (let i = 2; i < 1000; i++) {
        const candidate = `New Factory (${i})`;
        if (!isFactoryNameTaken(candidate)) { seed = candidate; break; }
      }
    }
    setNewFactoryName(seed);
    setNewFactoryOpen(true);
  };
  // Import result banner — the file picker gives no feedback of its own, and
  // an import that silently swapped the whole app's state would read as a bug.
  const [importMsg, setImportMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const handleImportFactory = async () => {
    setImportMsg(null);
    let raw: unknown;
    let handle: FileSystemFileHandle | null;
    try {
      ({ raw, handle } = await pickSwprojFile());
    } catch (e) {
      // Closing the dialog is not an error — the user is still looking at the
      // menu they started on. Anything else (an empty or non-JSON file, a
      // picker the platform refused) has to be said, or the click looks dead.
      if (e instanceof DOMException && e.name === 'AbortError') return;
      setImportMsg({ kind: 'err', text: e instanceof Error ? e.message : String(e) });
      return;
    }
    try {
      // With a handle, the factory stays linked to this file: Save in the
      // Builder writes back to it.
      const result = openSwprojAsFactory(raw, handle);
      if (!result.ok) {
        setImportMsg({ kind: 'err', text: result.reason ?? 'Import failed.' });
        return;
      }
      setImportMsg({
        kind: 'ok',
        text: result.legacy
          ? `Imported "${result.name}" — legacy file, no factory layout inside it.`
          : `Imported "${result.name}". "${result.archivedAs}" is in your recent factories.`,
      });
      navigate('/line');
    } catch (e) {
      setImportMsg({ kind: 'err', text: e instanceof Error ? e.message : String(e) });
    }
  };

  const confirmNewFactory = () => {
    const name = newFactoryName.trim();
    if (!name) return;
    if (isFactoryNameTaken(name)) return; // belt + braces; button is disabled
    archiveAndStartFresh(name);
    setNewFactoryOpen(false);
    navigate('/line');
  };
  const handleLoadSaved = (id: string) => {
    if (loadFactory(id)) navigate('/line');
  };
  const handleOpenRecentFile = async (id: string) => {
    setImportMsg(null);
    const result = await openRecentFile(id);
    if (result.ok) navigate('/line');
    else setImportMsg({ kind: 'err', text: result.reason ?? 'Could not open that file.' });
  };
  const handleOpenScenariosForActive = () => {
    navigate('/scenarios');
  };
  const handleOpenScenariosForSaved = (id: string) => {
    if (loadFactory(id)) navigate('/scenarios');
  };
  const handleDeleteSaved = async (id: string, label: string, fileName?: string) => {
    // A library factory's browser copy may be the only copy, and there is
    // nowhere to undo from, so confirm first via the styled dialog.
    const ok = await confirm({
      title: 'Remove factory',
      message: fileName
        ? `Remove "${label}" from recent factories? Its browser copy is deleted; the file ${fileName} on disk is kept.`
        : `Remove "${label}" from recent factories? It was never saved to a file, so this deletes it and cannot be undone.`,
      confirmLabel: 'Remove',
      variant: 'danger',
    });
    if (ok) deleteFactory(id);
  };

  const listed = recentRows.length + 1;

  return (
    <div style={{ height: '100%', overflow: 'auto', background: SW_COLORS.paperDeep }}>
      <PageTitleBar
        title="Factories"
        right={
          <>
            {/* The other way into the library: a factory that lives in a file
                rather than in this browser. Beside New factory because those
                are the only two ways to get one you don't already have. */}
            <Button variant="secondary" onClick={handleImportFactory} icon={<Icon name="import" size={14} />}>
              Import factory
            </Button>
            <Button variant="primary" onClick={openNewFactoryDialog} icon="+">
              New factory
            </Button>
          </>
        }
      />
      <div style={{ padding: '0 20px 60px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <p style={{ ...SW_TYPE.body, color: SW_COLORS.muted, margin: '-4px 0 0', maxWidth: 640 }}>
          Build it, run it, optimise it: a digital twin of your apparel production floor that grows with your business.
        </p>

        {importMsg && (
          <div
            role="status"
            style={{
              padding: '10px 14px',
              borderRadius: SW_RADIUS.sm,
              background: importMsg.kind === 'ok' ? SW_COLORS.okWell : SW_COLORS.alarmWell,
              border: `1px solid ${importMsg.kind === 'ok' ? SW_COLORS.okEdge : SW_COLORS.alarmEdge}`,
              color: importMsg.kind === 'ok' ? SW_COLORS.okInk : SW_COLORS.alarmInk,
              fontSize: 12.5,
              fontWeight: 500,
              lineHeight: 1.45,
            }}
          >
            {importMsg.text}
          </div>
        )}

      {/* Recent factories — the one place you open things from: the factory
          open now first, then every factory you have had open (pinned float to
          the top, the rest most recent first). Where each one is stored is a
          detail of the row, not of the list. */}
      <Card padding={0} style={{ overflow: 'hidden' }}>
        <button
          type="button"
          onClick={toggleLibrary}
          aria-expanded={libraryOpen}
          aria-controls="recent-factories-list"
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            width: '100%', padding: '13px 16px',
            background: 'transparent', border: 'none',
            borderBottom: libraryOpen ? `1px solid ${SW_COLORS.lineSoft}` : 'none',
            font: 'inherit', color: SW_COLORS.ink, cursor: 'pointer', textAlign: 'left',
          }}
        >
          <Chevron open={libraryOpen} />
          <span style={SW_TYPE.heading}>Recent factories</span>
          <span style={{ ...SW_TYPE.caption, color: SW_COLORS.muted }}>
            Saved in this browser, or opened from a file
          </span>
          <span style={{ ...SW_TYPE.caption, color: SW_COLORS.muted, marginLeft: 'auto' }}>
            {listed} {listed === 1 ? 'factory' : 'factories'}
          </span>
        </button>
        {libraryOpen && (
        <div id="recent-factories-list">
          {/* The factory you have open right now */}
          <LibraryCard
            title={factoryName || 'Untitled Factory'}
            caption={[`${activeStationCount} stations`, activeFileName].filter(Boolean).join(' · ')}
            tag="Open"
            tagColor={SW_COLORS.ok}
            scenarioCount={activeScenarioCount}
            onClick={() => navigate('/line')}
            onOpenScenarios={handleOpenScenariosForActive}
          />

          {recentRows.map((row) => {
            if (row.kind === 'slot') {
              const { slot } = row;
              const fileName = overlap?.slotFileNames[slot.id];
              return (
                <LibraryCard
                  key={slot.id}
                  title={slot.name}
                  caption={[`${slot.stationCount} stations`, fmtLastOpen(slot.savedAt), fileName].filter(Boolean).join(' · ')}
                  tag={slot.pinned ? 'Pinned' : undefined}
                  tagColor={SW_COLORS.warn}
                  pinned={slot.pinned}
                  scenarioCount={slot.project.scenarios?.length ?? 0}
                  onClick={() => handleLoadSaved(slot.id)}
                  onOpenScenarios={() => handleOpenScenariosForSaved(slot.id)}
                  onTogglePin={() => togglePin(slot.id)}
                  onDelete={() => handleDeleteSaved(slot.id, slot.name, fileName)}
                  deleteLabel={`Remove ${slot.name} from recent factories`}
                />
              );
            }
            const { file } = row;
            return (
              <LibraryCard
                key={file.id}
                title={file.factoryName}
                caption={`${file.stationCount} stations · ${fmtLastOpen(file.openedAt)} · ${file.fileName}`}
                tagColor={SW_COLORS.muted}
                onClick={() => { void handleOpenRecentFile(file.id); }}
                onDelete={() => forgetRecentFile(file.id)}
                deleteLabel={`Remove ${file.fileName} from recent factories (the file is kept)`}
              />
            );
          })}
        </div>
        )}
      </Card>

        <span style={{ ...SW_TYPE.caption, color: SW_COLORS.muted }}>Version 0.4.2 · works offline</span>
      </div>

      {newFactoryOpen && (
        <NewFactoryModal
          name={newFactoryName}
          archiving={factoryName}
          onNameChange={setNewFactoryName}
          onCancel={() => setNewFactoryOpen(false)}
          onConfirm={confirmNewFactory}
        />
      )}
    </div>
  );
}

/**
 * One row in the RECENT FACTORIES list:
 *
 *   • open    — the factory you currently have open. Clicking opens the Builder;
 *     it carries a scenarios sub-button but no remove/pin controls.
 *   • library — a factory you switched away from, kept as a browser copy.
 *     Clicking loads it; it gets a remove ×, a pin toggle, and the scenarios
 *     sub-button.
 *   • file    — a `.swproj` you opened or saved that has no browser copy.
 *     Clicking reopens it from disk; × only drops it from the list. No
 *     scenarios button: the count is inside a file we haven't read yet.
 *
 * Rows, not tiles: a library is a list you scan down, so the name, the station
 * count and the controls line up into columns you can read across.
 */
interface LibraryCardProps {
  title: string;
  caption: string;
  /** Status tag (OPEN / PINNED). Omitted rows keep the column empty so names line up. */
  tag?: string;
  tagColor: string;
  /** Scenarios sub-button count. */
  scenarioCount?: number;
  /** Pinned state (saved factories only) — drives the ★ glyph + amber accent. */
  pinned?: boolean;
  onClick: () => void;
  onDelete?: () => void;
  /** Accessible name for the × button. */
  deleteLabel?: string;
  /** Scenarios sub-button handler; omitted rows show no scenarios button. */
  onOpenScenarios?: () => void;
  /** Pin/unpin toggle (saved factories only). */
  onTogglePin?: () => void;
}

function LibraryCard({
  title,
  caption,
  tag,
  tagColor,
  scenarioCount,
  pinned,
  onClick,
  onDelete,
  deleteLabel,
  onOpenScenarios,
  onTogglePin,
}: LibraryCardProps) {
  const [hover, setHover] = useState(false);
  const count = scenarioCount ?? 0;
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '11px 16px',
        marginTop: -1,
        borderTop: `1px solid ${SW_COLORS.lineSoft}`,
        background: hover ? SW_COLORS.well : 'transparent',
        cursor: 'pointer',
      }}
    >
      <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0, background: tag ? tagColor : SW_COLORS.lineStrong }} />

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          {/* The row's own button: the click target above is a convenience for
              the mouse, this is what the keyboard and a screen reader reach. */}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onClick(); }}
            style={{
              ...SW_TYPE.body, fontWeight: 600, color: SW_COLORS.ink,
              border: 'none', background: 'none', padding: 0, cursor: 'pointer',
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            }}
          >
            {title}
          </button>
          {tag && <Tag color={tagColor}>{tag}</Tag>}
        </div>
        <div style={{ ...SW_TYPE.caption, color: SW_COLORS.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {caption}
        </div>
      </div>

      {onOpenScenarios && (
        <span onClick={(e) => e.stopPropagation()} style={{ flexShrink: 0 }}>
          <Button
            size="sm"
            onClick={onOpenScenarios}
            title={count > 0 ? `Open ${count} saved scenario${count === 1 ? '' : 's'}` : 'Create a new scenario for this factory'}
          >
            {count > 0 ? `${count} scenario${count === 1 ? '' : 's'}` : 'New scenario'} ›
          </Button>
        </span>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0, width: 42, justifyContent: 'flex-end' }}>
          {onTogglePin && (
            <button
              type="button"
              aria-label={pinned ? `Unpin ${title}` : `Pin ${title}`}
              title={pinned
                ? 'Unpin — allow auto-cleanup to drop this when the library is full'
                : 'Pin — protect this factory from auto-cleanup'}
              onClick={(e) => { e.stopPropagation(); onTogglePin(); }}
              style={{
                background: 'transparent',
                border: 'none',
                color: pinned ? SW_COLORS.warnInk : SW_COLORS.muted,
                fontSize: 14,
                fontWeight: 700,
                cursor: 'pointer',
                padding: '0 2px',
                lineHeight: 1,
              }}
            >
              {pinned ? '★' : '☆'}
            </button>
          )}
          {onDelete ? (
            <button
              type="button"
              aria-label={deleteLabel ?? `Remove ${title}`}
              title={deleteLabel ?? `Remove ${title}`}
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              style={{
                background: 'transparent',
                border: 'none',
                color: SW_COLORS.muted,
                fontFamily: SW_FONTS.mono,
                fontSize: 14,
                fontWeight: 700,
                cursor: 'pointer',
                padding: '0 4px',
                lineHeight: 1,
              }}
            >
              ×
            </button>
          ) : null}
      </div>
    </div>
  );
}

/** "LAST OPEN 14:05" today, "LAST OPEN 11/09" before that. */
function fmtLastOpen(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  if (sameDay) {
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `Last open ${hh}:${mm}`;
  }
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const dy = String(d.getDate()).padStart(2, '0');
  return `Last open ${mo}/${dy}`;
}

interface NewFactoryModalProps {
  name: string;
  archiving: string | null | undefined;
  onNameChange: (s: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

function NewFactoryModal({
  name,
  archiving,
  onNameChange,
  onCancel,
  onConfirm,
}: NewFactoryModalProps) {
  const trimmed = name.trim();
  // Re-evaluate on every keystroke. isFactoryNameTaken reads zustand state
  // directly so the check stays accurate as the user types or as the
  // saved-factories list changes.
  const duplicate = trimmed.length > 0 && isFactoryNameTaken(trimmed);
  const canCreate = trimmed.length > 0 && !duplicate;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="New factory"
      onClick={onCancel}
      style={{
        position: 'fixed',
        inset: 0,
        background: SW_COLORS.overlay,
        backdropFilter: 'blur(3px)',
        zIndex: SW_Z.modal,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(440px, 92%)',
          padding: '22px 24px',
          background: SW_COLORS.paper,
          borderRadius: SW_RADIUS.lg,
          border: `1px solid ${SW_COLORS.line}`,
          boxShadow: SW_SHADOWS.overlay,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div style={{ fontSize: 15.5, fontWeight: 700, letterSpacing: '-0.01em' }}>New factory</div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ ...SW_TYPE.label, color: SW_COLORS.muted }}>
              Factory name
            </span>
            <input
              autoFocus
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              onFocus={(e) => e.currentTarget.select()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && canCreate) onConfirm();
                if (e.key === 'Escape') onCancel();
              }}
              aria-invalid={duplicate || undefined}
              style={{
                padding: '8px 10px',
                border: `1px solid ${duplicate ? SW_COLORS.alarm : SW_COLORS.lineStrong}`,
                borderRadius: SW_RADIUS.sm,
                background: SW_COLORS.paper,
                fontFamily: SW_FONTS.body,
                fontSize: 13,
                color: SW_COLORS.ink,
              }}
            />
            {duplicate && (
              <span style={{
                fontFamily: SW_FONTS.mono,
                fontSize: 11,
                fontWeight: 700,
                color: SW_COLORS.alarmInk,
                marginTop: 2,
              }}>
                A factory named "{trimmed}" already exists. Pick a different name.
              </span>
            )}
          </label>

          {archiving && (
            <div style={{ fontSize: 12, color: SW_COLORS.muted, lineHeight: 1.45 }}>
              Your current factory <b style={{ color: SW_COLORS.ink }}>{archiving}</b> stays in your recent factories — open it again from there.
            </div>
          )}
        </div>

        <div
          style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}
        >
          <Button variant="secondary" onClick={onCancel}>Cancel</Button>
          <Button variant="primary" onClick={onConfirm} disabled={!canCreate}>
            Create
          </Button>
        </div>
      </div>
    </div>
  );
}
