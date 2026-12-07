import { useEffect, useId, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { Fruit, PriceHistory } from '../../engine/types';
import { dayLabel, dayLabelLong, fruitColor } from '../format';
import { angleAt, dodge, monotoneSegments, niceTicks, pointAt, vinePath, type Pt } from '../vine';
import { FruitIcon } from './FruitIcon';
import { fruitArt } from '../assets';

interface Props {
  fruits: readonly Fruit[];
  prices: PriceHistory;
  /** Number of trading days; the x-axis always spans the whole game plus the close. */
  days: number;
  height?: number;
}

const MARGIN = { left: 40, right: 56, top: 20, bottom: 30 };
const ICON = 32;
const LEAF_FILL = '#6fbf4a';
const LEAF_EDGE = '#2f5e23';
/** A small leaf pointing along +x from the origin. */
const LEAF_PATH = 'M0,0 C2.5,-4 7,-4.5 10,0 C7,4.5 2.5,4 0,0 Z';

/** Tracks an element's width. A callback ref, so it re-attaches if the element remounts. */
function useElementWidth<T extends HTMLElement>(fallback: number) {
  const [el, setEl] = useState<T | null>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.max(280, Math.floor(entry.contentRect.width)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return [setEl, width] as const;
}

/**
 * Price history drawn as fruit vines: one vine per fruit in that fruit's colour,
 * with its icon at the tip. Hover, or focus + arrow keys, reads every price for a day;
 * the legend highlights one fruit; a table view gives the same numbers without the chart.
 */
export function PriceChart({ fruits, prices, days, height = 320 }: Props) {
  const [wrapRef, width] = useElementWidth<HTMLDivElement>(720);
  const [active, setActive] = useState<number | null>(null);
  const [highlight, setHighlight] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const tableId = useId();
  const hintId = useId();

  const points = prices[0]?.length ?? 0;
  const lastIndex = points - 1;
  const innerW = width - MARGIN.left - MARGIN.right;
  const innerH = height - MARGIN.top - MARGIN.bottom;
  const all = prices.flat();
  const ticks = niceTicks(Math.min(...all) - 1, Math.max(...all) + 1);
  const yMin = ticks[0]!;
  const yMax = ticks[ticks.length - 1]!;

  const x = (i: number) => MARGIN.left + (i / days) * innerW;
  const y = (v: number) => MARGIN.top + innerH - ((v - yMin) / (yMax - yMin)) * innerH;

  // Fruit icons at the vine tips, nudged apart so they never overlap.
  const tipY = fruits.map((f) => y(prices[f.slot]![lastIndex]!));
  const iconY = dodge(tipY, ICON + 2, MARGIN.top, MARGIN.top + innerH);
  const iconX = x(lastIndex) + 12;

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

  const dim = (slot: number) => (highlight !== null && highlight !== slot ? 0.18 : 1);
  const tooltipLeft = active === null ? 0 : x(active) + 14;
  const flip = tooltipLeft + 180 > width;

  // Draw the highlighted vine last so it sits on top.
  const drawOrder = [...fruits].sort((a, b) => (a.slot === highlight ? 1 : 0) - (b.slot === highlight ? 1 : 0));

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <ul className="flex flex-wrap gap-2" aria-label="Fruits on the chart. Select one to highlight its vine.">
          {fruits.map((f) => (
            <li key={f.slot}>
              <button
                type="button"
                aria-pressed={highlight === f.slot}
                onClick={() => setHighlight((h) => (h === f.slot ? null : f.slot))}
                className={`flex items-center gap-1.5 rounded-md border-2 py-0.5 pr-2.5 pl-1 text-sm transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  highlight === f.slot ? 'border-accent bg-panel-2' : 'border-transparent hover:bg-panel-2'
                }`}
                style={{ opacity: dim(f.slot) === 1 ? 1 : 0.6 }}
              >
                <FruitIcon id={f.id} name={f.name} size={ICON} />
                <span aria-hidden="true" className="inline-block h-1 w-4 rounded-full" style={{ background: fruitColor(f.id) }} />
                {f.name}
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setShowTable((s) => !s)}
          aria-expanded={showTable}
          aria-controls={tableId}
          className="btn-plank px-3 py-1 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {showTable ? 'Show chart' : 'Show table'}
        </button>
      </div>

      {showTable ? (
        <div id={tableId} className="max-h-80 overflow-auto rounded-md border-2 border-wood-dark">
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
                <line x1={MARGIN.left} x2={width - MARGIN.right + 8} y1={y(t)} y2={y(t)} stroke={t === yMin ? "var(--color-axis)" : "var(--color-grid)"} strokeWidth={1} strokeDasharray={t === yMin ? undefined : "2 4"} />
                <text x={MARGIN.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={12} fill="var(--color-ink-2)" className="tabular">{t}</text>
              </g>
            ))}
            {Array.from({ length: days + 1 }, (_, i) => (
              <text key={i} x={x(i)} y={height - 9} textAnchor="middle" fontSize={12} fill={i <= lastIndex ? 'var(--color-ink-2)' : 'var(--color-axis)'}>
                {dayLabel(i, days)}
              </text>
            ))}

            {active !== null && (
              <line x1={x(active)} x2={x(active)} y1={MARGIN.top} y2={MARGIN.top + innerH} stroke="var(--color-ink-2)" strokeWidth={1} />
            )}

            {drawOrder.map((f) => {
              const pts: Pt[] = prices[f.slot]!.map((v, i) => [x(i), y(v)] as const);
              const color = fruitColor(f.id);
              const segs = monotoneSegments(pts);
              const markAt = active ?? lastIndex;
              return (
                <g key={f.slot} opacity={dim(f.slot)} style={{ transition: 'opacity 150ms' }}>
                  {/* Dark under-stroke keeps each vine readable where vines cross. */}
                  <path d={vinePath(pts)} fill="none" stroke="#10190f" strokeOpacity={0.7} strokeWidth={6} strokeLinecap="round" />
                  <path d={vinePath(pts)} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />
                  {segs.map((s, i) => {
                    if (s.p1[0] - s.p0[0] < 26) return null;
                    const [lx, ly] = pointAt(s, 0.5);
                    const side = (i + f.slot) % 2 === 0 ? -1 : 1;
                    return (
                      <path
                        key={i}
                        d={LEAF_PATH}
                        transform={`translate(${lx.toFixed(1)},${ly.toFixed(1)}) rotate(${(angleAt(s, 0.5) + side * 55).toFixed(0)})`}
                        fill={LEAF_FILL}
                        stroke={LEAF_EDGE}
                        strokeWidth={1}
                      />
                    );
                  })}
                  {pts.map(([px, py], i) => (
                    <circle
                      key={i}
                      cx={px}
                      cy={py}
                      r={i === markAt ? 5.5 : 3.5}
                      fill={color}
                      stroke="#10190f"
                      strokeWidth={2}
                    />
                  ))}
                </g>
              );
            })}

            {/* Fruit icons at the tip of each vine, with a short tendril when nudged. */}
            {fruits.map((f, k) => {
              const ty = tipY[k]!;
              const iy = iconY[k]!;
              const src = fruitArt[f.id];
              return (
                <g key={f.slot} opacity={dim(f.slot)}>
                  {Math.abs(iy - ty) > 3 && (
                    <path
                      d={`M${x(lastIndex) + 6},${ty} C${iconX - 2},${ty} ${iconX - 6},${iy} ${iconX},${iy}`}
                      fill="none"
                      stroke={fruitColor(f.id)}
                      strokeWidth={1.5}
                      strokeDasharray="2 2"
                    />
                  )}
                  {src ? (
                    <image href={src} x={iconX} y={iy - ICON / 2} width={ICON} height={ICON} style={{ imageRendering: 'pixelated' }} />
                  ) : (
                    <circle cx={iconX + ICON / 2} cy={iy} r={10} fill={fruitColor(f.id)} />
                  )}
                </g>
              );
            })}
          </svg>

          {active !== null && (
            <div
              className="pointer-events-none absolute top-2 z-10 min-w-40 rounded-md border-2 border-wood-dark bg-panel-2 px-3 py-2 text-sm shadow-lg"
              style={flip ? { right: width - x(active) + 14 } : { left: tooltipLeft }}
              aria-live="polite"
            >
              <div className="mb-1 font-pixel text-base text-accent">{dayLabelLong(active, days)}</div>
              <ul className="space-y-0.5">
                {[...fruits]
                  .sort((a, b) => prices[b.slot]![active]! - prices[a.slot]![active]!)
                  .map((f) => (
                    <li key={f.slot} className="flex items-center gap-2">
                      <FruitIcon id={f.id} name={f.name} size={ICON} />
                      <strong className="tabular w-7 text-right font-pixel text-lg">{prices[f.slot]![active]}</strong>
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
