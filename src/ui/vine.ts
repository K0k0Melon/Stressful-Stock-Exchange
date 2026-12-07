/**
 * Geometry for the price-chart vines.
 *
 * Vines are smooth, but they must never mislead: the curve passes exactly through
 * every price and never bulges above or below its neighbours (monotone cubic
 * interpolation, Fritsch–Carlson). Leaves sit on the curve between days.
 */

export type Pt = readonly [number, number];

export interface Segment {
  p0: Pt;
  c1: Pt;
  c2: Pt;
  p1: Pt;
}

/** Monotone cubic Bézier segments through the points (x must increase). */
export function monotoneSegments(points: readonly Pt[]): Segment[] {
  const n = points.length;
  if (n < 2) return [];

  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(points[i + 1]![0] - points[i]![0]);
    slope.push((points[i + 1]![1] - points[i]![1]) / dx[i]!);
  }

  // Tangent at each point: 0 at turning points and flat runs, otherwise the harmonic mean.
  const m: number[] = new Array(n).fill(0);
  m[0] = slope[0]!;
  m[n - 1] = slope[n - 2]!;
  for (let i = 1; i < n - 1; i++) {
    const a = slope[i - 1]!;
    const b = slope[i]!;
    if (a * b <= 0) {
      m[i] = 0;
    } else {
      const w1 = 2 * dx[i]! + dx[i - 1]!;
      const w2 = dx[i]! + 2 * dx[i - 1]!;
      m[i] = (w1 + w2) / (w1 / a + w2 / b);
    }
  }
  // End tangents must not overshoot either.
  for (const [end, s] of [[0, slope[0]!], [n - 1, slope[n - 2]!]] as const) {
    if (m[end]! * s <= 0) m[end] = 0;
    else if (Math.abs(m[end]!) > 3 * Math.abs(s)) m[end] = 3 * s;
  }

  return Array.from({ length: n - 1 }, (_, i) => {
    const p0 = points[i]!;
    const p1 = points[i + 1]!;
    const h = dx[i]! / 3;
    return {
      p0,
      c1: [p0[0] + h, p0[1] + m[i]! * h] as const,
      c2: [p1[0] - h, p1[1] - m[i + 1]! * h] as const,
      p1,
    };
  });
}

/** SVG path data for the segments (a single dot's worth of path if there is one point). */
export function vinePath(points: readonly Pt[]): string {
  if (points.length === 0) return '';
  const f = (p: Pt) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const segs = monotoneSegments(points);
  if (segs.length === 0) return `M${f(points[0]!)}`;
  return `M${f(segs[0]!.p0)}` + segs.map((s) => ` C${f(s.c1)} ${f(s.c2)} ${f(s.p1)}`).join('');
}

/** Point on a segment at t ∈ [0, 1]. */
export function pointAt(s: Segment, t: number): Pt {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [
    a * s.p0[0] + b * s.c1[0] + c * s.c2[0] + d * s.p1[0],
    a * s.p0[1] + b * s.c1[1] + c * s.c2[1] + d * s.p1[1],
  ];
}

/** Direction of travel at t, in degrees (SVG: y grows downward). */
export function angleAt(s: Segment, t: number): number {
  const u = 1 - t;
  const dx = 3 * u * u * (s.c1[0] - s.p0[0]) + 6 * u * t * (s.c2[0] - s.c1[0]) + 3 * t * t * (s.p1[0] - s.c2[0]);
  const dy = 3 * u * u * (s.c1[1] - s.p0[1]) + 6 * u * t * (s.c2[1] - s.c1[1]) + 3 * t * t * (s.p1[1] - s.c2[1]);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

/**
 * Spreads labels vertically so none overlap: each keeps at least `gap` from its
 * neighbours, stays within [min, max], and moves as little as it can.
 * Returns positions in the same order as the input.
 */
export function dodge(ys: readonly number[], gap: number, min: number, max: number): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  const out = order.map((o) => Math.min(max, Math.max(min, o.y)));
  for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i]!, out[i - 1]! + gap);
  // If the stack ran off the bottom, push it back up.
  const overflow = out[out.length - 1]! - max;
  if (overflow > 0) for (let i = 0; i < out.length; i++) out[i] = out[i]! - overflow;
  for (let i = out.length - 2; i >= 0; i--) out[i] = Math.min(out[i]!, out[i + 1]! - gap);
  const result = new Array<number>(ys.length);
  order.forEach((o, k) => (result[o.i] = out[k]!));
  return result;
}

/**
 * Round ticks (steps of 1, 2 or 5 × 10^k) covering [lo, hi]. The axis zooms to the
 * prices actually seen so vines spread apart, but never to less than `minSpan`,
 * so a 1-Seed wobble doesn't look like a crash.
 */
export function niceTicks(lo: number, hi: number, count = 4, minSpan = 8): number[] {
  if (hi - lo < minSpan) {
    const mid = (lo + hi) / 2;
    lo = mid - minSpan / 2;
    hi = mid + minSpan / 2;
  }
  lo = Math.max(0, lo);
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const start = Math.floor(lo / step) * step;
  const end = Math.ceil(hi / step) * step;
  return Array.from({ length: Math.round((end - start) / step) + 1 }, (_, i) => start + i * step);
}
