/**
 * The single wall-clock loop that drives simulation playback.
 *
 * Headless, and mounted ONCE in `App.tsx` inside the shell but OUTSIDE
 * `<Routes>`. That placement is the whole point: because the driver lives
 * above the router, playback survives navigation. Start a run on the Sim
 * screen, walk to Reports, and the clock is still ticking on the same engine
 * at the same frame — the behaviour the pivot is asking for, and impossible
 * while each page owned its own loop and unmounted it on the way out.
 */

import { useEffect } from 'react';
import { useProject } from '../store/project';
import { createPlaybackClock } from './playback-clock';
import { useSimSession, selectMaxFrame } from './useSimSession';

/** Wall-clock tick for real-time playback. */
const TICK_MS = 200;

export function SimSessionDriver(): null {
  const playing = useSimSession((s) => s.playing);
  const maxFrame = useSimSession(selectMaxFrame);
  const realTimeScale = useProject((s) => s.time.realTimeScale);
  const speed = useSimSession((s) => s.speed);

  useEffect(() => {
    if (!playing || maxFrame === 0) return;
    const { setFrame, setPlaying } = useSimSession.getState();

    // Advance `effectiveScale × dt` sim-minutes per real second.
    // With realTimeScale = 1 and speed = 1 that is exactly one sim-minute per
    // wall-second, since samples are taken at 1-minute cadence.
    //
    // The frame is read from the store on every tick rather than subscribed to:
    // a subscription would tear down and rebuild the interval each time.
    const clock = createPlaybackClock(useSimSession.getState().frame);
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      const effectiveScale = Math.max(0, realTimeScale) * Math.max(0, speed);
      const frame = useSimSession.getState().frame;
      const next = clock.tick(frame, dt * effectiveScale, maxFrame);
      if (next === frame) return;
      setFrame(next);
      if (next >= maxFrame) setPlaying(false);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [playing, maxFrame, realTimeScale, speed]);

  return null;
}
