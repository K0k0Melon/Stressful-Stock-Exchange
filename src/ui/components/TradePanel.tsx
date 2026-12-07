import { useId, useState, type FormEvent } from 'react';
import { executeOrder, validateOrder } from '../../engine/trading';
import type { Fruit, Order, OrderSide, Wallet } from '../../engine/types';
import { FruitIcon } from './FruitIcon';
import { Panel } from './Panel';

interface Props {
  fruits: readonly Fruit[];
  /** Today's prices, indexed by slot. */
  prices: readonly number[];
  wallet: Wallet;
  queue: readonly Order[];
  selectedSlot: number;
  day: number;
  days: number;
  onSelect: (slot: number) => void;
  onQueue: (order: Order) => void;
  onUnqueue: (index: number) => void;
  onEndDay: () => void;
}

interface QueuedPreview {
  order: Order;
  /** Why it won't run, or null if it will. */
  problem: string | null;
}

/** Runs the queue against the wallet, in order, without touching game state. */
function previewQueue(wallet: Wallet, queue: readonly Order[], prices: readonly number[]) {
  let current = wallet;
  const rows: QueuedPreview[] = queue.map((order) => {
    const problem = validateOrder(current, order, prices);
    if (!problem) current = executeOrder(current, order, prices);
    return { order, problem };
  });
  return { wallet: current, rows };
}

const sideLabel = (side: OrderSide) => (side === 'buy' ? 'Buy' : 'Sell');

export function TradePanel(props: Props) {
  const { fruits, prices, wallet, queue, selectedSlot, day, days, onSelect, onQueue, onUnqueue, onEndDay } = props;
  const [side, setSide] = useState<OrderSide>('buy');
  const [qtyText, setQtyText] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const ids = { fruit: useId(), qty: useId(), msg: useId(), title: useId() };

  const preview = previewQueue(wallet, queue, prices);
  const fruit = fruits[selectedSlot]!;
  const price = prices[selectedSlot]!;
  const qty = Number(qtyText);
  const max =
    side === 'buy'
      ? Math.floor(preview.wallet.seeds / price)
      : (preview.wallet.holdings[selectedSlot]?.shares ?? 0);
  const total = Number.isFinite(qty) ? qty * price : 0;
  const isLastDay = day >= days;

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

  return (
    <Panel title={`Trade · Day ${day} of ${days}`} titleId={ids.title}>
      <form onSubmit={submit} className="space-y-3" noValidate>
        <div>
          <label htmlFor={ids.fruit} className="mb-1 block text-sm text-ink-2">Fruit</label>
          <div className="flex items-center gap-2">
            <FruitIcon id={fruit.id} name={fruit.name} size={32} />
            <select
              id={ids.fruit}
              value={selectedSlot}
              onChange={(e) => {
                onSelect(Number(e.target.value));
                setError(null);
              }}
              className="flex-1 rounded-md border border-line bg-panel-2 px-2 py-2 focus-visible:outline-2 focus-visible:outline-accent"
            >
              {fruits.map((f) => (
                <option key={f.slot} value={f.slot}>
                  {f.name} — {prices[f.slot]} Seeds
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset>
          <legend className="mb-1 text-sm text-ink-2">Action</legend>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-panel-2 p-1">
            {(['buy', 'sell'] as const).map((s) => (
              <label
                key={s}
                className={`cursor-pointer rounded-md py-1.5 text-center font-semibold has-focus-visible:outline-2 has-focus-visible:outline-accent ${
                  side === s ? 'bg-ink text-page' : 'text-ink-2 hover:text-ink'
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
          <div className="flex gap-1">
            <button type="button" aria-label="One fewer share" onClick={() => setQty(qty - 1)} className="w-10 rounded-md border border-line bg-panel-2 text-lg hover:bg-grid focus-visible:outline-2 focus-visible:outline-accent">−</button>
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
              className="tabular w-full min-w-0 rounded-md border border-line bg-panel-2 px-2 py-2 text-center focus-visible:outline-2 focus-visible:outline-accent"
            />
            <button type="button" aria-label="One more share" onClick={() => setQty(qty + 1)} className="w-10 rounded-md border border-line bg-panel-2 text-lg hover:bg-grid focus-visible:outline-2 focus-visible:outline-accent">+</button>
            <button
              type="button"
              onClick={() => setQty(max)}
              disabled={max < 1}
              className="rounded-md border border-line bg-panel-2 px-3 text-sm hover:bg-grid focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-40"
            >
              Max{max >= 1 ? ` (${max})` : ''}
            </button>
          </div>
        </div>

        <p id={ids.msg} aria-live="polite" className={`min-h-5 text-sm ${error ? 'text-down' : 'text-ink-2'}`}>
          {error ?? (qty >= 1 && Number.isInteger(qty) ? `${qty} × ${price} = ${total} Seeds` : 'Enter a whole number of shares')}
        </p>

        <button
          type="submit"
          className="w-full rounded-lg border border-line bg-panel-2 py-2 font-semibold hover:bg-grid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Add order: {sideLabel(side)} {fruit.name}
        </button>
      </form>

      <div className="mt-4">
        <h3 className="mb-2 text-sm text-ink-2">Today's orders</h3>
        {queue.length === 0 ? (
          <p className="text-sm text-ink-2">No orders yet. You can also end the day without trading.</p>
        ) : (
          <ul className="space-y-1.5">
            {preview.rows.map(({ order, problem }, i) => {
              const f = fruits[order.slot]!;
              const label = `${sideLabel(order.side)} ${order.quantity} ${f.name}`;
              return (
                <li key={i} className="flex items-center gap-2 rounded-md bg-panel-2 px-2 py-1.5 text-sm">
                  <FruitIcon id={f.id} name={f.name} size={32} />
                  <div className="flex-1">
                    <div className={problem ? 'text-ink-2 line-through' : ''}>
                      {label} <span className="text-ink-2">@ {prices[order.slot]}</span>
                    </div>
                    {problem && <div className="text-xs text-down">Won't run: {problem}</div>}
                  </div>
                  <span className="tabular font-medium">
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

      <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-sm">
        <span className="text-ink-2">Seeds after orders</span>
        <span className="tabular text-lg font-bold">{preview.wallet.seeds}</span>
      </div>

      <button
        type="button"
        onClick={onEndDay}
        className="mt-3 w-full rounded-lg bg-accent py-3 text-lg font-bold text-page hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        {isLastDay ? `End Day ${day} & cash out` : `End Day ${day}`}
      </button>
    </Panel>
  );
}
