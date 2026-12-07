/**
 * Every fruit a game can draw from. Each game picks FRUIT_COUNT of them at random,
 * and rules/NPCs refer only to the slot a fruit lands in, never to the fruit itself.
 * To add a fruit: add it here and drop `<Name>Stock.png` into src/assets/fruits/.
 */
export interface FruitDef {
  id: string;
  name: string;
}

export const FRUIT_POOL: readonly FruitDef[] = [
  { id: 'banana', name: 'Banana' },
  { id: 'coconut', name: 'Coconut' },
  { id: 'cranberry', name: 'Cranberry' },
  { id: 'lemon', name: 'Lemon' },
  { id: 'mango', name: 'Mango' },
  { id: 'orange', name: 'Orange' },
  { id: 'pear', name: 'Pear' },
  { id: 'pineapple', name: 'Pineapple' },
  { id: 'strawberry', name: 'Strawberry' },
];
