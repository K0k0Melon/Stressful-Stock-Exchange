/** Shared building blocks for NPC strategies. */
import type { FruitSlot, Order, Wallet } from '../types';
import type { MarketView } from './types';

/** Today's price of every fruit. */
export function todayPrices(view: MarketView): number[] {
  return view.prices.map((row) => row[row.length - 1]!);
}

/**
 * Each fruit's move into today, C[x][d] = P[x][d] / P[x][d−1] − 1.
 * Null on Day 1, when there is no yesterday to compare with.
 */
export function changesIntoToday(view: MarketView): number[] | null {
  if ((view.prices[0]?.length ?? 0) < 2) return null;
  return view.prices.map((row) => row[row.length - 1]! / row[row.length - 2]! - 1);
}

/**
 * Slot with the best score; ties go to the lowest slot index (GAME_SPEC §7).
 * `better(a, b)` is true when a should beat b.
 */
export function pickSlot(values: readonly number[], better: (a: number, b: number) => boolean): FruitSlot {
  let best = 0;
  for (let i = 1; i < values.length; i++) if (better(values[i]!, values[best]!)) best = i;
  return best;
}

/**
 * Standard NPC buy size: spend `npcSpendFraction` of current Seeds, rounded down
 * to whole shares; if that is 0 but one share is affordable, buy one.
 */
export function buySize(view: MarketView, wallet: Wallet, slot: FruitSlot): number {
  const price = todayPrices(view)[slot]!;
  const shares = Math.floor((wallet.seeds * view.config.npcSpendFraction) / price);
  if (shares > 0) return shares;
  return wallet.seeds >= price ? 1 : 0;
}

/** A buy order of the standard size, or nothing if not even one share is affordable. */
export function standardBuy(view: MarketView, wallet: Wallet, slot: FruitSlot): Order[] {
  const quantity = buySize(view, wallet, slot);
  return quantity > 0 ? [{ side: 'buy', slot, quantity }] : [];
}
