/** NPC strategy interface (GAME_SPEC §7). */
import type { GameConfig } from '../config';
import type { Rng } from '../rng';
import type { DayRecord, FruitSlot, Order, PriceHistory, Wallet } from '../types';

/**
 * What an NPC can see when it decides, at the start of day `day`:
 * prices up to and including today's, and every trade up to yesterday.
 * It never sees anyone's orders for today.
 */
export interface MarketView {
  /** 1-based current day. */
  day: number;
  fruitCount: number;
  /** [slot][dayIndex]; the last entry of each row is today's price. */
  prices: PriceHistory;
  /** Days 1 … day−1. */
  log: readonly DayRecord[];
  config: Readonly<GameConfig>;
}

/**
 * A strict, deterministic trading rule. All randomness happens once, in `setup`;
 * `decide` must give the same orders for the same inputs.
 * Params must be plain JSON so game state stays serializable.
 */
export interface NpcStrategy<P = unknown> {
  id: string;
  /** Shown on the reveal screen, e.g. "Chaser". */
  name: string;
  /** Plain-language rule, shown on the reveal screen. */
  describe(params: P, fruitName: (slot: FruitSlot) => string): string;
  setup(rng: Rng, fruitSlots: readonly FruitSlot[]): P;
  decide(view: MarketView, wallet: Wallet, params: P): Order[];
}
