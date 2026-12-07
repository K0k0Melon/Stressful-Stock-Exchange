import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../config';
import { createRng } from '../rng';
import { emptyWallet, executeOrder } from '../trading';
import { PLAYER_ID, type DayRecord, type Order, type Wallet } from '../types';
import { CHARACTERS } from './characters';
import { buySize } from './helpers';
import { NPC_STRATEGIES, strategyById } from './registry';
import { bargainHunter } from './strategies/bargainHunter';
import { chaser } from './strategies/chaser';
import { copycat } from './strategies/copycat';
import { loyalist } from './strategies/loyalist';
import { profitTaker } from './strategies/profitTaker';
import type { MarketView } from './types';

/** View from hand-written price rows (each row is one fruit's history up to today). */
const view = (prices: number[][], log: DayRecord[] = []): MarketView => ({
  day: prices[0]!.length,
  fruitCount: prices.length,
  prices,
  log,
  config: DEFAULT_CONFIG,
});
const flat = (n: number, p = 10) => Array.from({ length: n }, () => p);
const cash = (seeds: number): Wallet => emptyWallet(seeds, 5);
const buy = (slot: number, quantity: number): Order => ({ side: 'buy', slot, quantity });
const sell = (slot: number, quantity: number): Order => ({ side: 'sell', slot, quantity });

describe('buy sizing', () => {
  it('spends 30% of Seeds, rounded down to whole shares', () => {
    // 30% of 100 = 30 → 3 shares at 10
    expect(buySize(view([[10], [10], [10], [10], [10]]), cash(100), 0)).toBe(3);
    // 30% of 100 = 30 → 2 shares at 12
    expect(buySize(view([[12], [10], [10], [10], [10]]), cash(100), 0)).toBe(2);
  });

  it('buys 1 share when 30% is not enough but one is affordable', () => {
    expect(buySize(view([[15], [10], [10], [10], [10]]), cash(20), 0)).toBe(1);
  });

  it('buys nothing when not even one share is affordable', () => {
    expect(buySize(view([[15], [10], [10], [10], [10]]), cash(14), 0)).toBe(0);
  });
});

describe('Chaser', () => {
  it('does nothing on Day 1', () => {
    expect(chaser.decide(view([[10], [10], [10], [10], [10]]), cash(100), {})).toEqual([]);
  });

  it('buys the fruit that rose the most yesterday', () => {
    const v = view([[10, 11], [10, 13], [10, 9], [10, 12], [10, 10]]);
    expect(chaser.decide(v, cash(100), {})).toEqual([buy(1, 2)]); // +30%, 30 Seeds / 13 = 2
  });

  it('breaks ties with the lowest slot', () => {
    const v = view([[10, 10], [10, 12], [10, 9], [10, 12], [10, 10]]);
    expect(chaser.decide(v, cash(100), {})[0]!.slot).toBe(1);
  });

  it('sits out when nothing rose', () => {
    expect(chaser.decide(view([[10, 10], [10, 9], flat(2), flat(2), flat(2)]), cash(100), {})).toEqual([]);
  });

  it('measures the move into today, not earlier days', () => {
    const v = view([[10, 20, 20], [10, 10, 11], flat(3), flat(3), flat(3)]);
    expect(chaser.decide(v, cash(100), {})[0]!.slot).toBe(1);
  });
});

describe('Bargain Hunter', () => {
  it('does nothing on Day 1', () => {
    expect(bargainHunter.decide(view([[10], [10], [10], [10], [10]]), cash(100), {})).toEqual([]);
  });

  it('buys the fruit that fell the most yesterday', () => {
    const v = view([[10, 11], [10, 13], [10, 7], [10, 8], [10, 10]]);
    expect(bargainHunter.decide(v, cash(100), {})).toEqual([buy(2, 4)]); // −30%, 30 / 7 = 4
  });

  it('breaks ties with the lowest slot', () => {
    const v = view([[10, 10], [10, 8], [10, 12], [10, 8], [10, 10]]);
    expect(bargainHunter.decide(v, cash(100), {})[0]!.slot).toBe(1);
  });

  it('sits out when nothing fell', () => {
    expect(bargainHunter.decide(view([[10, 11], flat(2), flat(2), flat(2), flat(2)]), cash(100), {})).toEqual([]);
  });
});

describe('Loyalist', () => {
  it('picks one of the game\'s fruits as its favourite', () => {
    const p = loyalist.setup(createRng(3), [0, 1, 2, 3, 4]);
    expect([0, 1, 2, 3, 4]).toContain(p.slot);
  });

  it('buys its favourite every day, including Day 1 and after a fall', () => {
    expect(loyalist.decide(view([[10], [10], [10], [10], [10]]), cash(100), { slot: 3 })).toEqual([buy(3, 3)]);
    expect(loyalist.decide(view([flat(3), flat(3), flat(3), [10, 8, 5], flat(3)]), cash(100), { slot: 3 })).toEqual([buy(3, 6)]);
  });

  it('never sells, even when it owns shares', () => {
    const w = executeOrder(cash(100), buy(3, 5), [10, 10, 10, 10, 10]);
    const orders = loyalist.decide(view([flat(2), flat(2), flat(2), [10, 30], flat(2)]), w, { slot: 3 });
    expect(orders.every((o) => o.side === 'buy')).toBe(true);
  });
});

describe('Copycat', () => {
  const day1: DayRecord = {
    day: 1,
    prices: [10, 10, 10, 10, 10],
    netDemand: [2, 0, 0, 0, 0],
    trades: [
      { traderId: PLAYER_ID, executed: [buy(0, 2), buy(4, 1)], rejected: [{ order: buy(1, 99), reason: 'x' }] },
      { traderId: 'someone', executed: [buy(2, 5)], rejected: [] },
    ],
  };

  it('does nothing on Day 1', () => {
    expect(copycat.decide(view([[10], [10], [10], [10], [10]]), cash(100), {})).toEqual([]);
  });

  it("repeats only the player's executed orders from yesterday", () => {
    expect(copycat.decide(view([flat(2), flat(2), flat(2), flat(2), flat(2)], [day1]), cash(100), {})).toEqual([
      buy(0, 2),
      buy(4, 1),
    ]);
  });

  it('copies nothing when the player did not trade', () => {
    const quiet: DayRecord = { ...day1, trades: [{ traderId: PLAYER_ID, executed: [], rejected: [] }] };
    expect(copycat.decide(view([flat(2), flat(2), flat(2), flat(2), flat(2)], [quiet]), cash(100), {})).toEqual([]);
  });
});

describe('Profit Taker', () => {
  const holding = (slot: number, shares: number, paid: number) =>
    executeOrder(cash(100), buy(slot, shares), [paid, paid, paid, paid, paid]);

  it('buys the cheapest fruit when it owns nothing', () => {
    expect(profitTaker.decide(view([[12], [9], [7], [7], [15]]), cash(100), {})).toEqual([buy(2, 4)]);
  });

  it('holds a fruit that is up less than 20%', () => {
    const w = holding(0, 5, 10); // paid 10
    expect(profitTaker.decide(view([[10, 11], flat(2), flat(2), flat(2), flat(2)]), w, {})).toEqual([]);
  });

  it('sells all of a fruit at 20% or more above what it paid, then rebuys the cheapest', () => {
    const w = holding(0, 5, 10); // 50 Seeds left, 5 shares at 10
    const v = view([[10, 12], [10, 10], [10, 6], [10, 10], [10, 10]]);
    // sell 5 @ 12 = 60 → 110 Seeds; 30% of 110 = 33 → 5 shares of the 6-Seed fruit
    expect(profitTaker.decide(v, w, {})).toEqual([sell(0, 5), buy(2, 5)]);
  });
});

describe('registry and cast', () => {
  it('has unique strategy ids and every strategy can be found', () => {
    const ids = NPC_STRATEGIES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(strategyById(id).id).toBe(id);
    expect(() => strategyById('nope')).toThrow();
  });

  it('has 11 characters with unique ids, one per sprite frame', () => {
    expect(CHARACTERS).toHaveLength(11);
    expect(new Set(CHARACTERS.map((c) => c.id)).size).toBe(11);
    expect(CHARACTERS.map((c) => c.frame)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('every strategy has a plain-language description for the reveal', () => {
    for (const s of NPC_STRATEGIES) {
      const params = s.setup(createRng(1), [0, 1, 2, 3, 4]);
      expect(s.describe(params, (slot) => `Fruit${slot}`).length).toBeGreaterThan(10);
      expect(JSON.parse(JSON.stringify(params))).toEqual(params);
    }
  });

  it('decide is deterministic: same inputs, same orders', () => {
    const v = view([[10, 12], [10, 9], [10, 11], [10, 10], [10, 13]]);
    for (const s of NPC_STRATEGIES) {
      const params = s.setup(createRng(5), [0, 1, 2, 3, 4]);
      expect(s.decide(v, cash(100), params)).toEqual(s.decide(v, cash(100), params));
    }
  });
});
