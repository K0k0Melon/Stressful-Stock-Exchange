/** Core engine types (GAME_SPEC §2). Plain, serializable data only. */
import type { GameConfig } from './config';

/** Index of a fruit stock, 0–4. Rules and NPCs refer to slots, never to fruit identity. */
export type FruitSlot = number;

export interface Fruit {
  slot: FruitSlot;
  /** Stable id from the fruit pool, e.g. "banana". Used to find its art. */
  id: string;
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

export const PLAYER_ID = 'player';

export interface Trader {
  /** 'player' for the human; a character id for NPCs. */
  id: string;
  name: string;
  isPlayer: boolean;
  wallet: Wallet;
}

export interface RejectedOrder {
  order: Order;
  reason: string;
}

/** What one trader did on one day. */
export interface TraderDayLog {
  traderId: string;
  executed: Order[];
  rejected: RejectedOrder[];
}

/** Everything that happened on one day. */
export interface DayRecord {
  /** 1-based day number. */
  day: number;
  /** The price every trade that day ran at, P[·][d], indexed by slot. */
  prices: number[];
  trades: TraderDayLog[];
  /** Shares bought minus shares sold, indexed by slot, all traders. */
  netDemand: number[];
}

export type GamePhase = 'trading' | 'over';

/** Hidden pairing of an NPC trader with its strategy. Revealed only at game end. */
export interface NpcSeat {
  /** Matches a Trader id; also the character id. */
  traderId: string;
  strategyId: string;
  /** Plain-JSON params bound by the strategy's setup(). */
  params: unknown;
}

export interface GameState {
  config: GameConfig;
  /** Current day, 1-based. Equals `days` on the final trading day; stays there once over. */
  day: number;
  phase: GamePhase;
  fruits: Fruit[];
  prices: PriceHistory;
  traders: Trader[];
  /** One per NPC trader, in the same order as they appear in `traders`. */
  npcs: NpcSeat[];
  log: DayRecord[];
  /** Saved RNG position (see Rng.getState). */
  rngState: number;
}

export interface LeaderboardEntry {
  traderId: string;
  name: string;
  isPlayer: boolean;
  seeds: number;
  /** 1-based; equal Seeds share a rank (1, 1, 3, …). */
  rank: number;
}
