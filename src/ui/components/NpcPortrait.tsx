import { characterById } from '../../engine/npcs/characters';
import { NPC_CROP, npcSheet } from '../assets';

interface Props {
  characterId: string;
  /** Whole-number zoom so the pixel art stays crisp. */
  scale?: number;
}

/** A character from the NPC sprite sheet, cropped to the figure. Decorative: the name is always shown beside it. */
export function NpcPortrait({ characterId, scale = 2 }: Props) {
  const character = characterById(characterId);
  const frame = character && npcSheet?.frames[character.frame];
  const w = NPC_CROP.width * scale;
  const h = NPC_CROP.height * scale;

  if (!character || !frame || !npcSheet) {
    return (
      <span
        aria-hidden="true"
        style={{ width: w, height: h }}
        className="inline-flex shrink-0 items-center justify-center rounded bg-panel-2 font-pixel text-ink-2"
      >
        {character?.name.slice(0, 1) ?? '?'}
      </span>
    );
  }

  const sheetWidth = Math.max(...npcSheet.frames.map((f) => f.x)) + npcSheet.frameWidth;
  const sheetHeight = Math.max(...npcSheet.frames.map((f) => f.y)) + npcSheet.frameHeight;

  return (
    <span
      aria-hidden="true"
      className="pixelated inline-block shrink-0"
      style={{
        width: w,
        height: h,
        backgroundImage: `url(${npcSheet.src})`,
        backgroundRepeat: 'no-repeat',
        backgroundSize: `${sheetWidth * scale}px ${sheetHeight * scale}px`,
        backgroundPosition: `${-(frame.x + NPC_CROP.x) * scale}px ${-(frame.y + NPC_CROP.y) * scale}px`,
      }}
    />
  );
}
