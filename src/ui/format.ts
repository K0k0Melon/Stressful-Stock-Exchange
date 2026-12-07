/** Display helpers shared by the screens. */

/** Series colour per fruit slot. Follows the slot, never the rank. */
export const SERIES_COLORS = [
  'var(--color-series-1)',
  'var(--color-series-2)',
  'var(--color-series-3)',
  'var(--color-series-4)',
  'var(--color-series-5)',
] as const;

export const seriesColor = (slot: number): string => SERIES_COLORS[slot % SERIES_COLORS.length]!;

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
