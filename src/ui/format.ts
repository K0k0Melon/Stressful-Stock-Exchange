/** Display helpers shared by the screens. */

/**
 * Each fruit's own colour, used for its vine on the chart and its key on the stall.
 * Picked inside each fruit's natural hue, then spread as far apart as possible and
 * checked for at least 3:1 contrast on the chalkboard (#23332a). Similar fruits
 * (Banana/Lemon, Orange/Mango, Strawberry/Cranberry) are told apart by lightness,
 * and every vine also carries its fruit icon, so colour is never the only cue.
 */
export const FRUIT_COLORS: Readonly<Record<string, string>> = {
  banana: '#fee561',
  lemon: '#b8cd08',
  pear: '#7daf5f',
  pineapple: '#14915d',
  orange: '#fe9d26',
  mango: '#e36b2f',
  strawberry: '#ee0b44',
  cranberry: '#d95e9c',
  coconut: '#f5e9d9',
};

/** Fallback for a fruit added to the pool without a colour yet. */
export const fruitColor = (id: string): string => FRUIT_COLORS[id] ?? '#b9c4b2';

/** Fractional change between two prices, or null when there's nothing to compare. */
export function change(history: readonly number[], index = history.length - 1): number | null {
  if (index < 1) return null;
  const prev = history[index - 1]!;
  return prev === 0 ? null : history[index]! / prev - 1;
}

/** "+12%", "−8%", "0%" (uses a real minus sign). */
export function formatPct(pct: number): string {
  const rounded = Math.round(pct * 100);
  if (rounded === 0) return '0%';
  return `${rounded > 0 ? '+' : '−'}${Math.abs(rounded)}%`;
}

/** "+5", "−3", "0" */
export function formatSigned(n: number): string {
  const r = Math.round(n);
  if (r === 0) return '0';
  return `${r > 0 ? '+' : '−'}${Math.abs(r)}`;
}

export type Trend = 'up' | 'down' | 'flat';

export function trend(value: number | null): Trend {
  if (value === null || Math.round(value * 100) === 0) return 'flat';
  return value > 0 ? 'up' : 'down';
}

export const TREND_GLYPH: Record<Trend, string> = { up: '▲', down: '▼', flat: '■' };
export const TREND_CLASS: Record<Trend, string> = {
  up: 'text-up',
  down: 'text-down',
  flat: 'text-ink-2',
};

/** Axis label for a price-history index: 0..days-1 → "D1".."D10", days → "End". */
export function dayLabel(index: number, days: number): string {
  return index >= days ? 'End' : `D${index + 1}`;
}

export function dayLabelLong(index: number, days: number): string {
  return index >= days ? 'Closing price' : `Day ${index + 1}`;
}
