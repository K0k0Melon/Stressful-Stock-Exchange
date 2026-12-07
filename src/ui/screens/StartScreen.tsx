import { FRUIT_POOL } from '../../engine/fruits';
import { DEFAULT_CONFIG } from '../../engine/config';
import { FruitIcon } from '../components/FruitIcon';

export function StartScreen({ onStart }: { onStart: () => void }) {
  const c = DEFAULT_CONFIG;
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-2xl border border-line bg-panel/95 p-6 shadow-2xl shadow-black/50 backdrop-blur-sm sm:p-8">
        <h1 className="screen-heading focus:outline-none text-3xl font-extrabold tracking-tight sm:text-4xl" tabIndex={-1}>
          Stressful Stock Exchange
        </h1>
        <p className="mt-2 text-ink-2">Ten days. Five fruits. Hidden rules. Finish with the most Seeds.</p>

        <ul className="mt-5 space-y-2 text-sm leading-relaxed">
          <li>🌱 You start with <strong>{c.startingSeeds} Seeds</strong> and trade whole shares of 5 fruits.</li>
          <li>📈 Buying pushes a fruit's price up tomorrow; selling pushes it down.</li>
          <li>🕵️ Secret market rules also move prices. Watch the charts and work them out.</li>
          <li>🏁 After Day {c.days}, everything you own is sold. Most Seeds wins.</li>
        </ul>

        <div className="mt-6">
          <p className="text-xs text-ink-2">Each market trades 5 of these fruits, picked at random:</p>
          <ul className="mt-2 flex flex-wrap gap-1" aria-label="Fruits that can appear">
            {FRUIT_POOL.map((f) => (
              <li key={f.id} title={f.name}>
                <FruitIcon id={f.id} name={f.name} size={32} decorative={false} />
              </li>
            ))}
          </ul>
        </div>

        <button
          type="button"
          onClick={onStart}
          className="mt-8 w-full rounded-lg bg-accent py-3 text-lg font-bold text-page hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Open the market
        </button>
      </div>
    </main>
  );
}
