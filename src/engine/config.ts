/** All tunable game constants live here (GAME_SPEC §5). */
export interface GameConfig {
  /** Number of trading days. */
  days: number;
  /** Seeds the player and every NPC start with. */
  startingSeeds: number;
  /** Starting price range (inclusive, whole Seeds). */
  startPriceMin: number;
  startPriceMax: number;
  /** Price change per net share of demand (0.02 = +2% per share). */
  k: number;
  /** Maximum absolute daily price change (0.40 = ±40%). */
  clampPct: number;
  /** Maximum absolute daily random noise (0.02 = ±2%). */
  noisePct: number;
  /** Price floor in Seeds. */
  minPrice: number;
  /** Fraction of current Seeds an NPC spends on a buy. */
  npcSpendFraction: number;
  /** How many Hidden Rules are drawn per game (inclusive range). */
  hiddenRuleCount: { min: number; max: number };
  /** How many NPCs are drawn per game (inclusive range). */
  npcCount: { min: number; max: number };
}

export const FRUIT_COUNT = 5;

export const DEFAULT_CONFIG: Readonly<GameConfig> = Object.freeze({
  days: 10,
  startingSeeds: 100,
  startPriceMin: 5,
  startPriceMax: 20,
  k: 0.02,
  clampPct: 0.4,
  noisePct: 0.02,
  minPrice: 1,
  npcSpendFraction: 0.3,
  hiddenRuleCount: Object.freeze({ min: 2, max: 3 }),
  npcCount: Object.freeze({ min: 4, max: 5 }),
});
