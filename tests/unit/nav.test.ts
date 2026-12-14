import { describe, expect, it } from 'vitest';
import { NavGrid } from '../../src/world/nav';

describe('NavGrid', () => {
  it('đi vòng qua tường', () => {
    const g = new NavGrid(40, 1);
    g.rect(0, 0, 2, 30); // tường dọc
    const p = g.findPath(-10, 0, 10, 0)!;
    expect(p).not.toBeNull();
    for (let i = 0; i < p.length; i++) {
      const a = i ? p[i - 1] : [-10, 0];
      expect(g.lineFree(a[0], a[1], p[i][0], p[i][1])).toBe(true);
    }
    expect(p.at(-1)).toEqual([10, 0]);
  });
  it('đích nằm trong vật cản → ô trống gần nhất', () => {
    const g = new NavGrid(40, 1);
    g.circle(5, 5, 3);
    const p = g.findPath(-10, -10, 5, 5)!;
    expect(g.blocked(p.at(-1)![0], p.at(-1)![1])).toBe(false);
  });
});
