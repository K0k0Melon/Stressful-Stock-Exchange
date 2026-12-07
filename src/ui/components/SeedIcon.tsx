/**
 * Placeholder pixel seedling for the Seeds currency (8×8 grid).
 * Swap in your own art any time: replace this component's body with an <img>.
 */
const PIXELS: [number, number, string][] = [
  // leaves
  [5, 0, '#7ed957'], [6, 0, '#7ed957'],
  [1, 1, '#7ed957'], [2, 1, '#5fbf3f'], [4, 1, '#5fbf3f'], [5, 1, '#5fbf3f'],
  [2, 2, '#3c8a2e'], [3, 2, '#5fbf3f'], [4, 2, '#3c8a2e'],
  [3, 3, '#3c8a2e'],
  // seed
  [2, 4, '#8a5426'], [3, 4, '#a8692e'], [4, 4, '#8a5426'],
  [1, 5, '#8a5426'], [2, 5, '#d08c4a'], [3, 5, '#a8692e'], [4, 5, '#a8692e'], [5, 5, '#8a5426'],
  [1, 6, '#8a5426'], [2, 6, '#a8692e'], [3, 6, '#a8692e'], [4, 6, '#a8692e'], [5, 6, '#8a5426'],
  [2, 7, '#5a361b'], [3, 7, '#5a361b'], [4, 7, '#5a361b'],
];

export function SeedIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true" className="shrink-0">
      {PIXELS.map(([x, y, fill]) => (
        <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill={fill} />
      ))}
    </svg>
  );
}
