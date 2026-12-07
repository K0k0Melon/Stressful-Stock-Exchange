import { pickSlot, standardBuy, todayPrices } from '../helpers';
import type { Order } from '../../types';
import type { NpcStrategy } from '../types';

export const PROFIT_TARGET = 1.2;

/**
 * Sells all of any holding worth at least 120% of what it paid.
 * If that leaves it holding nothing, it buys the cheapest fruit.
 */
export const profitTaker: NpcStrategy<Record<string, never>> = {
  id: 'profit-taker',
  name: 'Profit Taker',
  describe: () =>
    'Sells everything it owns of a fruit once the price is 20% above what it paid. When it owns nothing, it buys the cheapest fruit.',
  setup: () => ({}),
  decide(view, wallet) {
    const prices = todayPrices(view);
    const orders: Order[] = [];
    let stillHolding = false;

    wallet.holdings.forEach((h, slot) => {
      if (h.shares === 0) return;
      if (prices[slot]! >= h.avgCost * PROFIT_TARGET) {
        orders.push({ side: 'sell', slot, quantity: h.shares });
      } else {
        stillHolding = true;
      }
    });

    if (!stillHolding) {
      // Sell proceeds arrive before the buy runs, so size the buy on the Seeds it will have.
      const proceeds = orders.reduce((sum, o) => sum + o.quantity * prices[o.slot]!, 0);
      const cheapest = pickSlot(prices, (a, b) => a < b);
      orders.push(...standardBuy(view, { ...wallet, seeds: wallet.seeds + proceeds }, cheapest));
    }
    return orders;
  },
};
