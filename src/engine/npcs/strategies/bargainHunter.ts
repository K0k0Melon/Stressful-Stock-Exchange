import { changesIntoToday, pickSlot, standardBuy } from '../helpers';
import type { NpcStrategy } from '../types';

/** Buys whichever fruit fell the most yesterday. Sits out if nothing fell. */
export const bargainHunter: NpcStrategy<Record<string, never>> = {
  id: 'bargain-hunter',
  name: 'Bargain Hunter',
  describe: () => 'Buys whichever fruit fell the most yesterday. Sits the day out if nothing fell.',
  setup: () => ({}),
  decide(view, wallet) {
    const changes = changesIntoToday(view);
    if (!changes) return [];
    const slot = pickSlot(changes, (a, b) => a < b);
    return changes[slot]! < 0 ? standardBuy(view, wallet, slot) : [];
  },
};
