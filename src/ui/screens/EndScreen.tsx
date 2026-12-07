import { useState } from 'react';
import { leaderboard, playerWon } from '../../engine/game';
import type { GameState } from '../../engine/types';
import { TREND_CLASS, TREND_GLYPH, formatPct, formatSigned, trend } from '../format';
import { Panel } from '../components/Panel';
import { PriceChart } from '../components/PriceChart';
import { NpcPortrait } from '../components/NpcPortrait';
import { SeedIcon } from '../components/SeedIcon';

export function EndScreen({ game, onPlayAgain }: { game: GameState; onPlayAgain: () => void }) {
  const [showChart, setShowChart] = useState(false);
  const board = leaderboard(game);
  const me = board.find((e) => e.isPlayer)!;
  const start = game.config.startingSeeds;
  const gain = me.seeds - start;
  const t = trend(gain / start);
  const won = playerWon(game);
  const solo = board.length === 1;

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 p-4">
      <div className="wood-frame p-6 text-center">
        <h1 className="screen-heading font-pixel text-4xl font-bold text-accent focus:outline-none" tabIndex={-1}>
          Market closed
        </h1>
        <p className="mt-1 text-sm text-ink-2">Everything you owned was sold at the closing price.</p>
        <p className="mt-5 flex items-center justify-center gap-2 font-pixel text-6xl font-bold">
          <SeedIcon size={48} />
          <span className="tabular">{me.seeds}</span>
          <span className="sr-only">Seeds</span>
        </p>
        <p className={`tabular mt-2 font-pixel text-xl ${TREND_CLASS[t]}`}>
          <span aria-hidden="true">{TREND_GLYPH[t]} </span>
          {formatSigned(gain)} ({formatPct(gain / start)}) from {start}
        </p>
        {!solo && <p className="mt-3 font-pixel text-2xl">{won ? 'You win!' : `You placed #${me.rank}`}</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="btn-harvest px-8 py-3 text-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            Play again
          </button>
          <button
            type="button"
            onClick={() => setShowChart((s) => !s)}
            aria-expanded={showChart}
            className="btn-plank px-5 py-3 text-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {showChart ? 'Hide market chart' : 'How the market moved'}
          </button>
        </div>
      </div>

      {showChart && (
        <Panel title="How the market moved" titleId="final-chart-title">
          <PriceChart fruits={game.fruits} prices={game.prices} days={game.config.days} />
        </Panel>
      )}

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
          <tbody className="font-pixel text-lg">
            {board.map((e) => (
              <tr key={e.traderId} className={`border-t border-line ${e.isPlayer ? 'text-accent' : ''}`}>
                <td className="py-1.5">#{e.rank}</td>
                <th scope="row" className="py-1.5 text-left font-[inherit]">
                  <span className="flex items-center gap-2">
                    {e.isPlayer ? <SeedIcon size={32} /> : <NpcPortrait characterId={e.traderId} scale={2} />}
                    {e.name}
                  </span>
                </th>
                <td className="py-1.5 text-right">{e.seeds}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </main>
  );
}
