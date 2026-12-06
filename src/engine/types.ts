/** Core engine types (GAME_SPEC §2). Plain, serializable data only. */

/** Index of a fruit stock, 0–4. Rules and NPCs refer to slots, never to fruit identity. */
export type FruitSlot = number;

export interface Fruit {
  slot: FruitSlot;
  /** Display name, e.g. "Apple". */
  name: string;
}

export type OrderSide = 'buy' | 'sell';

export interface Order {
  side: OrderSide;
  slot: FruitSlot;
  /** Whole number of shares, ≥ 1. */
  quantity: number;
}

export interface Holding {
  shares: number;
  /** Average cost per share in Seeds, used by strategies such as Profit Taker. */
  avgCost: number;
}

export interface Wallet {
  seeds: number;
  /** Indexed by fruit slot. */
  holdings: Holding[];
}

/**
 * Price history, indexed [slot][dayIndex].
 * dayIndex 0 is Day 1 (the starting price); dayIndex `days` is the closing price.
 */
export type PriceHistory = number[][];
