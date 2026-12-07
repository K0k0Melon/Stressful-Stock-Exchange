import { describe, expect, it } from 'vitest';
import { createRng } from '../rng';
import { currentPrices, leaderboard, newGame, resolveDay } from '../game';
import { NPC_STRATEGIES } from './registry';
import { PLAYER_ID, type GameState, type Order } from '../types';

/** A player who places random (sometimes impossible) orders, to stress the NPCs. */
function randomOrders(seed: number): Order[] {
  const rng = createRng(seed);
  return Array.from({ length: rng.int(0, 3) }, () => ({
    side: rng.pick(['buy', 'sell'] as const),
    slot: rng.int(0, 4),
    quantity: rng.int(1, 8),
  }));
}

function playOut(seed: number): GameState[] {
  let s = newGame({ seed });
  const states = [s];
  while (s.phase !== 'over') {
    s = resolveDay(s, randomOrders(seed * 31 + s.day));
    states.push(s);
  }
  return states;
}

describe('NPCs in a game', () => {
  it('seats 4–5 NPCs with distinct strategies and distinct characters', () => {
    for (let seed = 0; seed < 40; seed++) {
      const s = newGame({ seed });
      expect(s.npcs.length).toBeGreaterThanOrEqual(4);
      expect(s.npcs.length).toBeLessThanOrEqual(5);
      expect(new Set(s.npcs.map((n) => n.strategyId)).size).toBe(s.npcs.length);
      expect(new Set(s.npcs.map((n) => n.traderId)).size).toBe(s.npcs.length);
      expect(s.traders.filter((t) => !t.isPlayer).map((t) => t.id)).toEqual(s.npcs.map((n) => n.traderId));
    }
  });

  it('pairs characters with strategies differently from game to game', () => {
    const pairings = new Set(
      Array.from({ length: 30 }, (_, seed) =>
        newGame({ seed }).npcs.map((n) => `${n.traderId}:${n.strategyId}`).join(),
      ),
    );
    expect(pairings.size).toBeGreaterThan(20);
  });

  it('can seat an exact set of strategies, or none', () => {
    expect(newGame({ seed: 1, npcStrategies: ['loyalist', 'chaser'] }).npcs.map((n) => n.strategyId)).toEqual([
      'loyalist',
      'chaser',
    ]);
    expect(newGame({ seed: 1, npcStrategies: [] }).traders).toHaveLength(1);
  });

  it('never overspends, shorts, or has an order rejected, across many full games', () => {
    for (let seed = 1; seed <= 60; seed++) {
      for (const s of playOut(seed)) {
        for (const t of s.traders) {
          expect(t.wallet.seeds).toBeGreaterThanOrEqual(0);
          expect(Number.isInteger(t.wallet.seeds)).toBe(true);
          for (const h of t.wallet.holdings) {
            expect(h.shares).toBeGreaterThanOrEqual(0);
            expect(Number.isInteger(h.shares)).toBe(true);
          }
        }
        for (const day of s.log) {
          for (const t of day.trades) if (t.traderId !== PLAYER_ID) expect(t.rejected).toEqual([]);
        }
      }
    }
  });

  it('NPC trades move prices', () => {
    // A Loyalist alone, no noise: its Day 1 buy must lift its fruit's price.
    const s0 = newGame({ seed: 4, npcStrategies: ['loyalist'], config: { noisePct: 0 }, startingPrices: [10, 10, 10, 10, 10] });
    const slot = (s0.npcs[0]!.params as { slot: number }).slot;
    const s1 = resolveDay(s0, []);
    expect(s1.log[0]!.netDemand[slot]).toBe(3);
    expect(currentPrices(s1)[slot]).toBe(11); // +3 × 2% = +6% → 10.6 → 11
  });

  it("NPCs never see the player's orders for the same day", () => {
    const s0 = newGame({ seed: 9, npcStrategies: ['copycat'], startingPrices: [10, 10, 10, 10, 10] });
    const s1 = resolveDay(s0, [{ side: 'buy', slot: 2, quantity: 4 }]);
    const copyOnDay1 = s1.log[0]!.trades.find((t) => t.traderId !== PLAYER_ID)!;
    expect(copyOnDay1.executed).toEqual([]); // nothing to copy yet
    const s2 = resolveDay(s1, []);
    const copyOnDay2 = s2.log[1]!.trades.find((t) => t.traderId !== PLAYER_ID)!;
    expect(copyOnDay2.executed).toEqual([{ side: 'buy', slot: 2, quantity: 4 }]);
  });

  it('puts every NPC on the final leaderboard', () => {
    const end = playOut(7).at(-1)!;
    expect(leaderboard(end)).toHaveLength(end.traders.length);
  });

  it('is fully deterministic with NPCs under a fixed seed', () => {
    expect(playOut(12).at(-1)).toEqual(playOut(12).at(-1));
  });

  it('keeps state plain JSON with NPC params inside', () => {
    const s = playOut(3).at(-1)!;
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
  });

  it('draws every strategy at some point', () => {
    const seen = new Set(Array.from({ length: 40 }, (_, seed) => newGame({ seed }).npcs.map((n) => n.strategyId)).flat());
    expect(seen.size).toBe(NPC_STRATEGIES.length);
  });
});
