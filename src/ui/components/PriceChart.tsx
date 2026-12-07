import { useEffect, useId, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { Fruit, PriceHistory } from '../../engine/types';
import { dayLabel, dayLabelLong, seriesColor } from '../format';

interface Props {
  fruits: readonly Fruit[];
  prices: PriceHistory;
  /** Number of trading days; the x-axis always spans the whole game plus the close. */
  days: number;
  height?: number;
}

const MARGIN = { left: 40, right: 16, top: 12, bottom: 28 };

/** Tracks an element's width. A callback ref, so it re-attaches if the element remounts. */
function useElementWidth<T extends HTMLElement>(fallback: number) {
  const [el, setEl] = useState<T | null>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.max(240, Math.floor(entry.contentRect.width)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return [setEl, width] as const;
}

/** Round step (1, 2 or 5 × 10^k) giving about `count` ticks from 0 to max. */
function niceTicks(max: number, count = 4): number[] {
  const raw = Math.max(max, 1) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
}

/**
 * Price history of every fruit: one line per fruit, coloured by slot.
 * Hover or focus + arrow keys show every fruit's price for a day; a table view
 * gives the same numbers without the chart.
 */
export function PriceChart({ fruits, prices, days, height = 260 }: Props) {
  const [wrapRef, width] = useElementWidth<HTMLDivElement>(640);
  const [active, setActive] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const tableId = useId();
  const hintId = useId();

  const points = prices[0]?.length ?? 0;
  const lastIndex = points - 1;
  const innerW = width - MARGIN.left - MARGIN.right;
  const innerH = height - MARGIN.top - MARGIN.bottom;
  const ticks = niceTicks(Math.max(...prices.flat()) * 1.1);
  const yMax = ticks[ticks.length - 1]!;

  const x = (i: number) => MARGIN.left + (i / days) * innerW;
  const y = (v: number) => MARGIN.top + innerH - (v / yMax) * innerH;

  const indexAt = (clientX: number, rect: DOMRect) => {
    const i = Math.round(((clientX - rect.left - MARGIN.left) / innerW) * days);
    return Math.min(lastIndex, Math.max(0, i));
  };

  const onPointerMove = (e: PointerEvent<SVGSVGElement>) =>
    setActive(indexAt(e.clientX, e.currentTarget.getBoundingClientRect()));

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const current = active ?? lastIndex;
    const next =
      e.key === 'ArrowLeft' ? current - 1
      : e.key === 'ArrowRight' ? current + 1
      : e.key === 'Home' ? 0
      : e.key === 'End' ? lastIndex
      : null;
    if (next === null) return;
    e.preventDefault();
    setActive(Math.min(lastIndex, Math.max(0, next)));
  };

  const tooltipLeft = active === null ? 0 : x(active) + 12;
  const flip = tooltipLeft + 170 > width;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label="Legend">
          {fruits.map((f) => (
            <li key={f.slot} className="flex items-center gap-1.5">
              <span aria-hidden="true" className="inline-block h-0.5 w-4 rounded" style={{ background: seriesColor(f.slot) }} />
              {f.name}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setShowTable((s) => !s)}
          aria-expanded={showTable}
          aria-controls={tableId}
          className="rounded-md border border-line px-2.5 py-1 text-xs text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          {showTable ? 'Show chart' : 'Show table'}
        </button>
      </div>

      {showTable ? (
        <div id={tableId} className="max-h-72 overflow-auto rounded-md border border-line">
          <table className="tabular w-full text-sm">
            <caption className="sr-only">Price of each fruit by day, in Seeds</caption>
            <thead className="sticky top-0 bg-panel-2 text-ink-2">
              <tr>
                <th scope="col" className="px-2 py-1.5 text-left font-medium">Day</th>
                {fruits.map((f) => (
                  <th key={f.slot} scope="col" className="px-2 py-1.5 text-right font-medium">{f.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: points }, (_, i) => (
                <tr key={i} className="border-t border-line">
                  <th scope="row" className="px-2 py-1 text-left font-normal text-ink-2">{dayLabelLong(i, days)}</th>
                  {fruits.map((f) => (
                    <td key={f.slot} className="px-2 py-1 text-right">{prices[f.slot]![i]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          ref={wrapRef}
          className="relative rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          tabIndex={0}
          role="group"
          aria-label="Price history chart"
          aria-describedby={hintId}
          onKeyDown={onKeyDown}
          onFocus={() => setActive((a) => a ?? lastIndex)}
          onBlur={() => setActive(null)}
        >
          <p id={hintId} className="sr-only">
            Use the left and right arrow keys to read every fruit's price on each day, or choose Show table.
          </p>
          <svg
            width={width}
            height={height}
            aria-hidden="true"
            className="block touch-none"
            onPointerMove={onPointerMove}
            onPointerDown={onPointerMove}
            onPointerLeave={() => setActive(null)}
          >
            {ticks.map((t) => (
              <g key={t}>
                <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? 'var(--color-axis)' : 'var(--color-grid)'} strokeWidth={1} />
                <text x={MARGIN.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--color-ink-2)" className="tabular">{t}</text>
              </g>
            ))}
            {Array.from({ length: days + 1 }, (_, i) => (
              <text key={i} x={x(i)} y={height - 8} textAnchor="middle" fontSize={11} fill={i <= lastIndex ? 'var(--color-ink-2)' : 'var(--color-axis)'}>
                {dayLabel(i, days)}
              </text>
            ))}

            {active !== null && (
              <line x1={x(active)} x2={x(active)} y1={MARGIN.top} y2={MARGIN.top + innerH} stroke="var(--color-ink-2)" strokeWidth={1} />
            )}

            {fruits.map((f) => {
              const series = prices[f.slot]!;
              const path = series.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
              const markAt = active ?? lastIndex;
              return (
                <g key={f.slot}>
                  <path d={path} fill="none" stroke={seriesColor(f.slot)} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                  <circle cx={x(markAt)} cy={y(series[markAt]!)} r={4} fill={seriesColor(f.slot)} stroke="var(--color-panel)" strokeWidth={2} />
                </g>
              );
            })}
          </svg>

          {active !== null && (
            <div
              className="pointer-events-none absolute top-2 z-10 min-w-36 rounded-md border border-line bg-panel-2 px-3 py-2 text-sm shadow-lg"
              style={flip ? { right: width - x(active) + 12 } : { left: tooltipLeft }}
              aria-live="polite"
            >
              <div className="mb-1 text-xs text-ink-2">{dayLabelLong(active, days)}</div>
              <ul>
                {fruits.map((f) => (
                  <li key={f.slot} className="flex items-center gap-2">
                    <span aria-hidden="true" className="inline-block h-0.5 w-3 rounded" style={{ background: seriesColor(f.slot) }} />
                    <strong className="tabular w-8 text-right font-semibold">{prices[f.slot]![active]}</strong>
                    <span className="text-ink-2">{f.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
