import { leaderboard, playerWon } from '../../engine/game';
import type { GameState } from '../../engine/types';
import { TREND_CLASS, TREND_GLYPH, formatPct, formatSigned, trend } from '../format';
import { Panel } from '../components/Panel';
import { PriceChart } from '../components/PriceChart';

export function EndScreen({ game, onPlayAgain }: { game: GameState; onPlayAgain: () => void }) {
  const board = leaderboard(game);
  const me = board.find((e) => e.isPlayer)!;
  const start = game.config.startingSeeds;
  const gain = me.seeds - start;
  const t = trend(gain / start);
  const won = playerWon(game);
  const solo = board.length === 1;

  return (
    <main className="mx-auto max-w-4xl space-y-3 p-3 sm:p-6">
      <div className="rounded-2xl border border-line bg-panel/95 p-6 text-center shadow-2xl shadow-black/50">
        <h1 className="screen-heading focus:outline-none text-3xl font-extrabold" tabIndex={-1}>
          Market closed
        </h1>
        <p className="mt-1 text-ink-2">Everything you owned was sold at the closing price.</p>
        <p className="mt-4 text-sm text-ink-2">You finished with</p>
        <p className="tabular text-5xl font-extrabold">{me.seeds} Seeds</p>
        <p className={`tabular mt-1 text-lg font-semibold ${TREND_CLASS[t]}`}>
          <span aria-hidden="true">{TREND_GLYPH[t]} </span>
          {formatSigned(gain)} ({formatPct(gain / start)}) from {start}
        </p>
        {!solo && <p className="mt-3 text-xl font-bold">{won ? '🏆 You win!' : `You placed #${me.rank}`}</p>}
        <button
          type="button"
          onClick={onPlayAgain}
          className="mt-6 rounded-lg bg-accent px-8 py-3 text-lg font-bold text-page hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Play again
        </button>
      </div>

      <Panel title="Leaderboard" titleId="board-title">
        <table className="tabular w-full">
          <caption className="sr-only">Final standings by Seeds</caption>
          <thead className="text-sm text-ink-2">
            <tr>
              <th scope="col" className="py-1 text-left font-medium">Rank</th>
              <th scope="col" className="py-1 text-left font-medium">Trader</th>
              <th scope="col" className="py-1 text-right font-medium">Seeds</th>
            </tr>
          </thead>
          <tbody>
            {board.map((e) => (
              <tr key={e.traderId} className={`border-t border-line ${e.isPlayer ? 'font-bold' : ''}`}>
                <td className="py-1.5">#{e.rank}</td>
                <th scope="row" className="py-1.5 text-left font-[inherit]">{e.name}</th>
                <td className="py-1.5 text-right">{e.seeds}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="How the market moved" titleId="final-chart-title">
        <PriceChart fruits={game.fruits} prices={game.prices} days={game.config.days} />
      </Panel>
    </main>
  );
}
