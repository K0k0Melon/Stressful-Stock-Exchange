import { walletValue } from '../../engine/trading';
import type { Fruit, Wallet } from '../../engine/types';
import { TREND_CLASS, TREND_GLYPH, formatSigned, trend } from '../format';
import { FruitIcon } from './FruitIcon';
import { Panel } from './Panel';

interface Props {
  fruits: readonly Fruit[];
  prices: readonly number[];
  wallet: Wallet;
  startingSeeds: number;
}

/** Seeds, shares owned, and what everything is worth at today's prices. */
export function WalletPanel({ fruits, prices, wallet, startingSeeds }: Props) {
  const worth = walletValue(wallet, prices);
  const gain = worth - startingSeeds;
  const owned = fruits.filter((f) => (wallet.holdings[f.slot]?.shares ?? 0) > 0);
  const gt = trend(gain / startingSeeds);

  return (
    <Panel title="Your wallet" titleId="wallet-title">
      <dl className="grid grid-cols-2 gap-3">
        <div>
          <dt className="text-xs text-ink-2">Seeds</dt>
          <dd className="tabular text-2xl font-bold">{wallet.seeds}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-2">Total worth</dt>
          <dd className="tabular text-2xl font-bold">
            {worth}{' '}
            <span className={`text-sm font-medium ${TREND_CLASS[gt]}`}>
              <span aria-hidden="true">{TREND_GLYPH[gt]} </span>
              {formatSigned(gain)}
            </span>
          </dd>
        </div>
      </dl>

      {owned.length === 0 ? (
        <p className="mt-3 text-sm text-ink-2">You don't own any fruit yet.</p>
      ) : (
        <table className="tabular mt-3 w-full text-sm">
          <caption className="sr-only">Shares you own</caption>
          <thead className="text-ink-2">
            <tr>
              <th scope="col" className="py-1 text-left font-medium">Fruit</th>
              <th scope="col" className="py-1 text-right font-medium">Shares</th>
              <th scope="col" className="py-1 text-right font-medium">Paid avg</th>
              <th scope="col" className="py-1 text-right font-medium">Value</th>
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
                    <span className="flex items-center gap-1.5">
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
