import { beforeEach, describe, it, expect } from 'vitest';
import { buildStarterLine } from '../domain/starter-line';
import { GARMENT_TEMPLATES } from '../domain/garments';
import { buildSimSpec } from './sim-spec';
import { useSimSession } from './useSimSession';

const sim = () => useSimSession.getState();
const twin = buildStarterLine();
const base = buildSimSpec({
  twin,
  scope: { kind: 'factory' },
  garmentsById: GARMENT_TEMPLATES,
  defaultGarmentId: 'tshirt',
  durationMin: 60,
  seed: 42,
  warmupMin: 0,
});
// Two surfaces that disagree about flow recording run separate sessions over
// the same factory, as Run and Statistics do when there are several lines.
const floor = { ...base, recordFlow: true };
const analysis = { ...base, recordFlow: false };

describe('sessions share one clock', () => {
  beforeEach(() => {
    useSimSession.setState({ sessions: {}, frame: 0, playing: false });
  });

  it('moves the floor along when an analysis run parks the clock at the end', () => {
    const floorKey = sim().ensure(floor, { parkAt: 'start' });
    expect(sim().sessions[floorKey].runs[0].state.time).toBe(0);

    sim().ensure(analysis);
    expect(sim().frame).toBe(60);
    expect(sim().sessions[floorKey].runs[0].state.time).toBe(60);
  });

  it('leaves the clock alone when a run has just started playing', () => {
    sim().ensure(floor, { parkAt: 'start' });
    sim().setPlaying(true);
    sim().ensure(analysis);
    expect(sim().frame).toBe(0);
  });

  it('replays from the start when PLAY is pressed on a finished shift', () => {
    const key = sim().ensure(floor);
    expect(sim().frame).toBe(60);
    sim().setPlaying(true);
    expect(sim().frame).toBe(0);
    expect(sim().sessions[key].runs[0].state.time).toBe(0);
  });

  it('resumes where it was when PLAY is pressed mid-shift', () => {
    sim().ensure(floor);
    sim().setFrame(20);
    sim().setPlaying(true);
    expect(sim().frame).toBe(20);
  });
});
