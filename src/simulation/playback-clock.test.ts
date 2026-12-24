import { describe, it, expect } from 'vitest';
import { createPlaybackClock } from './playback-clock';

describe('playback clock', () => {
  it('accumulates fractions of a frame instead of rounding each tick up', () => {
    const clock = createPlaybackClock(0);
    let frame = 0;
    for (let i = 0; i < 4; i++) frame = clock.tick(frame, 0.25, 480);
    expect(frame).toBe(1);
  });

  it('carries on from a rewind that happened while playing', () => {
    const clock = createPlaybackClock(0);
    expect(clock.tick(0, 120, 480)).toBe(120);
    // RESTART put the shared frame back to 0 between two ticks.
    expect(clock.tick(0, 2, 480)).toBe(2);
  });

  it('stops at the end of the run', () => {
    expect(createPlaybackClock(478).tick(478, 10, 480)).toBe(480);
  });
});
