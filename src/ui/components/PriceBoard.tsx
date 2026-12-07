import type { Fruit, PriceHistory, Wallet } from '../../engine/types';
import { TREND_CLASS, TREND_GLYPH, change, formatPct, seriesColor, trend } from '../format';
import { FruitIcon } from './FruitIcon';
import { Sparkline } from './Sparkline';

interface Props {
  fruits: readonly Fruit[];
  prices: PriceHistory;
  wallet: Wallet;
  selectedSlot: number;
  onSelect: (slot: number) => void;
}

/** One card per fruit: today's price, move since yesterday, trend, shares owned. Click to trade it. */
export function PriceBoard({ fruits, prices, wallet, selectedSlot, onSelect }: Props) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5" aria-label="Fruit prices">
      {fruits.map((f) => {
        const history = prices[f.slot]!;
        const price = history[history.length - 1]!;
        const pct = change(history);
        const t = trend(pct);
        const owned = wallet.holdings[f.slot]?.shares ?? 0;
        const selected = f.slot === selectedSlot;
        return (
          <li key={f.slot}>
            <button
              type="button"
              onClick={() => onSelect(f.slot)}
              aria-pressed={selected}
              aria-label={`${f.name}: ${price} Seeds, ${pct === null ? 'no change yet' : `${formatPct(pct)} since yesterday`}${owned ? `, you own ${owned}` : ''}. Select to trade.`}
              className={`flex w-full flex-col gap-1 rounded-xl border bg-panel/95 p-3 text-left shadow-lg shadow-black/40 transition hover:bg-panel-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                selected ? 'border-accent ring-1 ring-accent' : 'border-line'
              }`}
            >
              <div className="flex items-center gap-2">
                <FruitIcon id={f.id} name={f.name} size={32} />
                <span className="flex items-center gap-1.5 font-semibold">
                  <span aria-hidden="true" className="inline-block h-0.5 w-3 rounded" style={{ background: seriesColor(f.slot) }} />
                  {f.name}
                </span>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="tabular text-2xl font-bold leading-tight">{price}</div>
                  <div className="text-xs text-ink-2">Seeds</div>
                </div>
                <Sparkline values={history} color={seriesColor(f.slot)} width={72} height={32} />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className={`tabular font-medium ${TREND_CLASS[t]}`}>
                  <span aria-hidden="true">{TREND_GLYPH[t]} </span>
                  {pct === null ? 'New' : formatPct(pct)}
                </span>
                <span className="text-ink-2">{owned ? `You own ${owned}` : ' '}</span>
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
