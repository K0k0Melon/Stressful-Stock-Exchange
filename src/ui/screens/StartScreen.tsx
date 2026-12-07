import { DEFAULT_CONFIG } from '../../engine/config';
import { FRUIT_POOL } from '../../engine/fruits';
import { FruitIcon } from '../components/FruitIcon';
import { SeedIcon } from '../components/SeedIcon';

export function StartScreen({ onStart }: { onStart: () => void }) {
  const c = DEFAULT_CONFIG;
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="wood-frame w-full max-w-lg p-6 text-center sm:p-8">
        <h1 className="screen-heading font-pixel text-4xl leading-tight font-bold text-accent focus:outline-none sm:text-5xl" tabIndex={-1}>
          Stressful Stock Exchange
        </h1>
        <p className="mt-3 font-pixel text-lg">Ten days. Five fruits. Hidden rules.</p>

        <ul className="mx-auto mt-5 max-w-sm space-y-2 text-left text-sm leading-relaxed text-ink-2">
          <li className="flex items-start gap-2">
            <SeedIcon size={16} />
            <span>Start with <strong className="text-ink">{c.startingSeeds} Seeds</strong> and trade whole shares of fruit.</span>
          </li>
          <li>Buying pushes a fruit's price up tomorrow. Selling pushes it down.</li>
          <li>Secret market rules move prices too. Watch the charts and work them out.</li>
          <li>After Day {c.days}, everything you own is sold. Most Seeds wins.</li>
        </ul>

        <ul className="mt-6 flex flex-wrap justify-center gap-1" aria-label="Fruits that can appear (5 per market)">
          {FRUIT_POOL.map((f) => (
            <li key={f.id} title={f.name}>
              <FruitIcon id={f.id} name={f.name} size={32} decorative={false} />
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onStart}
          className="btn-harvest mt-8 w-full py-3 text-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Open the market
        </button>
      </div>
    </main>
  );
}
