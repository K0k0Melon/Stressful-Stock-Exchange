/**
 * The NPC cast: one per frame of src/assets/npcs/npcs.piskel, in frame order.
 * A character is only a name and a face. Each game pairs characters with
 * strategies at random, so a face never gives away how someone trades.
 * Rename freely; to add a character, add a frame to the sheet and a line here.
 */
export interface Character {
  id: string;
  name: string;
  /** Frame index in the sprite sheet. */
  frame: number;
}

export const CHARACTERS: readonly Character[] = [
  { id: 'wheaton', name: 'Wheaton', frame: 0 },
  { id: 'plum', name: 'Plum', frame: 1 },
  { id: 'ash', name: 'Ash', frame: 2 },
  { id: 'rosie', name: 'Rosie', frame: 3 },
  { id: 'rusty', name: 'Rusty', frame: 4 },
  { id: 'daisy', name: 'Daisy', frame: 5 },
  { id: 'hank', name: 'Hank', frame: 6 },
  { id: 'juniper', name: 'Juniper', frame: 7 },
  { id: 'ruby', name: 'Ruby', frame: 8 },
  { id: 'old-oakley', name: 'Old Oakley', frame: 9 },
  { id: 'clover', name: 'Clover', frame: 10 },
];

export const characterById = (id: string): Character | undefined => CHARACTERS.find((c) => c.id === id);
