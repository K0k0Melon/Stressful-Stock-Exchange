import { PLAYER_ID } from '../../types';
import type { NpcStrategy } from '../types';

/**
 * Repeats the player's executed orders from yesterday, share for share.
 * Orders it can't fully afford or cover are trimmed when they run.
 */
export const copycat: NpcStrategy<Record<string, never>> = {
  id: 'copycat',
  name: 'Copycat',
  describe: () => 'Copies whatever you traded the day before, as far as its Seeds and shares allow.',
  setup: () => ({}),
  decide(view) {
    const yesterday = view.log[view.log.length - 1];
    if (!yesterday) return [];
    const mine = yesterday.trades.find((t) => t.traderId === PLAYER_ID);
    return mine ? mine.executed.map((o) => ({ ...o })) : [];
  },
};
