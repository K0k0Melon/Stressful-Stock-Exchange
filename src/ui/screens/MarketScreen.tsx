import { useState, type ReactNode } from 'react';
import { currentPrices } from '../../engine/game';
import { PLAYER_ID, type GameState, type Order } from '../../engine/types';
import { EndDayBar } from '../components/EndDayBar';
import { Panel } from '../components/Panel';
import { PriceBoard } from '../components/PriceBoard';
import { PriceChart } from '../components/PriceChart';
import { RivalsPanel } from '../components/RivalsPanel';
import { TopBar, type MarketPage } from '../components/TopBar';
import { TradeLog } from '../components/TradeLog';
import { TradePanel, previewQueue } from '../components/TradePanel';
import { WalletPanel } from '../components/WalletPanel';

interface Props {
  game: GameState;
  queue: readonly Order[];
  onQueue: (order: Order) => void;
  onUnqueue: (index: number) => void;
  onEndDay: () => void;
  /** Extra controls for the top bar (the background pause button). */
  headerExtra?: ReactNode;
}

/**
 * The trading day, split over light pages so the farm stays visible: Market (stalls + order form),
 * Charts (price history), Rivals (what each NPC traded), Barn (what you own + your trade log).
 */
export function MarketScreen({ game, queue, onQueue, onUnqueue, onEndDay, headerExtra }: Props) {
  const [page, setPage] = useState<MarketPage>('market');
  const [selectedSlot, setSelectedSlot] = useState(0);
  const prices = currentPrices(game);
  const player = game.traders.find((t) => t.id === PLAYER_ID)!;
  const { days } = game.config;
  const seedsAfter = previewQueue(player.wallet, queue, prices).wallet.seeds;

  return (
    <div className="mx-auto max-w-6xl px-3 pt-3 pb-32 sm:px-6">
      <TopBar day={game.day} days={days} seeds={player.wallet.seeds} page={page} onPage={setPage} extra={headerExtra} />

      <main className="mt-6">
        {page === 'market' && (
          <div className="space-y-6">
            <h2 className="sr-only">Market</h2>
            <PriceBoard
              fruits={game.fruits}
              prices={game.prices}
              wallet={player.wallet}
              selectedSlot={selectedSlot}
              onSelect={setSelectedSlot}
            />
            <div className="mx-auto max-w-3xl">
              <TradePanel
                fruits={game.fruits}
                prices={prices}
                wallet={player.wallet}
                queue={queue}
                selectedSlot={selectedSlot}
                onQueue={onQueue}
                onUnqueue={onUnqueue}
              />
            </div>
          </div>
        )}

        {page === 'charts' && (
          <div className="mx-auto max-w-4xl">
            <Panel title="Price history" titleId="chart-title">
              <PriceChart fruits={game.fruits} prices={game.prices} days={days} />
            </Panel>
          </div>
        )}

        {page === 'rivals' && (
          <div className="mx-auto max-w-6xl">
            <h2 className="sr-only">Rivals</h2>
            <RivalsPanel fruits={game.fruits} rivals={game.traders.filter((t) => !t.isPlayer)} log={game.log} />
          </div>
        )}

        {page === 'barn' && (
          <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-[3fr_2fr]">
            <WalletPanel fruits={game.fruits} prices={prices} wallet={player.wallet} startingSeeds={game.config.startingSeeds} />
            <TradeLog fruits={game.fruits} log={game.log} traderId={PLAYER_ID} />
          </div>
        )}
      </main>

      <EndDayBar day={game.day} days={days} queued={queue.length} seedsAfter={seedsAfter} onEndDay={onEndDay} />
    </div>
  );
}
