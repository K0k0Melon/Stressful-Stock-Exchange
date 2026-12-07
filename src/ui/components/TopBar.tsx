import type { ReactNode } from 'react';
import { SeedIcon } from './SeedIcon';

export type MarketPage = 'market' | 'charts' | 'rivals' | 'barn';

export const PAGES: { id: MarketPage; label: string }[] = [
  { id: 'market', label: 'Market' },
  { id: 'charts', label: 'Charts' },
  { id: 'rivals', label: 'Rivals' },
  { id: 'barn', label: 'Barn' },
];

interface Props {
  day: number;
  days: number;
  seeds: number;
  page: MarketPage;
  onPage: (page: MarketPage) => void;
  extra?: ReactNode;
}

/** Title sign, page tabs, day counter and the Seeds you hold (top right). */
export function TopBar({ day, days, seeds, page, onPage, extra }: Props) {
  return (
    <header className="wood-frame flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2">
      <h1 className="screen-heading font-pixel text-xl font-bold text-accent focus:outline-none" tabIndex={-1}>
        Stressful Stock Exchange
      </h1>

      <nav aria-label="Pages" className="order-last flex w-full gap-2 sm:order-none sm:w-auto">
        {PAGES.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onPage(p.id)}
            aria-current={page === p.id ? 'page' : undefined}
            className="btn-plank flex-1 px-4 py-1.5 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:flex-none"
          >
            {p.label}
          </button>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-3">
        <p className="font-pixel text-lg">
          <span className="sr-only">Today is </span>
          Day <strong className="text-accent">{day}</strong>
          <span className="text-ink-2">/{days}</span>
        </p>
        <p
          className="flex items-center gap-1.5 rounded-md border-2 border-wood-dark bg-panel-2 px-2.5 py-1"
          title="Seeds in hand"
        >
          <SeedIcon size={24} />
          <span className="font-pixel tabular text-xl font-bold" aria-hidden="true">
            {seeds}
          </span>
          <span className="sr-only">{seeds} Seeds in hand</span>
        </p>
        {extra}
      </div>
    </header>
  );
}
