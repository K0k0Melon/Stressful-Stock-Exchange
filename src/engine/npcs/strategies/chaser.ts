import { changesIntoToday, pickSlot, standardBuy } from '../helpers';
import type { NpcStrategy } from '../types';

/** Buys whichever fruit rose the most yesterday. Sits out if nothing rose. */
export const chaser: NpcStrategy<Record<string, never>> = {
  id: 'chaser',
  name: 'Chaser',
  describe: () => "Buys whichever fruit rose the most yesterday. Sits the day out if nothing rose.",
  setup: () => ({}),
  decide(view, wallet) {
    const changes = changesIntoToday(view);
    if (!changes) return [];
    const slot = pickSlot(changes, (a, b) => a > b);
    return changes[slot]! > 0 ? standardBuy(view, wallet, slot) : [];
  },
};
