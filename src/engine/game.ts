/**
 * Game lifecycle (GAME_SPEC §3, §4, §8): set up, resolve days, liquidate, rank.
 * Every function takes a GameState and returns a new one; nothing is mutated.
 */
import { DEFAULT_CONFIG, FRUIT_COUNT, type GameConfig } from './config';
import { FRUIT_POOL, type FruitDef } from './fruits';
import { nextPrices, startingPrices as drawStartingPrices } from './market';
import { createRng, randomSeed } from './rng';
import { applyOrders, emptyWallet, netDemand, walletValue } from './trading';
import {
  PLAYER_ID,
  type DayRecord,
  type Fruit,
  type GameState,
  type LeaderboardEntry,
  type Order,
  type TraderDayLog,
} from './types';

export interface NewGameOptions {
  /** Fixed seed for tests. Omit in the real game for an unpredictable one. */
  seed?: number;
  config?: Partial<GameConfig>;
  /** Use exactly these fruits, in slot order (tests). Default: draw 5 from FRUIT_POOL. */
  fruits?: readonly FruitDef[];
  /** Override the random starting prices (tests). */
  startingPrices?: readonly number[];
  playerName?: string;
}

export function newGame(options: NewGameOptions = {}): GameState {
  const config: GameConfig = { ...DEFAULT_CONFIG, ...options.config };
  const rng = createRng(options.seed ?? randomSeed());
  const picked = options.fruits ?? rng.shuffle(FRUIT_POOL).slice(0, FRUIT_COUNT);
  if (picked.length !== FRUIT_COUNT) throw new Error(`Need exactly ${FRUIT_COUNT} fruits`);

  const fruits: Fruit[] = picked.map((f, slot) => ({ slot, id: f.id, name: f.name }));
  const opening = options.startingPrices
    ? [...options.startingPrices]
    : drawStartingPrices(FRUIT_COUNT, rng, config);
  if (opening.length !== FRUIT_COUNT) throw new Error(`Need exactly ${FRUIT_COUNT} starting prices`);

  return {
    config,
    day: 1,
    phase: 'trading',
    fruits,
    prices: opening.map((p) => [p]),
    traders: [
      {
        id: PLAYER_ID,
        name: options.playerName ?? 'You',
        isPlayer: true,
        wallet: emptyWallet(config.startingSeeds, FRUIT_COUNT),
      },
    ],
    log: [],
    rngState: rng.getState(),
  };
}

/** P[·][d]: the price every trade today runs at. */
export function currentPrices(state: GameState): number[] {
  return state.prices.map((history) => history[history.length - 1]!);
}

/**
 * Ends the current day (GAME_SPEC §4 step 3):
 * run every trader's orders at today's price, then set tomorrow's price.
 * Invalid player orders are skipped and recorded in the day's log.
 */
export function resolveDay(state: GameState, playerOrders: readonly Order[]): GameState {
  if (state.phase === 'over') throw new Error('The game is over');

  const prices = currentPrices(state);
  const fruitCount = state.fruits.length;
  const logs: TraderDayLog[] = [];

  // NPC orders join here in Milestone 4. Every trader sees the same price, so order doesn't matter.
  const traders = state.traders.map((trader) => {
    const orders = trader.isPlayer ? playerOrders : [];
    const result = applyOrders(trader.wallet, orders, prices);
    logs.push({ traderId: trader.id, executed: result.executed, rejected: result.rejected });
    return { ...trader, wallet: result.wallet };
  });

  const net = netDemand(
    logs.flatMap((l) => l.executed),
    fruitCount,
  );
  // Hidden Rules plug in here in Milestone 5.
  const ruleDeltas = new Array<number>(fruitCount).fill(0);

  const rng = createRng(state.rngState);
  const next = nextPrices(prices, net, ruleDeltas, rng, state.config);

  const record: DayRecord = { day: state.day, prices, trades: logs, netDemand: net };
  const isLastDay = state.day >= state.config.days;

  return {
    ...state,
    day: isLastDay ? state.day : state.day + 1,
    phase: isLastDay ? 'over' : 'trading',
    prices: state.prices.map((history, slot) => [...history, next[slot]!]),
    traders,
    log: [...state.log, record],
    rngState: rng.getState(),
  };
}

/**
 * Every trader's Seeds if all holdings were sold at the latest price.
 * Once the game is over, that is the closing price P[·][days+1] (GAME_SPEC §8).
 */
export function liquidate(state: GameState): Record<string, number> {
  const prices = currentPrices(state);
  return Object.fromEntries(state.traders.map((t) => [t.id, walletValue(t.wallet, prices)]));
}

/** Traders ranked by liquidated Seeds. Equal Seeds share a rank (1, 1, 3, …). */
export function leaderboard(state: GameState): LeaderboardEntry[] {
  const seeds = liquidate(state);
  const sorted = state.traders
    .map((t) => ({ traderId: t.id, name: t.name, isPlayer: t.isPlayer, seeds: seeds[t.id]! }))
    .sort((a, b) => b.seeds - a.seeds);

  return sorted.map((entry) => ({
    ...entry,
    rank: sorted.findIndex((e) => e.seeds === entry.seeds) + 1,
  }));
}

/** True once the game is over and the player holds rank 1 (shared or not). */
export function playerWon(state: GameState): boolean {
  if (state.phase !== 'over') return false;
  return leaderboard(state).some((e) => e.isPlayer && e.rank === 1);
}
