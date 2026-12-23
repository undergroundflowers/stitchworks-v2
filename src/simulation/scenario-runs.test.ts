import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildStarterLine } from '../domain/starter-line';
import { GARMENT_TEMPLATES } from '../domain/garments';
import { pickBestScenario, type Twin } from '../domain/twin';
import { getBlockKind, getBlockParams } from '../domain/pml';
import { useTwin } from '../store/twin';
import { startScenarioRunSaving } from './scenario-runs';
import { buildSimSpec } from './sim-spec';
import { useSimSession } from './useSimSession';

/**
 * Finished runs reach the scenario they belong to, and the Builder's BEST
 * badge ranks scenarios on them. Everything here goes through the real engine
 * and the real stores; only the React pages are left out.
 */

const sim = () => useSimSession.getState();
const twins = () => useTwin.getState();
const scenario = (id: string) => twins().scenarios.find((s) => s.id === id)!;
const runsOf = (id: string) => scenario(id).runs;

/** What the Sim page does when it shows a factory. */
function showOnFloor(twin: Twin, setup: { durationMin?: number; seed?: number } = {}): string {
  const spec = buildSimSpec({
    twin,
    scope: { kind: 'factory' },
    garmentsById: GARMENT_TEMPLATES,
    defaultGarmentId: 'tshirt',
    durationMin: 480,
    seed: 42,
    warmupMin: 0,
    ...setup,
  });
  const key = sim().ensure(spec, { parkAt: 'start' });
  sim().setFloorKey(key);
  return key;
}

/** Play whatever is on the floor from the start of the shift to the end. */
function playToEnd(): void {
  sim().setFrame(0);
  sim().setFrame(240);
  sim().setFrame(100_000);
}

/** Multiply every cycle time in the active scenario. */
function scaleCycles(factor: number): void {
  const { scenarios, activeScenarioId, updateWorkstation } = twins();
  const { twin } = scenarios.find((s) => s.id === activeScenarioId)!;
  for (const ws of twin.workstations) {
    if (getBlockKind(ws) !== 'Service') continue;
    updateWorkstation(ws.id, {
      block: {
        ...ws.block,
        kind: 'Service',
        params: {
          ...ws.block?.params,
          cycleS: getBlockParams(ws).cycleS * factor,
          cycleDist: undefined,
        },
      },
      operation: { ...ws.operation, opId: undefined },
    });
  }
}

let stop: () => void;

beforeEach(() => {
  twins().resetTwin();
  twins().loadCanonical(buildStarterLine());
  useSimSession.setState({ sessions: {}, frame: 0, playing: false, floorKey: null });
  stop = startScenarioRunSaving();
});
afterEach(() => stop());

describe('saving a finished run', () => {
  it('saves the run to its scenario when the clock reaches the end', () => {
    const id = twins().createScenarioFromCanonical({ name: 'Trial A', activate: true });
    const key = showOnFloor(scenario(id).twin);

    sim().setFrame(479);
    expect(runsOf(id)).toHaveLength(0);
    sim().setFrame(480);

    expect(runsOf(id)).toHaveLength(1);
    const [run] = runsOf(id);
    const { result } = sim().sessions[key].runs[0];
    expect(run.scenarioId).toBe(id);
    expect(run.seed).toBe(42);
    expect(run.simDurationS).toBe(480 * 60);
    expect(result!.totalProduced).toBeGreaterThan(0);
    expect(run.kpis.producedPieces).toBe(result!.totalProduced);
    expect(run.kpis.throughputPerHr).toBeCloseTo(result!.totalProduced / 8, 6);
    expect(run.kpis.efficiencyPct).toBeGreaterThan(0);
    expect(run.kpis.efficiencyPct).toBeLessThanOrEqual(100);
  });

  it('counts a replay of the same run once, and a new seed as a new run', () => {
    const id = twins().createScenarioFromCanonical({ name: 'Trial A', activate: true });
    showOnFloor(scenario(id).twin);
    playToEnd();
    playToEnd();
    expect(runsOf(id)).toHaveLength(1);

    showOnFloor(scenario(id).twin, { seed: 7 });
    playToEnd();
    expect(runsOf(id).map((r) => r.seed)).toEqual([7, 42]);
  });

  it('saves to the scenario that was simulated, even if another is active by then', () => {
    const a = twins().createScenarioFromCanonical({ name: 'Trial A', activate: true });
    const b = twins().createScenarioFromCanonical({ name: 'Trial B' });
    showOnFloor(scenario(a).twin);
    sim().setFrame(200);
    twins().setActiveScenario(b);
    sim().setFrame(480);
    expect(runsOf(a)).toHaveLength(1);
    expect(runsOf(b)).toHaveLength(0);
  });

  it('saves a second scenario opened with the clock already at the end', () => {
    const a = twins().createScenarioFromCanonical({ name: 'Trial A', activate: true });
    const b = twins().createScenarioFromCanonical({ name: 'Trial B' });
    showOnFloor(scenario(a).twin);
    playToEnd();
    showOnFloor(scenario(b).twin);
    expect(runsOf(a)).toHaveLength(1);
    expect(runsOf(b)).toHaveLength(1);
  });

  it('does not save the half-typed values of a new shift length', () => {
    const id = twins().createScenarioFromCanonical({ name: 'Trial A', activate: true });
    showOnFloor(scenario(id).twin);
    playToEnd();
    for (const durationMin of [6, 60, 600]) showOnFloor(scenario(id).twin, { durationMin });
    expect(runsOf(id)).toHaveLength(1);
    playToEnd();
    expect(runsOf(id).map((r) => r.simDurationS / 60)).toEqual([600, 480]);
  });

  it('saves nothing for the canonical factory or when no whole-factory run is on the floor', () => {
    const id = twins().createScenarioFromCanonical({ name: 'Trial A' });
    showOnFloor(twins().canonical);
    playToEnd();
    expect(runsOf(id)).toHaveLength(0);

    sim().setFrame(0);
    showOnFloor(scenario(id).twin);
    sim().setFloorKey(null);
    playToEnd();
    expect(runsOf(id)).toHaveLength(0);
  });

  it('keeps saved runs through undo and redo', () => {
    const id = twins().createScenarioFromCanonical({ name: 'Trial A', activate: true });
    twins().setActiveNotes('before the run');
    showOnFloor(scenario(id).twin);
    playToEnd();
    twins().undo();
    expect(scenario(id).twin.notes).not.toBe('before the run');
    expect(runsOf(id)).toHaveLength(1);
    twins().redo();
    expect(scenario(id).twin.notes).toBe('before the run');
    expect(runsOf(id)).toHaveLength(1);
  });
});

describe('best scenario', () => {
  it('has no leader until a run is saved', () => {
    twins().createScenarioFromCanonical({ name: 'Trial A' });
    expect(pickBestScenario(twins().scenarios)).toBeNull();
  });

  it('leads with the higher throughput, and moves when a re-run overtakes it', () => {
    const slow = twins().createScenarioFromCanonical({ name: 'Slow', activate: true });
    scaleCycles(3);
    showOnFloor(scenario(slow).twin);
    playToEnd();
    expect(pickBestScenario(twins().scenarios)?.id).toBe(slow);

    const fast = twins().createScenarioFromCanonical({ name: 'Fast', activate: true });
    showOnFloor(scenario(fast).twin);
    playToEnd();
    const best = pickBestScenario(twins().scenarios)!;
    expect(best.id).toBe(fast);
    expect(best.throughput).toBe(runsOf(fast)[0].kpis.throughputPerHr);
    expect(best.throughput).toBeGreaterThan(runsOf(slow)[0].kpis.throughputPerHr);

    // Slow the leader right down and run it again: its latest run is what counts.
    twins().setActiveScenario(fast);
    scaleCycles(9);
    showOnFloor(scenario(fast).twin);
    playToEnd();
    expect(runsOf(fast)).toHaveLength(2);
    expect(pickBestScenario(twins().scenarios)?.id).toBe(slow);
  });

  it('breaks a throughput tie on efficiency', () => {
    const a = twins().createScenarioFromCanonical({ name: 'Trial A' });
    const b = twins().createScenarioFromCanonical({ name: 'Trial B' });
    const run = (efficiencyPct: number) => ({
      startedAt: '2026-01-01T00:00:00.000Z',
      simDurationS: 28_800,
      seed: 1,
      kpis: {
        producedPieces: 400,
        throughputPerHr: 50,
        efficiencyPct,
        meanLeadTime: 30,
        utilization: 0.6,
        wipBundles: 4,
        bottleneckOpName: 'Made-up op',
        bottleneckQueue: 2,
      },
    });
    twins().recordRun(a, run(61));
    twins().recordRun(b, run(60));
    expect(pickBestScenario(twins().scenarios)?.id).toBe(a);
  });
});
