/**
 * Price math (GAME_SPEC §5).
 * Fixed step order: demand → rules → noise → clamp → round → floor.
 */
import { DEFAULT_CONFIG, type GameConfig } from './config';
import type { Rng } from './rng';

export interface PriceInput {
  /** Today's price, P[x][d]. */
  price: number;
  /** Shares bought minus shares sold today, across all traders. */
  netDemand: number;
  /** Sum of all active Hidden Rule deltas for this fruit (pct, e.g. -0.3). */
  ruleDelta: number;
  /** Already-drawn noise (pct). Must lie within ±config.noisePct. */
  noise: number;
}

type PriceConfig = Pick<GameConfig, 'k' | 'clampPct' | 'minPrice'>;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Total pct change before rounding: demand + rules + noise, clamped. */
export function priceChangePct(
  input: Omit<PriceInput, 'price'>,
  config: PriceConfig = DEFAULT_CONFIG,
): number {
  const demand = config.k * input.netDemand;
  const raw = demand + input.ruleDelta + input.noise;
  return clamp(raw, -config.clampPct, config.clampPct);
}

/** Pure single-fruit price step: returns P[x][d+1]. */
export function nextPrice(input: PriceInput, config: PriceConfig = DEFAULT_CONFIG): number {
  const pct = priceChangePct(input, config);
  return Math.max(config.minPrice, Math.round(input.price * (1 + pct)));
}

/**
 * Steps every fruit forward one day. Noise is drawn from `rng` once per fruit,
 * in slot order, so a fixed seed always gives the same prices.
 */
export function nextPrices(
  prices: readonly number[],
  netDemand: readonly number[],
  ruleDeltas: readonly number[],
  rng: Rng,
  config: GameConfig = DEFAULT_CONFIG,
): number[] {
  return prices.map((price, slot) =>
    nextPrice(
      {
        price,
        netDemand: netDemand[slot] ?? 0,
        ruleDelta: ruleDeltas[slot] ?? 0,
        noise: rng.uniform(-config.noisePct, config.noisePct),
      },
      config,
    ),
  );
}

/** Random whole-number starting prices, one per fruit. */
export function startingPrices(
  fruitCount: number,
  rng: Rng,
  config: GameConfig = DEFAULT_CONFIG,
): number[] {
  return Array.from({ length: fruitCount }, () =>
    rng.int(config.startPriceMin, config.startPriceMax),
  );
}
