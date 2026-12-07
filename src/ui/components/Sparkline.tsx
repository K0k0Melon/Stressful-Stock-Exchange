interface Props {
  values: readonly number[];
  color: string;
  width?: number;
  height?: number;
}

/** Tiny single-series trend line. Decorative: the card shows the numbers as text. */
export function Sparkline({ values, color, width = 96, height = 28 }: Props) {
  if (values.length < 2) {
    return (
      <svg width={width} height={height} aria-hidden="true">
        <line x1={0} x2={width} y1={height / 2} y2={height / 2} stroke="var(--color-axis)" strokeWidth={1} strokeDasharray="2 3" />
      </svg>
    );
  }
  const pad = 4;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (i: number) => pad + (i / (values.length - 1)) * (width - pad * 2);
  const y = (v: number) => height - pad - ((v - min) / span) * (height - pad * 2);
  const points = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const last = values.length - 1;

  return (
    <svg width={width} height={height} aria-hidden="true">
      <polyline points={points} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(last)} cy={y(values[last]!)} r={3} fill={color} stroke="var(--color-panel)" strokeWidth={2} />
    </svg>
  );
}
