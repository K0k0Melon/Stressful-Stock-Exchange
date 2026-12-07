import { useState, type ReactNode } from 'react';
import { currentPrices } from '../../engine/game';
import { PLAYER_ID, type GameState, type Order } from '../../engine/types';
import { Panel } from '../components/Panel';
import { PriceBoard } from '../components/PriceBoard';
import { PriceChart } from '../components/PriceChart';
import { TradeLog } from '../components/TradeLog';
import { TradePanel } from '../components/TradePanel';
import { WalletPanel } from '../components/WalletPanel';

interface Props {
  game: GameState;
  queue: readonly Order[];
  onQueue: (order: Order) => void;
  onUnqueue: (index: number) => void;
  onEndDay: () => void;
  /** Extra controls for the header bar (the background pause button). */
  headerExtra?: ReactNode;
}

export function MarketScreen({ game, queue, onQueue, onUnqueue, onEndDay, headerExtra }: Props) {
  const [selectedSlot, setSelectedSlot] = useState(0);
  const prices = currentPrices(game);
  const player = game.traders.find((t) => t.id === PLAYER_ID)!;
  const { days } = game.config;

  return (
    <main className="mx-auto max-w-7xl p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-line bg-panel/95 px-4 py-2 shadow-lg shadow-black/40">
        <h1 className="screen-heading text-lg font-bold focus:outline-none" tabIndex={-1}>
          Stressful Stock Exchange
        </h1>
        <div className="flex items-center gap-3">
          <p className="text-ink-2">
            <span className="sr-only">Today is </span>
            <strong className="text-xl text-ink">Day {game.day}</strong> of {days}
          </p>
          {/* Progress through the game, one pip per day. */}
          <ol className="hidden gap-1 sm:flex" aria-hidden="true">
            {Array.from({ length: days }, (_, i) => (
              <li
                key={i}
                className={`h-2 w-4 rounded-full ${i + 1 < game.day ? 'bg-ink-2' : i + 1 === game.day ? 'bg-accent' : 'bg-grid'}`}
              />
            ))}
          </ol>
        </div>
        {headerExtra}
      </div>

      {/*
        Wide screens: trade panel in a sticky right column.
        Narrow screens: it sits right under the price cards, so trading needs no scrolling past the chart.
      */}
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <PriceBoard
          fruits={game.fruits}
          prices={game.prices}
          wallet={player.wallet}
          selectedSlot={selectedSlot}
          onSelect={setSelectedSlot}
        />
        <div className="lg:sticky lg:top-4 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:self-start">
          <TradePanel
            fruits={game.fruits}
            prices={prices}
            wallet={player.wallet}
            queue={queue}
            selectedSlot={selectedSlot}
            day={game.day}
            days={days}
            onSelect={setSelectedSlot}
            onQueue={onQueue}
            onUnqueue={onUnqueue}
            onEndDay={onEndDay}
          />
        </div>
        <Panel title="Price history" titleId="chart-title">
          <PriceChart fruits={game.fruits} prices={game.prices} days={days} />
        </Panel>
        <div className="grid gap-3 md:grid-cols-2">
          <WalletPanel fruits={game.fruits} prices={prices} wallet={player.wallet} startingSeeds={game.config.startingSeeds} />
          <TradeLog fruits={game.fruits} log={game.log} traderId={PLAYER_ID} />
        </div>
      </div>
    </main>
  );
}
