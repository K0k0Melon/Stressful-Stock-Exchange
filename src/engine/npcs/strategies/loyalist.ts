import { standardBuy } from '../helpers';
import type { NpcStrategy } from '../types';

/** Buys the same favourite fruit every single day and never sells. */
export const loyalist: NpcStrategy<{ slot: number }> = {
  id: 'loyalist',
  name: 'Loyalist',
  describe: (p, fruitName) => `Buys ${fruitName(p.slot)} every day, no matter what, and never sells.`,
  setup: (rng, slots) => ({ slot: rng.pick(slots) }),
  decide: (view, wallet, p) => standardBuy(view, wallet, p.slot),
};
