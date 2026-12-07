import { describe, expect, it } from 'vitest';
import { dodge, monotoneSegments, niceTicks, pointAt, vinePath, type Pt } from './vine';

const sampleY = (points: Pt[]) =>
  monotoneSegments(points).flatMap((s) => Array.from({ length: 21 }, (_, k) => pointAt(s, k / 20)[1]));

describe('monotone vine curve', () => {
  const zigzag: Pt[] = [[0, 50], [10, 20], [20, 80], [30, 80], [40, 10], [50, 60]];

  it('passes exactly through every price point', () => {
    const segs = monotoneSegments(zigzag);
    segs.forEach((s, i) => {
      expect(pointAt(s, 0)).toEqual(zigzag[i]);
      expect(pointAt(s, 1)[0]).toBeCloseTo(zigzag[i + 1]![0]);
      expect(pointAt(s, 1)[1]).toBeCloseTo(zigzag[i + 1]![1]);
    });
  });

  it('never bulges beyond the two prices it joins (no misleading peaks)', () => {
    const segs = monotoneSegments(zigzag);
    for (const s of segs) {
      const lo = Math.min(s.p0[1], s.p1[1]) - 1e-9;
      const hi = Math.max(s.p0[1], s.p1[1]) + 1e-9;
      for (let k = 0; k <= 20; k++) {
        const y = pointAt(s, k / 20)[1];
        expect(y).toBeGreaterThanOrEqual(lo);
        expect(y).toBeLessThanOrEqual(hi);
      }
    }
  });

  it('stays perfectly flat when the price does not move', () => {
    for (const y of sampleY([[0, 40], [10, 40], [20, 40]])) expect(y).toBeCloseTo(40, 9);
  });

  it('draws a path for one point and for none', () => {
    expect(vinePath([])).toBe('');
    expect(vinePath([[5, 5]])).toBe('M5.0,5.0');
    expect(vinePath([[0, 0], [10, 10]])).toMatch(/^M0\.0,0\.0 C/);
  });
});

describe('dodge', () => {
  it('leaves labels alone when they already have room', () => {
    expect(dodge([10, 50, 90], 20, 0, 100)).toEqual([10, 50, 90]);
  });

  it('spreads overlapping labels to the minimum gap, keeping their order', () => {
    const out = dodge([50, 50, 52], 20, 0, 200);
    const sorted = [...out].sort((a, b) => a - b);
    expect(sorted[1]! - sorted[0]!).toBeGreaterThanOrEqual(20);
    expect(sorted[2]! - sorted[1]!).toBeGreaterThanOrEqual(20);
    expect(out[0]).toBeLessThanOrEqual(out[2]!);
  });

  it('keeps labels inside the bounds', () => {
    const out = dodge([95, 98, 99], 20, 0, 100);
    for (const y of out) {
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(100);
    }
  });
});

describe('chart axis ticks', () => {
  it('zooms to the prices seen instead of starting at 0', () => {
    const t = niceTicks(9, 21);
    expect(t[0]).toBeGreaterThan(0);
    expect(t[0]).toBeLessThanOrEqual(9);
    expect(t[t.length - 1]).toBeGreaterThanOrEqual(21);
  });

  it('keeps at least an 8-Seed span so flat prices stay flat-looking', () => {
    const t = niceTicks(12, 12);
    expect(t[t.length - 1]! - t[0]!).toBeGreaterThanOrEqual(8);
  });

  it('never goes below 0', () => {
    expect(niceTicks(1, 3)[0]).toBe(0);
  });
});
