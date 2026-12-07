/**
 * Single manifest for all user-made art (GAME_SPEC §10).
 * Fruits: any `src/assets/fruits/<Name>Stock.png` is picked up automatically as id `<name>`.
 * Missing art falls back to a labelled placeholder in the components.
 */
import backgroundVideo from '../assets/background/farm-loop.mp4';
import backgroundStill from '../assets/background/farm-still.jpg';

const fruitFiles = import.meta.glob<string>('../assets/fruits/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** fruit id (e.g. "banana") → image URL */
export const fruitArt: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(fruitFiles).map(([path, url]) => {
    const file = path.split('/').pop()!;
    const id = file.replace(/Stock\.png$/i, '').replace(/\.png$/i, '').toLowerCase();
    return [id, url];
  }),
);

export const background = {
  /** Looping farm animation, audio removed. */
  video: backgroundVideo,
  /** First frame, shown when motion is off or before the video loads. */
  still: backgroundStill,
};
