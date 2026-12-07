import type { DayRecord, Fruit, Order, Trader } from '../../engine/types';
import { FruitIcon } from './FruitIcon';
import { NpcPortrait } from './NpcPortrait';

interface Props {
  fruits: readonly Fruit[];
  rivals: readonly Trader[];
  log: readonly DayRecord[];
}

function OrderChip({ order, fruit, price }: { order: Order; fruit: Fruit; price: number }) {
  const bought = order.side === 'buy';
  return (
    <span className="inline-flex items-center gap-1 rounded bg-panel-2 py-0.5 pr-2 pl-0.5">
      <FruitIcon id={fruit.id} name={fruit.name} size={32} />
      <span>
        <span className={bought ? 'text-up' : 'text-down'}>
          <span aria-hidden="true">{bought ? '▲ ' : '▼ '}</span>
          {bought ? 'Bought' : 'Sold'} {order.quantity}
        </span>{' '}
        {fruit.name} <span className="text-ink-2">@ {price}</span>
      </span>
    </span>
  );
}

/**
 * What every rival bought and sold, day by day. Their rules stay secret:
 * this log is the evidence for working them out.
 */
export function RivalsPanel({ fruits, rivals, log }: Props) {
  if (rivals.length === 0) {
    return <p className="wood-frame p-4 text-ink-2">No rivals in this market.</p>;
  }
  const days = [...log].reverse();

  return (
    <div className="space-y-4">
      <p className="wood-frame px-4 py-2 text-sm text-ink-2">
        Each rival follows one strict trading rule. Watch what they buy and sell after each day and work out
        their rule. Everything is revealed when the market closes.
      </p>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Rival traders">
        {rivals.map((r) => (
          <li key={r.id} className="wood-frame flex flex-col p-3">
            <div className="mb-2 flex items-center gap-3">
              <NpcPortrait characterId={r.id} scale={3} />
              <h3 className="font-pixel text-2xl text-accent">{r.name}</h3>
            </div>
            {days.length === 0 ? (
              <p className="text-sm text-ink-2">Hasn't traded yet. Check back after Day 1.</p>
            ) : (
              <ol className="max-h-64 space-y-2 overflow-auto pr-1 text-sm">
                {days.map((rec) => {
                  const mine = rec.trades.find((t) => t.traderId === r.id);
                  const orders = mine?.executed ?? [];
                  return (
                    <li key={rec.day}>
                      <div className="font-pixel text-base text-ink-2">Day {rec.day}</div>
                      {orders.length === 0 ? (
                        <div className="text-ink-2">Didn't trade.</div>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {orders.map((o, i) => (
                            <OrderChip key={i} order={o} fruit={fruits[o.slot]!} price={rec.prices[o.slot]!} />
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
