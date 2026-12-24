/**
 * Turns elapsed wall time into playback frames.
 *
 * The accumulator is fractional on purpose. Rounding each tick up to a whole
 * frame made the default speed advance ~5 frames/sec instead of 1, because
 * each 200 ms tick contributed 0.2 sim-minutes and then rounded up to 1.
 *
 * It also has to notice when something else moved the clock. RESTART rewinds
 * the shared frame while playback keeps running; an accumulator that only ever
 * added to itself carried on from the old position on the next tick.
 */
export interface PlaybackClock {
  /** Advance by `delta` frames from the store's current `frame`; returns the
   *  whole frame to show, capped at `maxFrame`. */
  tick: (frame: number, delta: number, maxFrame: number) => number;
}

export function createPlaybackClock(startFrame: number): PlaybackClock {
  let accum = startFrame;
  let shown = startFrame;
  return {
    tick: (frame, delta, maxFrame) => {
      if (frame !== shown) accum = frame;
      accum += delta;
      shown = Math.min(maxFrame, Math.floor(accum));
      return shown;
    },
  };
}
