import { beforeEach, describe, it, expect } from 'vitest';
import { buildStarterLine } from '../domain/starter-line';
import { selectActiveTwin, useTwin } from './twin';

const positions = () =>
  selectActiveTwin(useTwin.getState()).workstations.map((w) => ({ ...w.position }));

describe('moveWorkstations', () => {
  beforeEach(() => {
    useTwin.getState().loadCanonical(buildStarterLine());
  });

  it('moves a group as one undo step', () => {
    const before = positions();
    const [a, b] = selectActiveTwin(useTwin.getState()).workstations;
    useTwin.getState().moveWorkstations(
      [a, b].map((w) => ({ wsId: w.id, position: { x: w.position.x + 3, y: w.position.y + 2 } })),
    );
    expect(positions()[0]).toEqual({ x: before[0].x + 3, y: before[0].y + 2 });
    expect(positions()[1]).toEqual({ x: before[1].x + 3, y: before[1].y + 2 });
    expect(positions().slice(2)).toEqual(before.slice(2));
    expect(useTwin.getState().past).toHaveLength(1);

    useTwin.getState().undo();
    expect(positions()).toEqual(before);
  });

  it('writes no history when nothing moved', () => {
    const [a] = selectActiveTwin(useTwin.getState()).workstations;
    useTwin.getState().moveWorkstations([{ wsId: a.id, position: { ...a.position } }]);
    expect(useTwin.getState().past).toHaveLength(0);
  });
});
