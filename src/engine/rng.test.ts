import { describe, expect, it } from 'vitest';
import { createRng } from './rng';

describe('createRng', () => {
  it('produces the same sequence for the same seed', () => {
    const a = createRng(99);
    const b = createRng(99);
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next());
  });

  it('produces different sequences for different seeds', () => {
    const a = createRng(1);
    const b = createRng(2);
    const seqA = Array.from({ length: 10 }, () => a.next());
    const seqB = Array.from({ length: 10 }, () => b.next());
    expect(seqA).not.toEqual(seqB);
  });

  it('keeps next() in [0, 1)', () => {
    const rng = createRng(3);
    for (let i = 0; i < 10000; i++) {
      const v = rng.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('int() is inclusive at both ends and hits every value', () => {
    const rng = createRng(4);
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const v = rng.int(5, 20);
      expect(v).toBeGreaterThanOrEqual(5);
      expect(v).toBeLessThanOrEqual(20);
      seen.add(v);
    }
    expect(seen.size).toBe(16);
  });

  it('int() rejects bad ranges', () => {
    expect(() => createRng(1).int(5, 4)).toThrow(RangeError);
  });

  it('shuffle() keeps every item and does not mutate the input', () => {
    const input = [0, 1, 2, 3, 4];
    const out = createRng(5).shuffle(input);
    expect(input).toEqual([0, 1, 2, 3, 4]);
    expect([...out].sort()).toEqual(input);
  });

  it('getState() lets a new generator continue the same sequence', () => {
    const a = createRng(77);
    a.next();
    a.next();
    const b = createRng(a.getState());
    for (let i = 0; i < 20; i++) expect(b.next()).toBe(a.next());
  });

  it('pick() throws on an empty array', () => {
    expect(() => createRng(1).pick([])).toThrow(RangeError);
  });
});
