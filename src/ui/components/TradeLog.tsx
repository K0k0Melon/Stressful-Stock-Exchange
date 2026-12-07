import type { DayRecord, Fruit, Order } from '../../engine/types';
import { Panel } from './Panel';

interface Props {
  fruits: readonly Fruit[];
  log: readonly DayRecord[];
  traderId: string;
}

const describe = (o: Order, fruits: readonly Fruit[], price: number) =>
  `${o.side === 'buy' ? 'Bought' : 'Sold'} ${o.quantity} ${fruits[o.slot]!.name} @ ${price}`;

/** What happened on each past day, newest first. Rival traders join this log in a later update. */
export function TradeLog({ fruits, log, traderId }: Props) {
  return (
    <Panel title="Trade log" titleId="log-title">
      {log.length === 0 ? (
        <p className="text-sm text-ink-2">No days finished yet. Every trade shows up here after the day ends.</p>
      ) : (
        <ol className="max-h-64 space-y-2 overflow-auto text-sm">
          {[...log].reverse().map((rec) => {
            const mine = rec.trades.find((t) => t.traderId === traderId);
            return (
              <li key={rec.day} className="rounded-md bg-panel-2 px-2 py-1.5">
                <div className="text-xs font-semibold text-ink-2">Day {rec.day}</div>
                {!mine || (mine.executed.length === 0 && mine.rejected.length === 0) ? (
                  <div className="text-ink-2">You didn't trade.</div>
                ) : (
                  <ul>
                    {mine.executed.map((o, i) => (
                      <li key={`e${i}`}>{describe(o, fruits, rec.prices[o.slot]!)}</li>
                    ))}
                    {mine.rejected.map((r, i) => (
                      <li key={`r${i}`} className="text-down">
                        Skipped {r.order.side} {r.order.quantity} {fruits[r.order.slot]?.name}: {r.reason}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </Panel>
  );
}
