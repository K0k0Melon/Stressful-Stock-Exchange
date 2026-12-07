/**
 * Single manifest for all user-made art (GAME_SPEC §10).
 * Fruits: any `src/assets/fruits/<Name>Stock.png` is picked up automatically as id `<name>`.
 * Missing art falls back to a labelled placeholder in the components.
 */
import backgroundVideo from '../assets/background/farm-loop.mp4';
import backgroundStill from '../assets/background/farm-still.jpg';
import npcPiskel from '../assets/npcs/npcs.piskel?raw';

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

// ---- NPC characters: read straight from the Piskel project, so edits there show up as-is ----

export interface SpriteSheet {
  src: string;
  frameWidth: number;
  frameHeight: number;
  /** Top-left corner of each frame in the sheet, by frame index. */
  frames: { x: number; y: number }[];
}

/** Reads the first layer of a Piskel file into a sprite sheet. Returns null if it can't. */
export function parsePiskel(raw: string): SpriteSheet | null {
  try {
    const doc = JSON.parse(raw) as { piskel: { width: number; height: number; layers: string[] } };
    const { width, height, layers } = doc.piskel;
    const layer = JSON.parse(layers[0]!) as {
      chunks: { layout: number[][]; base64PNG: string }[];
    };
    const chunk = layer.chunks[0]!;
    const frames: { x: number; y: number }[] = [];
    // layout[column][row] = frame index
    chunk.layout.forEach((column, c) =>
      column.forEach((frame, r) => {
        frames[frame] = { x: c * width, y: r * height };
      }),
    );
    return { src: chunk.base64PNG, frameWidth: width, frameHeight: height, frames };
  } catch {
    return null;
  }
}

export const npcSheet = parsePiskel(npcPiskel);

/**
 * The part of each 41×50 frame the character actually fills (measured from the art),
 * so portraits show the character, not the empty canvas around it.
 */
export const NPC_CROP = { x: 11, y: 14, width: 18, height: 22 };
