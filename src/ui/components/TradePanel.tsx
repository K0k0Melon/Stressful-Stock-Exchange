import { useId, useState, type FormEvent } from 'react';
import { executeOrder, validateOrder } from '../../engine/trading';
import type { Fruit, Order, OrderSide, Wallet } from '../../engine/types';
import { FruitIcon } from './FruitIcon';
import { Panel } from './Panel';
import { SeedIcon } from './SeedIcon';

interface Props {
  fruits: readonly Fruit[];
  /** Today's prices, indexed by slot. */
  prices: readonly number[];
  wallet: Wallet;
  queue: readonly Order[];
  selectedSlot: number;
  onQueue: (order: Order) => void;
  onUnqueue: (index: number) => void;
}

interface QueuedPreview {
  order: Order;
  /** Why it won't run, or null if it will. */
  problem: string | null;
}

/** Runs the queue against the wallet, in order, without touching game state. */
export function previewQueue(wallet: Wallet, queue: readonly Order[], prices: readonly number[]) {
  let current = wallet;
  const rows: QueuedPreview[] = queue.map((order) => {
    const problem = validateOrder(current, order, prices);
    if (!problem) current = executeOrder(current, order, prices);
    return { order, problem };
  });
  return { wallet: current, rows };
}

const sideLabel = (side: OrderSide) => (side === 'buy' ? 'Buy' : 'Sell');

/** Order form for the fruit picked on the stalls above, plus today's order list. */
export function TradePanel({ fruits, prices, wallet, queue, selectedSlot, onQueue, onUnqueue }: Props) {
  const [side, setSide] = useState<OrderSide>('buy');
  const [qtyText, setQtyText] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const ids = { qty: useId(), msg: useId(), title: useId() };

  const preview = previewQueue(wallet, queue, prices);
  const fruit = fruits[selectedSlot]!;
  const price = prices[selectedSlot]!;
  const qty = Number(qtyText);
  const max =
    side === 'buy'
      ? Math.floor(preview.wallet.seeds / price)
      : (preview.wallet.holdings[selectedSlot]?.shares ?? 0);
  const owned = preview.wallet.holdings[selectedSlot]?.shares ?? 0;

  const setQty = (n: number) => {
    setQtyText(String(Number.isFinite(n) ? Math.max(1, Math.floor(n)) : 1));
    setError(null);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const order: Order = { side, slot: selectedSlot, quantity: qty };
    const problem = validateOrder(preview.wallet, order, prices);
    if (problem) {
      setError(problem);
      return;
    }
    onQueue(order);
    setError(null);
    setQtyText('1');
  };

  const control =
    'rounded-md border-2 border-wood-dark bg-panel-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent';

  return (
    <Panel title="Place an order" titleId={ids.title}>
      <div className="grid gap-5 md:grid-cols-2">
        <form onSubmit={submit} className="space-y-3" noValidate>
          <div className="flex items-center gap-3">
            <FruitIcon id={fruit.id} name={fruit.name} size={32} />
            <div>
              <div className="font-pixel text-xl">{fruit.name}</div>
              <div className="flex items-center gap-1 text-sm text-ink-2">
                <SeedIcon size={14} /> {price} each · you own {owned}
              </div>
            </div>
          </div>

          <fieldset>
            <legend className="sr-only">Buy or sell</legend>
            <div className="grid grid-cols-2 gap-2">
              {(['buy', 'sell'] as const).map((s) => (
                <label
                  key={s}
                  className={`btn-plank cursor-pointer py-1.5 text-center text-lg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${
                    side === s ? '!bg-accent !text-page' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="side"
                    value={s}
                    checked={side === s}
                    onChange={() => {
                      setSide(s);
                      setError(null);
                    }}
                    className="sr-only"
                  />
                  {sideLabel(s)}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor={ids.qty} className="mb-1 block text-sm text-ink-2">Shares</label>
            <div className="flex gap-1.5">
              <button type="button" aria-label="One fewer share" onClick={() => setQty(qty - 1)} className="btn-plank w-10 text-lg">−</button>
              <input
                id={ids.qty}
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={qtyText}
                onChange={(e) => {
                  setQtyText(e.target.value);
                  setError(null);
                }}
                aria-describedby={ids.msg}
                aria-invalid={error ? true : undefined}
                className={`tabular w-full min-w-0 px-2 py-1.5 text-center font-pixel text-lg ${control}`}
              />
              <button type="button" aria-label="One more share" onClick={() => setQty(qty + 1)} className="btn-plank w-10 text-lg">+</button>
              <button type="button" onClick={() => setQty(max)} disabled={max < 1} className="btn-plank px-3 text-sm">
                Max{max >= 1 ? ` ${max}` : ''}
              </button>
            </div>
          </div>

          <p id={ids.msg} aria-live="polite" className={`min-h-5 text-sm ${error ? 'text-down' : 'text-ink-2'}`}>
            {error ??
              (qty >= 1 && Number.isInteger(qty)
                ? `${qty} × ${price} = ${qty * price} Seeds`
                : 'Enter a whole number of shares')}
          </p>

          <button type="submit" className="btn-harvest w-full py-2 text-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
            Add order: {sideLabel(side)} {fruit.name}
          </button>
        </form>

        <div className="flex flex-col">
          <h3 className="mb-2 font-pixel text-base text-ink-2">Today's orders</h3>
          {queue.length === 0 ? (
            <p className="text-sm text-ink-2">
              Nothing queued yet. Orders run at today's prices when you end the day, and you can end it without trading.
            </p>
          ) : (
            <ul className="max-h-52 space-y-1.5 overflow-auto pr-1">
              {preview.rows.map(({ order, problem }, i) => {
                const f = fruits[order.slot]!;
                const label = `${sideLabel(order.side)} ${order.quantity} ${f.name}`;
                return (
                  <li key={i} className="flex items-center gap-2 rounded-md bg-panel-2 px-2 py-1 text-sm">
                    <FruitIcon id={f.id} name={f.name} size={32} />
                    <div className="flex-1">
                      <div className={problem ? 'text-ink-2 line-through' : ''}>{label}</div>
                      {problem && <div className="text-xs text-down">Won't run: {problem}</div>}
                    </div>
                    <span className="tabular font-pixel">
                      {order.side === 'buy' ? '−' : '+'}
                      {order.quantity * prices[order.slot]!}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUnqueue(i)}
                      aria-label={`Remove order: ${label}`}
                      className="rounded px-1.5 text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      ✕
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </Panel>
  );
}
