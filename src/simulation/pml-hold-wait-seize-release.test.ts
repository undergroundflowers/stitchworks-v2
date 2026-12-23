/**
 * Hold, Wait, Seize and Release, each on a hand-sized line with fixed times,
 * so every expectation is arithmetic rather than a tolerance band.
 */
import { describe, expect, it } from 'vitest';
import { runPmlSim, validatePmlGraph, type PmlSimOpts } from './pml-engine';
import { pmlFixtureId, type PmlBlockKind, type PmlBlockParams } from '../domain/pml';
import { emptyTwin, makeWorkstation, newConnectorId, type Twin, type Workstation } from '../domain/twin';

function block(twin: Twin, kind: PmlBlockKind, name: string, params: PmlBlockParams = {}): Workstation {
  const ws = makeWorkstation({
    lineId: twin.lines[0].id,
    catalogId: kind === 'Service' ? 'a_snls' : pmlFixtureId(kind),
    position: { x: twin.workstations.length * 3, y: 2 },
    name,
  });
  ws.block = { kind, params };
  twin.workstations.push(ws);
  return ws;
}

function wire(twin: Twin, from: Workstation, to: Workstation, ports: { fromPort?: string; toPort?: string } = {}): void {
  twin.connectors.push({ id: newConnectorId(), kind: 'flow', fromWsId: from.id, toWsId: to.id, ...ports });
}

function chain(twin: Twin, ...blocks: Workstation[]): void {
  for (let i = 1; i < blocks.length; i++) wire(twin, blocks[i - 1], blocks[i]);
}

/** Every bundle takes exactly this long. */
const minutes = (m: number): PmlBlockParams => ({ cycleS: m * 60 });

/** `count` bundles, one every `everyMin`, the first at `everyMin`. */
const arrivals = (count: number, everyMin: number): PmlBlockParams => ({
  sourceRatePerHr: 60 / everyMin,
  maxArrivals: count,
});

function run(twin: Twin, durationMin = 480, opts: Partial<PmlSimOpts> = {}) {
  return runPmlSim({ twin, durationMin, seed: 7, samplePeriodMin: 0, recordFlow: true, ...opts });
}

/** When each bundle reached `ws`, in order. */
function arrivedAt(res: ReturnType<typeof run>, ws: Workstation): number[] {
  return res.flow
    .filter((e) => e.kind === 'move' && e.wsId === ws.id)
    .map((e) => Math.round(e.t * 1e6) / 1e6);
}

describe('Hold', () => {
  function holdLine(source: PmlBlockParams, hold: PmlBlockParams) {
    const twin = emptyTwin('hold');
    const src = block(twin, 'Source', 'In', source);
    const gate = block(twin, 'Hold', 'Gate', hold);
    const sink = block(twin, 'Sink', 'Out');
    chain(twin, src, gate, sink);
    return { twin, gate, sink };
  }

  it('lets one bundle through, then shuts for its closed time', () => {
    const { twin, gate, sink } = holdLine(arrivals(4, 1), minutes(5));
    const res = run(twin);
    // They arrive at 1, 2, 3, 4. The first finds the gate open.
    expect(arrivedAt(res, sink)).toEqual([1, 6, 11, 16]);
    // Waits of 0, 4, 8 and 12 minutes.
    expect(res.blocks.get(gate.id)!.WqObservedMin).toBeCloseTo(6);
    expect(res.piecesLost).toBe(0);
  });

  it('delays nobody when bundles come slower than the gate reopens', () => {
    const { twin, sink } = holdLine(arrivals(3, 5), minutes(2));
    expect(arrivedAt(run(twin), sink)).toEqual([5, 10, 15]);
  });

  it('draws the closed time from a distribution when one is set', () => {
    const { twin, sink } = holdLine(arrivals(3, 1), { cycleDist: { kind: 'det', value: 3 } });
    expect(arrivedAt(run(twin), sink)).toEqual([1, 4, 7]);
  });

  it('runs on the clock: line efficiency does not stretch the closed time', () => {
    const { twin, sink } = holdLine(arrivals(3, 1), minutes(5));
    twin.lines[0].efficiencyPct = 50;
    expect(arrivedAt(run(twin), sink)).toEqual([1, 6, 11]);
  });

  it('keeps bundles, rather than dropping them, while the next buffer is full', () => {
    const twin = emptyTwin('hold-full');
    const src = block(twin, 'Source', 'In', arrivals(6, 1));
    const gate = block(twin, 'Hold', 'Gate', minutes(1));
    const sew = block(twin, 'Service', 'Sew', { ...minutes(10), queueCapacity: 1 });
    const sink = block(twin, 'Sink', 'Out');
    chain(twin, src, gate, sew, sink);
    const res = run(twin);
    expect(arrivedAt(res, sew)).toEqual([1, 11, 21, 31, 41, 51]);
    expect(res.piecesLost).toBe(0);
    expect(res.totalProduced).toBe(6);
  });
});

describe('Wait', () => {
  function waitLine() {
    const twin = emptyTwin('wait');
    const src = block(twin, 'Source', 'In', arrivals(5, 1));
    const wait = block(twin, 'Wait', 'Park');
    const sink = block(twin, 'Sink', 'Out');
    chain(twin, src, wait, sink);
    return { twin, wait };
  }

  it('parks every bundle for the rest of the run', () => {
    const { twin, wait } = waitLine();
    const res = run(twin, 10);
    const obs = res.blocks.get(wait.id)!;
    expect(res.totalProduced).toBe(0);
    expect(obs.arrivals).toBe(5);
    expect(obs.finalQueueLen).toBe(5);
    // Parked since minutes 1..5 of a 10-minute run.
    expect(obs.areaLq).toBeCloseTo(9 + 8 + 7 + 6 + 5);
  });

  it('says so before and after the run', () => {
    const { twin, wait } = waitLine();
    const issue = validatePmlGraph(twin).find((i) => i.wsId === wait.id && i.level === 'warn');
    expect(issue?.message).toContain('nothing to release it');
    expect(run(twin, 10).warnings).toContain(issue!.message);
  });
});

describe('Seize and Release', () => {
  /** In → Take → Cure (untimed by operators) → Give → Out */
  function seizeLine(opts: { operators?: number; bundles?: number; release?: boolean } = {}) {
    const { operators = 1, bundles = 3, release = true } = opts;
    const twin = emptyTwin('seize');
    if (operators > 0) block(twin, 'ResourcePool', 'Operators', { capacity: operators });
    const src = block(twin, 'Source', 'In', arrivals(bundles, 1));
    const seize = block(twin, 'Seize', 'Take');
    const delay = block(twin, 'Delay', 'Cure', minutes(10));
    const sink = block(twin, 'Sink', 'Out');
    if (release) chain(twin, src, seize, delay, block(twin, 'Release', 'Give'), sink);
    else chain(twin, src, seize, delay, sink);
    return { twin, seize, delay, sink };
  }

  it('makes a bundle wait at the Seize until a Release returns an operator', () => {
    const { twin, seize, delay, sink } = seizeLine();
    const res = run(twin, 40);
    expect(arrivedAt(res, delay)).toEqual([1, 11, 21]);
    expect(arrivedAt(res, sink)).toEqual([11, 21, 31]);
    const obs = res.blocks.get(seize.id)!;
    expect(obs.WqObservedMin).toBeCloseTo((0 + 9 + 18) / 3);
    // One operator, away from the pool from minute 1 to minute 31 of 40.
    expect(obs.resourceBusyUnitMin).toBeCloseTo(30);
    expect(obs.poolUtilization).toBeCloseTo(0.75);
  });

  it('takes as many operators at once as the pool holds', () => {
    const { twin, delay } = seizeLine({ operators: 2 });
    expect(arrivedAt(run(twin), delay)).toEqual([1, 2, 11]);
  });

  it('competes with the Services on the same line for the same operators', () => {
    const twin = emptyTwin('shared');
    block(twin, 'ResourcePool', 'Operators', { capacity: 1 });
    const srcA = block(twin, 'Source', 'In A', arrivals(1, 1));
    const seize = block(twin, 'Seize', 'Take');
    const delay = block(twin, 'Delay', 'Cure', minutes(10));
    const release = block(twin, 'Release', 'Give');
    const sink = block(twin, 'Sink', 'Out A');
    chain(twin, srcA, seize, delay, release, sink);
    const srcB = block(twin, 'Source', 'In B', arrivals(1, 2));
    const sew = block(twin, 'Service', 'Sew', minutes(4));
    const sinkB = block(twin, 'Sink', 'Out B');
    chain(twin, srcB, sew, sinkB);
    const res = run(twin);
    expect(arrivedAt(res, sink)).toEqual([11]);
    expect(arrivedAt(res, sinkB)).toEqual([15]); // sewing starts at 11, not 2
  });

  /** In → Take → Sew 1 → Sew 2 → Give → Out: one operator over two stations. */
  function twoStationLine(operators: number, sew2: PmlBlockParams = {}) {
    const twin = emptyTwin('span');
    block(twin, 'ResourcePool', 'Operators', { capacity: operators });
    const src = block(twin, 'Source', 'In', arrivals(3, 1));
    const seize = block(twin, 'Seize', 'Take');
    const s1 = block(twin, 'Service', 'Sew 1', minutes(4));
    const s2 = block(twin, 'Service', 'Sew 2', { ...minutes(6), ...sew2 });
    const release = block(twin, 'Release', 'Give');
    const sink = block(twin, 'Sink', 'Out');
    chain(twin, src, seize, s1, s2, release, sink);
    return { twin, seize, s1, s2, sink };
  }

  it('has the operator it took work the stations before the Release', () => {
    const { twin, seize, s1, s2, sink } = twoStationLine(1);
    const res = run(twin, 40);
    // Asking the pool for a second operator would deadlock at Sew 1.
    expect(arrivedAt(res, sink)).toEqual([11, 21, 31]);
    // Those minutes are billed once, to the Seize.
    expect(res.blocks.get(seize.id)!.resourceBusyUnitMin).toBeCloseTo(30);
    expect(res.blocks.get(s1.id)!.resourceBusyUnitMin).toBeCloseTo(0);
    expect(res.blocks.get(s2.id)!.resourceBusyUnitMin).toBeCloseTo(0);
    expect(res.blocks.get(s2.id)!.busyMin).toBeCloseTo(18);
  });

  it('keeps every operator accounted for when a station is blocked by a full buffer', () => {
    const { twin, sink } = twoStationLine(2, { queueCapacity: 1 });
    // Sew 1 holds a finished bundle whenever Sew 2 is occupied; with two
    // operators the slower station paces the line at one per 6 minutes.
    expect(arrivedAt(run(twin), sink)).toEqual([11, 17, 23]);
  });

  it('lets a bundle with its own operator past one that is waiting for them', () => {
    const twin = emptyTwin('overtake');
    block(twin, 'ResourcePool', 'Operators', { capacity: 1 });
    const srcA = block(twin, 'Source', 'With operator', arrivals(1, 1));
    const seize = block(twin, 'Seize', 'Take');
    const delay = block(twin, 'Delay', 'Walk', minutes(2));
    const srcB = block(twin, 'Source', 'Without', arrivals(1, 2));
    const sew = block(twin, 'Service', 'Sew', minutes(5));
    const release = block(twin, 'Release', 'Give');
    const sink = block(twin, 'Sink', 'Out');
    chain(twin, srcA, seize, delay, sew, release, sink);
    wire(twin, srcB, sew);
    // B queues first (2), but the only operator arrives with A (3).
    expect(arrivedAt(run(twin), sink)).toEqual([8, 13]);
  });

  it('gives the operator back when the bundle leaves without a Release, and warns', () => {
    const { twin, seize, sink } = seizeLine({ release: false });
    expect(arrivedAt(run(twin), sink)).toEqual([11, 21, 31]);
    const messages = validatePmlGraph(twin).filter((i) => i.wsId === seize.id).map((i) => i.message);
    expect(messages.some((m) => m.includes('no Release after it'))).toBe(true);
  });

  it('gives the operator back when the bundle is dropped at an unwired port', () => {
    const twin = emptyTwin('dropped');
    block(twin, 'ResourcePool', 'Operators', { capacity: 1 });
    const src = block(twin, 'Source', 'In', arrivals(3, 1));
    const seize = block(twin, 'Seize', 'Take');
    const qc = block(twin, 'SelectOutput', 'QC', { passProb: 0 });
    const release = block(twin, 'Release', 'Give');
    chain(twin, src, seize, qc, release); // `fail` goes nowhere
    expect(run(twin).blocks.get(seize.id)!.produced).toBe(3);
  });

  it('passes bundles straight through, with a warning, when the line has no pool', () => {
    const { twin, seize, delay } = seizeLine({ operators: 0 });
    expect(arrivedAt(run(twin), delay)).toEqual([1, 2, 3]);
    const issue = validatePmlGraph(twin).find((i) => i.wsId === seize.id);
    expect(issue?.message).toContain('no ResourcePool');
  });

  it('waits at the Seize, without taking an operator, while the next buffer is full', () => {
    const twin = emptyTwin('seize-full');
    block(twin, 'ResourcePool', 'Operators', { capacity: 5 });
    const src = block(twin, 'Source', 'In', arrivals(3, 1));
    const seize = block(twin, 'Seize', 'Take');
    const sew = block(twin, 'Service', 'Sew', { ...minutes(10), queueCapacity: 1 });
    const release = block(twin, 'Release', 'Give');
    const sink = block(twin, 'Sink', 'Out');
    chain(twin, src, seize, sew, release, sink);
    const res = run(twin, 40);
    expect(arrivedAt(res, sew)).toEqual([1, 11, 21]);
    expect(res.blocks.get(seize.id)!.resourceBusyUnitMin).toBeCloseTo(30);
    expect(res.piecesLost).toBe(0);
  });

  it('carries operators through batching and gives all of them back', () => {
    const twin = emptyTwin('batch');
    block(twin, 'ResourcePool', 'Operators', { capacity: 2 });
    const src = block(twin, 'Source', 'In', arrivals(6, 1));
    const seize = block(twin, 'Seize', 'Take');
    const batch = block(twin, 'Batch', 'Bundle', { batchSize: 2 });
    const delay = block(twin, 'Delay', 'Cure', minutes(10));
    const release = block(twin, 'Release', 'Give');
    const sink = block(twin, 'Sink', 'Out');
    chain(twin, src, seize, batch, delay, release, sink);
    const res = run(twin);
    expect(arrivedAt(res, sink)).toEqual([12, 22, 32]);
    expect(res.totalProduced).toBe(6);
  });

  it('a Release passes on a bundle that is carrying nobody', () => {
    const twin = emptyTwin('bare-release');
    const src = block(twin, 'Source', 'In', arrivals(2, 1));
    const release = block(twin, 'Release', 'Give');
    const sink = block(twin, 'Sink', 'Out');
    chain(twin, src, release, sink);
    expect(arrivedAt(run(twin), sink)).toEqual([1, 2]);
  });

  it('frees the operator at the Release even when the bundle cannot move on yet', () => {
    const twin = emptyTwin('release-full');
    block(twin, 'ResourcePool', 'Operators', { capacity: 1 });
    const src = block(twin, 'Source', 'In', arrivals(3, 1));
    const seize = block(twin, 'Seize', 'Take');
    const delay = block(twin, 'Delay', 'Walk', minutes(2));
    const release = block(twin, 'Release', 'Give');
    const sew = block(twin, 'Service', 'Sew', { ...minutes(10), queueCapacity: 1 });
    sew.lineId = undefined; // off the line, so it does not use the line's operator
    const sink = block(twin, 'Sink', 'Out');
    chain(twin, src, seize, delay, release, sew, sink);
    const res = run(twin);
    expect(arrivedAt(res, release)).toEqual([3, 5, 7]); // operator turns round every 2
    expect(arrivedAt(res, sew)).toEqual([3, 13, 23]);
    expect(res.piecesLost).toBe(0);
  });

  it('counts only operator time after the warm-up', () => {
    const { twin, seize } = seizeLine();
    const res = run(twin, 40, { warmupMin: 16 });
    expect(res.blocks.get(seize.id)!.resourceBusyUnitMin).toBeCloseTo(15);
  });
});
