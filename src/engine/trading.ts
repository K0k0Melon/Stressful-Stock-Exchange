/**
 * Order validation and execution (GAME_SPEC §4).
 * Whole shares only, no shorting, no fees. Pure functions: wallets are never mutated.
 */
import type { Order, RejectedOrder, Wallet } from './types';

export function emptyWallet(seeds: number, fruitCount: number): Wallet {
  return {
    seeds,
    holdings: Array.from({ length: fruitCount }, () => ({ shares: 0, avgCost: 0 })),
  };
}

/** Returns a reason the order can't run against this wallet, or null if it can. */
export function validateOrder(
  wallet: Wallet,
  order: Order,
  prices: readonly number[],
): string | null {
  if (order.side !== 'buy' && order.side !== 'sell') return 'Unknown order side';
  if (!Number.isInteger(order.slot) || order.slot < 0 || order.slot >= prices.length) {
    return 'Unknown fruit';
  }
  if (!Number.isInteger(order.quantity) || order.quantity < 1) {
    return 'Quantity must be a whole number of at least 1';
  }
  const price = prices[order.slot]!;
  if (order.side === 'buy') {
    const cost = price * order.quantity;
    if (cost > wallet.seeds) return `Not enough Seeds (need ${cost}, have ${wallet.seeds})`;
  } else {
    const held = wallet.holdings[order.slot]?.shares ?? 0;
    if (order.quantity > held) return `Not enough shares (selling ${order.quantity}, have ${held})`;
  }
  return null;
}

/** Runs one valid order. Throws if the order is invalid. */
export function executeOrder(wallet: Wallet, order: Order, prices: readonly number[]): Wallet {
  const reason = validateOrder(wallet, order, prices);
  if (reason) throw new Error(reason);

  const price = prices[order.slot]!;
  const holdings = wallet.holdings.map((h) => ({ ...h }));
  const h = holdings[order.slot]!;

  if (order.side === 'buy') {
    const shares = h.shares + order.quantity;
    h.avgCost = (h.shares * h.avgCost + order.quantity * price) / shares;
    h.shares = shares;
    return { seeds: wallet.seeds - price * order.quantity, holdings };
  }

  h.shares -= order.quantity;
  if (h.shares === 0) h.avgCost = 0;
  return { seeds: wallet.seeds + price * order.quantity, holdings };
}

export interface OrdersResult {
  wallet: Wallet;
  executed: Order[];
  rejected: RejectedOrder[];
}

/**
 * Runs orders in sequence. Each one is checked against the wallet as it stands
 * after the earlier ones, so selling first frees Seeds for a later buy.
 */
export function applyOrders(
  wallet: Wallet,
  orders: readonly Order[],
  prices: readonly number[],
): OrdersResult {
  let current = wallet;
  const executed: Order[] = [];
  const rejected: RejectedOrder[] = [];
  for (const order of orders) {
    const reason = validateOrder(current, order, prices);
    if (reason) {
      rejected.push({ order, reason });
    } else {
      current = executeOrder(current, order, prices);
      executed.push(order);
    }
  }
  return { wallet: current, executed, rejected };
}

/**
 * Trims orders so every one can run (GAME_SPEC §4 step 3.2): buys shrink to what the
 * Seeds left can afford, sells to the shares held, and anything that hits 0 is dropped.
 * Each order is fitted to the wallet as it stands after the ones before it.
 */
export function fitOrders(wallet: Wallet, orders: readonly Order[], prices: readonly number[]): Order[] {
  let current = wallet;
  const fitted: Order[] = [];
  for (const order of orders) {
    const price = prices[order.slot];
    if (price === undefined || !Number.isInteger(order.quantity) || order.quantity < 1) continue;
    const limit =
      order.side === 'buy' ? Math.floor(current.seeds / price) : (current.holdings[order.slot]?.shares ?? 0);
    const quantity = Math.min(order.quantity, limit);
    if (quantity < 1) continue;
    const trimmed = { ...order, quantity };
    current = executeOrder(current, trimmed, prices);
    fitted.push(trimmed);
  }
  return fitted;
}

/** Seeds plus the value of every holding at the given prices. */
export function walletValue(wallet: Wallet, prices: readonly number[]): number {
  return wallet.holdings.reduce(
    (sum, h, slot) => sum + h.shares * (prices[slot] ?? 0),
    wallet.seeds,
  );
}

/** Net demand per slot from a set of executed orders. */
export function netDemand(orders: readonly Order[], fruitCount: number): number[] {
  const net = new Array<number>(fruitCount).fill(0);
  for (const o of orders) net[o.slot]! += o.side === 'buy' ? o.quantity : -o.quantity;
  return net;
}
