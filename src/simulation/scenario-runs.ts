/**
 * Saves finished simulation runs to the scenario they belong to.
 *
 * The engine computes a whole shift at once and the Sim screen replays it, so
 * "finished" means the shared clock has reached the end of the run that is on
 * the Sim floor. This watches the session store rather than living in a page,
 * because playback carries on when the user walks to another tab.
 *
 * The saved runs are what the Builder's BEST badge compares.
 */

import type { ScenarioKpis, SimRun } from '../domain/twin';
import { useTwin } from '../store/twin';
import { aggregateFactoryKpis, type FactoryLineInput } from './factory-aggregate';
import { liveAggregate } from './live-aggregate';
import { buildSimConfigFromTwin } from './model-from-twin';
import { pmlSampleToSimState } from './pml-to-sim-state';
import type { SimSpec } from './sim-spec';
import { useSimSession, type SimSession, type SimSessionState } from './useSimSession';

/** Operators and SAM per piece for one entry of a spec, counted the way
 *  Reports counts them. Null when no station is bound to an operation yet. */
function staffing(spec: SimSpec, index: number): { operators: number; totalSmv: number } | null {
  const line = spec.lines[index];
  try {
    const { config } = buildSimConfigFromTwin({
      twin: line.twin,
      garmentsById: spec.garmentsById,
      defaultGarmentId: line.garment?.id ?? '',
      lineId: spec.lines.length > 1 ? line.lineId : undefined,
    });
    return {
      operators: config.stationServers.reduce((s, c) => s + c, 0),
      totalSmv: config.operations.reduce((s, o) => s + o.smv, 0),
    };
  } catch {
    return null;
  }
}

/**
 * Whole-run KPIs for a session, wherever its playhead happens to be. Uses the
 * same per-line and factory formulas as Reports. Null when no line ran.
 */
export function finishedRunKpis(session: SimSession): ScenarioKpis | null {
  let elapsedMin = 0;
  const lines: FactoryLineInput[] = [];
  session.runs.forEach((slot, i) => {
    const last = slot.result?.samples.at(-1);
    if (!last) return;
    const state = pmlSampleToSimState(slot.view, last, slot.result, [], {
      warmupSample: slot.warmupSample ?? undefined,
    });
    const { operators, totalSmv } = staffing(session.spec, i) ?? {
      operators: state.stations.reduce((s, st) => s + st.serversTotal, 0),
      totalSmv: state.stations.reduce((s, st) => s + st.smv, 0),
    };
    elapsedMin = Math.max(elapsedMin, state.time);
    lines.push({
      agg: liveAggregate({ ...slot, state }, { garment: session.spec.lines[i].garment, operators }),
      operators,
      totalSmv,
    });
  });
  if (lines.length === 0) return null;

  const agg = aggregateFactoryKpis(lines, elapsedMin);
  return {
    producedPieces: agg.producedPieces.mean,
    throughputPerHr: agg.throughputPerHr.mean,
    efficiencyPct: agg.efficiencyPct.mean,
    meanLeadTime: agg.meanLeadTime.mean,
    utilization: agg.utilization.mean,
    wipBundles: agg.wipBundles.mean,
    bottleneckOpName: agg.bottleneckOpName,
    bottleneckQueue: agg.bottleneckQueue,
    replicationCount: 1,
    oee: agg.oee.mean,
    oeePerformance: agg.oeePerformance.mean,
    oeeQuality: agg.oeeQuality.mean,
    onStandardPct: agg.onStandardPct.mean,
    offStandardLossPct: agg.offStandardLossPct.mean,
    labourProductivity: agg.labourProductivity.mean,
  };
}

/**
 * Save a finished session to its scenario. Returns the saved run, or null when
 * there was nothing to save: the run was of the canonical factory, its scenario
 * is gone, or it is a replay of the scenario's latest run.
 */
export function saveFinishedRun(session: SimSession): SimRun | null {
  // The owner is read off the twin that was simulated, not off whichever
  // scenario is active now: the user may have switched while it played.
  const twinId = session.spec.lines[0]?.twin.id;
  const { scenarios, recordRun } = useTwin.getState();
  const scenario = scenarios.find((s) => s.twin.id === twinId);
  if (!scenario) return null;

  const kpis = finishedRunKpis(session);
  if (!kpis) return null;
  const simDurationS = Math.max(...session.runs.map((r) => r.result?.durationMin ?? 0)) * 60;
  const { seed } = session.spec;

  // Runs are deterministic, so an identical result is the same run replayed.
  const latest = scenario.runs[0];
  if (
    latest &&
    latest.seed === seed &&
    latest.simDurationS === simDurationS &&
    JSON.stringify(latest.kpis) === JSON.stringify(kpis)
  ) {
    return null;
  }
  return recordRun(scenario.id, { startedAt: session.ranAt, simDurationS, seed, kpis });
}

function sameSetup(a: SimSpec, b: SimSpec): boolean {
  return (
    a.durationMin === b.durationMin &&
    a.seed === b.seed &&
    (a.stopAtPieces ?? 0) === (b.stopAtPieces ?? 0)
  );
}

/** Start watching for finished runs. Returns the unsubscribe function. */
export function startScenarioRunSaving(): () => void {
  let last: SimSession | null = null;
  let lastEnded = false;

  const check = (s: SimSessionState) => {
    const session = s.floorKey ? s.sessions[s.floorKey] : undefined;
    if (!session || session.maxFrame === 0) return;
    const ended = s.frame >= session.maxFrame;
    const sameRun = last?.key === session.key;

    // Either the clock just reached the end of this run, or a different design
    // came onto the floor with the clock already there, which shows its
    // finished shift straight away. A changed shift length, seed or piece
    // target is excluded from the second case: those fields apply on every
    // keystroke, so typing "600" would save a 6 and a 60 minute run.
    const finished =
      ended && (sameRun ? !lastEnded : last === null || sameSetup(last.spec, session.spec));

    last = session;
    lastEnded = ended;
    if (finished) saveFinishedRun(session);
  };

  check(useSimSession.getState());
  return useSimSession.subscribe(check);
}
