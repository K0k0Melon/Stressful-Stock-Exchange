import { fruitArt } from '../assets';

interface Props {
  id: string;
  name: string;
  /** Rendered size in CSS pixels. Multiples of 32 keep the pixel art crisp. */
  size?: number;
  /** Decorative when the fruit's name is already shown as text next to it. */
  decorative?: boolean;
}

/** Pixel-art fruit, or a labelled placeholder box when the art is missing. */
export function FruitIcon({ id, name, size = 32, decorative = true }: Props) {
  const src = fruitArt[id];
  if (!src) {
    return (
      <span
        role={decorative ? undefined : 'img'}
        aria-label={decorative ? undefined : name}
        aria-hidden={decorative || undefined}
        style={{ width: size, height: size }}
        className="inline-flex shrink-0 items-center justify-center rounded bg-panel-2 text-xs font-bold text-ink-2"
      >
        {name.slice(0, 2)}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={decorative ? '' : name}
      width={size}
      height={size}
      className="pixelated shrink-0"
      draggable={false}
    />
  );
}
