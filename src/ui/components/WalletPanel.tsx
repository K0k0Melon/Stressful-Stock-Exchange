import { walletValue } from '../../engine/trading';
import type { Fruit, Wallet } from '../../engine/types';
import { TREND_CLASS, TREND_GLYPH, formatSigned, trend } from '../format';
import { FruitIcon } from './FruitIcon';
import { Panel } from './Panel';
import { SeedIcon } from './SeedIcon';

interface Props {
  fruits: readonly Fruit[];
  prices: readonly number[];
  wallet: Wallet;
  startingSeeds: number;
}

/** The fruit you own and what it's worth at today's prices. */
export function WalletPanel({ fruits, prices, wallet, startingSeeds }: Props) {
  const worth = walletValue(wallet, prices);
  const fruitValue = worth - wallet.seeds;
  const gain = worth - startingSeeds;
  const owned = fruits.filter((f) => (wallet.holdings[f.slot]?.shares ?? 0) > 0);
  const gt = trend(gain / startingSeeds);

  return (
    <Panel title="Your barn" titleId="barn-title">
      <dl className="grid grid-cols-3 gap-3">
        {[
          ['Seeds in hand', wallet.seeds],
          ['Fruit value', fruitValue],
          ['Total worth', worth],
        ].map(([label, value]) => (
          <div key={label} className="rounded-md bg-panel-2 px-3 py-2">
            <dt className="text-xs text-ink-2">{label}</dt>
            <dd className="flex items-center gap-1 font-pixel tabular text-2xl font-bold">
              <SeedIcon size={18} />
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <p className={`mt-2 text-sm ${TREND_CLASS[gt]}`}>
        <span aria-hidden="true">{TREND_GLYPH[gt]} </span>
        {formatSigned(gain)} Seeds since the market opened
      </p>

      {owned.length === 0 ? (
        <p className="mt-4 text-sm text-ink-2">Your barn is empty. Buy some fruit on the Market page.</p>
      ) : (
        <table className="tabular mt-4 w-full text-sm">
          <caption className="sr-only">Fruit you own</caption>
          <thead className="text-ink-2">
            <tr>
              <th scope="col" className="py-1 text-left font-medium">Fruit</th>
              <th scope="col" className="py-1 text-right font-medium">Shares</th>
              <th scope="col" className="py-1 text-right font-medium">Paid avg</th>
              <th scope="col" className="py-1 text-right font-medium">Worth now</th>
              <th scope="col" className="py-1 text-right font-medium">Gain</th>
            </tr>
          </thead>
          <tbody>
            {owned.map((f) => {
              const h = wallet.holdings[f.slot]!;
              const value = h.shares * prices[f.slot]!;
              const g = value - h.shares * h.avgCost;
              const t = trend(g / Math.max(1, h.shares * h.avgCost));
              return (
                <tr key={f.slot} className="border-t border-line">
                  <th scope="row" className="py-1 text-left font-normal">
                    <span className="flex items-center gap-2">
                      <FruitIcon id={f.id} name={f.name} size={32} />
                      {f.name}
                    </span>
                  </th>
                  <td className="py-1 text-right">{h.shares}</td>
                  <td className="py-1 text-right">{h.avgCost.toFixed(1)}</td>
                  <td className="py-1 text-right">{value}</td>
                  <td className={`py-1 text-right ${TREND_CLASS[t]}`}>
                    <span aria-hidden="true">{TREND_GLYPH[t]} </span>
                    {formatSigned(g)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Panel>
  );
}
