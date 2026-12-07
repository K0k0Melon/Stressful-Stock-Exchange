/**
 * Every NPC strategy a game can draw from (GAME_SPEC §7). Target: about 20.
 * To add one: write it in ./strategies/, then add it to this list.
 */
import { bargainHunter } from './strategies/bargainHunter';
import { chaser } from './strategies/chaser';
import { copycat } from './strategies/copycat';
import { loyalist } from './strategies/loyalist';
import { profitTaker } from './strategies/profitTaker';
import type { NpcStrategy } from './types';

export const NPC_STRATEGIES: readonly NpcStrategy<any>[] = [chaser, bargainHunter, loyalist, copycat, profitTaker];

export function strategyById(id: string): NpcStrategy<any> {
  const s = NPC_STRATEGIES.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown NPC strategy: ${id}`);
  return s;
}
