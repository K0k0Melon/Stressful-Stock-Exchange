import { describe, expect, it } from 'vitest';
import { FRUIT_POOL } from './fruits';
import { emptyWallet } from './trading';
import { currentPrices, leaderboard, liquidate, newGame, playerWon, resolveDay } from './game';
import { PLAYER_ID, type GameState, type Order } from './types';

const buy = (slot: number, quantity: number): Order => ({ side: 'buy', slot, quantity });
const sell = (slot: number, quantity: number): Order => ({ side: 'sell', slot, quantity });

/** No noise and flat starting prices, so every number can be worked out by hand. */
const quietGame = () =>
  newGame({ seed: 1, config: { noisePct: 0 }, startingPrices: [10, 10, 10, 10, 10], npcStrategies: [] });

const player = (s: GameState) => s.traders.find((t) => t.id === PLAYER_ID)!;

function playDays(state: GameState, script: Order[][]): GameState {
  let s = state;
  for (let d = 0; d < s.config.days; d++) s = resolveDay(s, script[d] ?? []);
  return s;
}

describe('newGame', () => {
  it('starts on Day 1 with 100 Seeds, no shares and prices from 5 to 20', () => {
    const s = newGame({ seed: 42 });
    expect(s.day).toBe(1);
    expect(s.phase).toBe('trading');
    expect(s.fruits.map((f) => f.slot)).toEqual([0, 1, 2, 3, 4]);
    expect(player(s).wallet).toEqual(emptyWallet(100, 5));
    for (const p of currentPrices(s)) {
      expect(p).toBeGreaterThanOrEqual(5);
      expect(p).toBeLessThanOrEqual(20);
    }
  });

  it('draws 5 different fruits from the pool', () => {
    const ids = newGame({ seed: 42 }).fruits.map((f) => f.id);
    expect(new Set(ids).size).toBe(5);
    for (const id of ids) expect(FRUIT_POOL.some((f) => f.id === id)).toBe(true);
  });

  it('varies the fruit line-up between seeds', () => {
    const lineups = new Set(
      Array.from({ length: 20 }, (_, seed) => newGame({ seed }).fruits.map((f) => f.id).join()),
    );
    expect(lineups.size).toBeGreaterThan(1);
  });

  it('can be given a fixed line-up', () => {
    const s = newGame({ seed: 1, fruits: FRUIT_POOL.slice(0, 5) });
    expect(s.fruits.map((f) => f.id)).toEqual(['banana', 'coconut', 'cranberry', 'lemon', 'mango']);
  });

  it('is deterministic for a fixed seed', () => {
    expect(newGame({ seed: 42 })).toEqual(newGame({ seed: 42 }));
  });

  it('produces plain, JSON-safe state', () => {
    const s = newGame({ seed: 42 });
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
  });
});

describe('resolveDay', () => {
  it('runs trades at today\'s price and moves tomorrow\'s price with demand', () => {
    const s = resolveDay(quietGame(), [buy(0, 5)]);
    expect(s.day).toBe(2);
    expect(player(s).wallet.seeds).toBe(50);
    // +5 net × 2% = +10% → 11
    expect(currentPrices(s)).toEqual([11, 10, 10, 10, 10]);
    expect(s.log[0]).toMatchObject({ day: 1, prices: [10, 10, 10, 10, 10], netDemand: [5, 0, 0, 0, 0] });
  });

  it('skips invalid orders and records why', () => {
    const s = resolveDay(quietGame(), [buy(0, 11), sell(1, 1), buy(2, 1.5), buy(3, 2)]);
    const log = s.log[0]!.trades.find((t) => t.traderId === PLAYER_ID)!;
    expect(log.executed).toEqual([buy(3, 2)]);
    expect(log.rejected.map((r) => r.reason)).toEqual([
      expect.stringMatching(/Not enough Seeds/),
      expect.stringMatching(/Not enough shares/),
      expect.stringMatching(/whole number/),
    ]);
    expect(player(s).wallet.seeds).toBe(80);
  });

  it('does not change the state it was given', () => {
    const s = quietGame();
    const copy = structuredClone(s);
    resolveDay(s, [buy(0, 5)]);
    expect(s).toEqual(copy);
  });

  it('refuses to run once the game is over', () => {
    const s = playDays(quietGame(), []);
    expect(() => resolveDay(s, [])).toThrow(/over/);
  });
});

describe('a full 10-day game', () => {
  it('ends with an exact, hand-checked Seed count', () => {
    const s = playDays(quietGame(), [
      [buy(0, 5)], //            Day 1: 5 Apple @10 → 50 Seeds. Apple → 11
      [sell(0, 5), buy(1, 5)], // Day 2: sell @11 → 105, buy 5 Banana @10 → 55. Apple → 10, Banana → 11
    ]); //                       Days 3–10: nothing happens, prices hold
    expect(s.phase).toBe('over');
    expect(s.day).toBe(10);
    expect(s.log).toHaveLength(10);
    expect(s.prices.every((h) => h.length === 11)).toBe(true);
    expect(currentPrices(s)).toEqual([10, 11, 10, 10, 10]);
    // 55 Seeds + 5 Banana × 11 closing price
    expect(liquidate(s)[PLAYER_ID]).toBe(110);
    expect(playerWon(s)).toBe(true);
  });

  it('day 10 trades move the closing price used for liquidation', () => {
    const s = playDays(quietGame(), [[], [], [], [], [], [], [], [], [], [buy(4, 10)]]);
    // 10 Mango @10 → 0 Seeds; +10 net × 2% → closing 12
    expect(liquidate(s)[PLAYER_ID]).toBe(120);
  });

  it('is fully deterministic with noise under a fixed seed', () => {
    const script = [[buy(0, 3), buy(2, 2)], [], [sell(0, 3)], [buy(4, 4)]];
    const a = playDays(newGame({ seed: 2024 }), script);
    const b = playDays(newGame({ seed: 2024 }), script);
    expect(a).toEqual(b);
    expect(liquidate(a)).toEqual(liquidate(b));
  });
});

describe('leaderboard', () => {
  const withRivals = (seeds: number[]): GameState => {
    const s = quietGame();
    return {
      ...s,
      traders: [
        ...s.traders,
        ...seeds.map((n, i) => ({
          id: `npc${i}`,
          name: `NPC ${i}`,
          isPlayer: false,
          wallet: emptyWallet(n, 5),
        })),
      ],
    };
  };

  it('ranks by Seeds, highest first, with shared ranks for ties', () => {
    const board = leaderboard(withRivals([150, 100, 80]));
    expect(board.map((e) => [e.traderId, e.seeds, e.rank])).toEqual([
      ['npc0', 150, 1],
      [PLAYER_ID, 100, 2],
      ['npc1', 100, 2],
      ['npc2', 80, 4],
    ]);
  });

  it('counts a tie for first as a player win', () => {
    const s = playDays(withRivals([100]), []);
    expect(leaderboard(s).filter((e) => e.rank === 1)).toHaveLength(2);
    expect(playerWon(s)).toBe(true);
  });

  it('is a loss when an NPC finishes ahead', () => {
    expect(playerWon(playDays(withRivals([101]), []))).toBe(false);
  });
});
