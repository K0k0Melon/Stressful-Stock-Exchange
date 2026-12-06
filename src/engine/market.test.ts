import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from './config';
import { nextPrice, nextPrices, priceChangePct, startingPrices } from './market';
import { createRng } from './rng';

const base = { price: 10, netDemand: 0, ruleDelta: 0, noise: 0 };

describe('nextPrice — demand', () => {
  it('leaves the price unchanged with no demand, rules or noise', () => {
    expect(nextPrice(base)).toBe(10);
  });

  it('raises the price on positive net demand (+2% per share)', () => {
    // 10 × (1 + 0.02 × 5) = 11
    expect(nextPrice({ ...base, netDemand: 5 })).toBe(11);
  });

  it('lowers the price on negative net demand', () => {
    // 10 × (1 − 0.02 × 5) = 9
    expect(nextPrice({ ...base, netDemand: -5 })).toBe(9);
  });

  it('adds rule deltas and noise on top of demand', () => {
    // 0.02×5 + 0.05 + 0.01 = 0.16 → 100 × 1.16 = 116
    expect(nextPrice({ price: 100, netDemand: 5, ruleDelta: 0.05, noise: 0.01 })).toBe(116);
  });
});

describe('nextPrice — clamp', () => {
  it('caps a daily rise at +40%', () => {
    expect(priceChangePct({ netDemand: 1000, ruleDelta: 0, noise: 0 })).toBe(0.4);
    expect(nextPrice({ ...base, price: 100, netDemand: 1000 })).toBe(140);
  });

  it('caps a daily fall at −40%', () => {
    expect(priceChangePct({ netDemand: -1000, ruleDelta: 0, noise: 0 })).toBe(-0.4);
    expect(nextPrice({ ...base, price: 100, netDemand: -1000 })).toBe(60);
  });

  it('clamps after rules are added, not before', () => {
    // demand 0.30 + rule 0.30 = 0.60 → clamped to 0.40
    expect(nextPrice({ price: 100, netDemand: 15, ruleDelta: 0.3, noise: 0 })).toBe(140);
  });
});

describe('nextPrice — rounding and floor', () => {
  it('always returns a whole number', () => {
    expect(Number.isInteger(nextPrice({ ...base, price: 7, netDemand: 3, noise: 0.013 }))).toBe(true);
  });

  it('never drops below 1 Seed', () => {
    expect(nextPrice({ ...base, price: 1, netDemand: -1000 })).toBe(1);
    expect(nextPrice({ ...base, price: 2, netDemand: -1000 })).toBe(1);
  });

  it('respects a custom floor', () => {
    expect(nextPrice({ ...base, price: 5, netDemand: -1000 }, { ...DEFAULT_CONFIG, minPrice: 4 })).toBe(4);
  });
});

describe('nextPrices — noise and determinism', () => {
  it('keeps noise within ±2% when there is no demand or rule', () => {
    const rng = createRng(42);
    for (let i = 0; i < 2000; i++) {
      const [p] = nextPrices([1000], [0], [0], rng);
      // ±2% of 1000, plus rounding
      expect(p).toBeGreaterThanOrEqual(980);
      expect(p).toBeLessThanOrEqual(1020);
    }
  });

  it('gives identical prices for the same seed', () => {
    const run = (seed: number) => {
      const rng = createRng(seed);
      let prices = [10, 12, 8, 15, 20];
      const path: number[][] = [prices];
      for (let d = 0; d < 10; d++) {
        prices = nextPrices(prices, [3, -2, 0, 5, -1], [0, 0.05, 0, 0, -0.1], rng);
        path.push(prices);
      }
      return path;
    };
    expect(run(1234)).toEqual(run(1234));
    expect(run(1234)).not.toEqual(run(9999));
  });

  it('treats missing demand/rule entries as zero', () => {
    const rng = createRng(1);
    const prices = nextPrices([10, 10], [], [], rng, { ...DEFAULT_CONFIG, noisePct: 0 });
    expect(prices).toEqual([10, 10]);
  });
});

describe('startingPrices', () => {
  it('draws whole prices from 5 to 20, deterministically', () => {
    const a = startingPrices(5, createRng(7));
    expect(a).toEqual(startingPrices(5, createRng(7)));
    for (const p of a) {
      expect(Number.isInteger(p)).toBe(true);
      expect(p).toBeGreaterThanOrEqual(5);
      expect(p).toBeLessThanOrEqual(20);
    }
  });
});
