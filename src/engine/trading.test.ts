import { describe, expect, it } from 'vitest';
import { applyOrders, emptyWallet, executeOrder, fitOrders, netDemand, validateOrder, walletValue } from './trading';
import type { Order } from './types';

const prices = [10, 4, 7, 20, 1];
const buy = (slot: number, quantity: number): Order => ({ side: 'buy', slot, quantity });
const sell = (slot: number, quantity: number): Order => ({ side: 'sell', slot, quantity });

describe('validateOrder', () => {
  const wallet = emptyWallet(100, 5);

  it('accepts an affordable whole-share buy', () => {
    expect(validateOrder(wallet, buy(0, 10), prices)).toBeNull();
  });

  it('rejects overspending', () => {
    expect(validateOrder(wallet, buy(0, 11), prices)).toMatch(/Not enough Seeds/);
  });

  it('rejects selling shares you do not own (no shorting)', () => {
    expect(validateOrder(wallet, sell(0, 1), prices)).toMatch(/Not enough shares/);
  });

  it('rejects fractional, zero and negative quantities', () => {
    expect(validateOrder(wallet, buy(0, 1.5), prices)).toMatch(/whole number/);
    expect(validateOrder(wallet, buy(0, 0), prices)).toMatch(/whole number/);
    expect(validateOrder(wallet, buy(0, -3), prices)).toMatch(/whole number/);
  });

  it('rejects unknown fruits', () => {
    expect(validateOrder(wallet, buy(5, 1), prices)).toMatch(/Unknown fruit/);
    expect(validateOrder(wallet, buy(-1, 1), prices)).toMatch(/Unknown fruit/);
  });
});

describe('executeOrder', () => {
  it('moves Seeds and shares and tracks average cost', () => {
    let w = emptyWallet(100, 5);
    w = executeOrder(w, buy(1, 5), [10, 4, 7, 20, 1]); // 5 @ 4
    w = executeOrder(w, buy(1, 5), [10, 8, 7, 20, 1]); // 5 @ 8
    expect(w.seeds).toBe(100 - 20 - 40);
    expect(w.holdings[1]).toEqual({ shares: 10, avgCost: 6 });

    w = executeOrder(w, sell(1, 10), [10, 9, 7, 20, 1]);
    expect(w.seeds).toBe(40 + 90);
    expect(w.holdings[1]).toEqual({ shares: 0, avgCost: 0 });
  });

  it('does not mutate the original wallet', () => {
    const w = emptyWallet(100, 5);
    executeOrder(w, buy(0, 1), prices);
    expect(w).toEqual(emptyWallet(100, 5));
  });

  it('throws on an invalid order', () => {
    expect(() => executeOrder(emptyWallet(5, 5), buy(0, 1), prices)).toThrow(/Not enough Seeds/);
  });
});

describe('applyOrders', () => {
  it('checks each order against the wallet after the earlier ones', () => {
    const { wallet, executed, rejected } = applyOrders(
      emptyWallet(100, 5),
      [buy(0, 10), buy(1, 1), sell(0, 5), buy(1, 5)],
      prices,
    );
    // buy 10 apples (100) → 0 Seeds; banana buy rejected; sell 5 apples (+50); buy 5 bananas (−20)
    expect(executed).toEqual([buy(0, 10), sell(0, 5), buy(1, 5)]);
    expect(rejected).toHaveLength(1);
    expect(rejected[0]!.order).toEqual(buy(1, 1));
    expect(wallet.seeds).toBe(30);
    expect(wallet.holdings[0]!.shares).toBe(5);
    expect(wallet.holdings[1]!.shares).toBe(5);
  });
});

describe('fitOrders', () => {
  it('shrinks buys to what the Seeds left can afford and sells to the shares held', () => {
    const w = executeOrder(emptyWallet(100, 5), buy(0, 3), prices); // 70 Seeds, 3 Apple
    expect(fitOrders(w, [sell(0, 10), buy(3, 10)], prices)).toEqual([sell(0, 3), buy(3, 5)]);
    // sell 3 @10 → 100 Seeds; 100 / 20 = 5 shares of slot 3
  });

  it('drops orders that shrink to nothing and junk orders', () => {
    expect(fitOrders(emptyWallet(3, 5), [buy(0, 2), sell(1, 1), buy(9, 1), buy(4, 0)], prices)).toEqual([]);
    expect(fitOrders(emptyWallet(3, 5), [buy(4, 5)], prices)).toEqual([buy(4, 3)]);
  });
});

describe('walletValue and netDemand', () => {
  it('values holdings at the given prices', () => {
    const w = applyOrders(emptyWallet(100, 5), [buy(0, 2), buy(3, 1)], prices).wallet;
    expect(walletValue(w, prices)).toBe(100);
    expect(walletValue(w, [15, 4, 7, 30, 1])).toBe(60 + 30 + 30);
  });

  it('sums buys minus sells per fruit', () => {
    expect(netDemand([buy(0, 3), sell(0, 1), buy(2, 4), sell(4, 2)], 5)).toEqual([2, 0, 4, 0, -2]);
  });
});
