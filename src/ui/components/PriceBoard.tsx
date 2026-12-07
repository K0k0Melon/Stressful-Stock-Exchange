import type { Fruit, PriceHistory, Wallet } from '../../engine/types';
import { TREND_CLASS, TREND_GLYPH, change, formatPct, seriesColor, trend } from '../format';
import { FruitIcon } from './FruitIcon';
import { SeedIcon } from './SeedIcon';

interface Props {
  fruits: readonly Fruit[];
  prices: PriceHistory;
  wallet: Wallet;
  selectedSlot: number;
  onSelect: (slot: number) => void;
}

/** One stall sign per fruit: art, today's price and its move. Click a stall to trade that fruit. */
export function PriceBoard({ fruits, prices, wallet, selectedSlot, onSelect }: Props) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5" aria-label="Fruit stalls">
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
              aria-label={`${f.name}: ${price} Seeds, ${pct === null ? 'no change yet' : `${formatPct(pct)} since yesterday`}${owned ? `, you own ${owned}` : ''}`}
              className={`wood-frame flex w-full flex-col items-center gap-1 px-2 pt-3 pb-2 text-center transition-transform hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-accent ${
                selected ? '!border-accent -translate-y-1' : ''
              }`}
            >
              <FruitIcon id={f.id} name={f.name} size={64} />
              <span className="flex items-center gap-1.5 font-pixel text-lg">
                <span aria-hidden="true" className="inline-block h-1 w-3 rounded-sm" style={{ background: seriesColor(f.slot) }} />
                {f.name}
              </span>
              <span className="flex items-center gap-1 font-pixel tabular text-3xl font-bold leading-none">
                <SeedIcon size={20} />
                {price}
              </span>
              <span className={`tabular text-sm font-medium ${TREND_CLASS[t]}`}>
                <span aria-hidden="true">{TREND_GLYPH[t]} </span>
                {pct === null ? 'Opening price' : formatPct(pct)}
              </span>
              <span className="min-h-5 text-xs text-ink-2">{owned ? `You own ${owned}` : ''}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
