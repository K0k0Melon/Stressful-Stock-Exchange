/** UI state: wraps the pure engine in one reducer (GAME_SPEC §11). */
import { useReducer } from 'react';
import { newGame, resolveDay } from '../engine/game';
import type { GameState, Order } from '../engine/types';

export type Screen = 'start' | 'market' | 'end';

export interface UiState {
  screen: Screen;
  game: GameState | null;
  /** Orders the player has queued for today. They run on End Day. */
  queue: Order[];
}

export type UiAction =
  | { type: 'start'; seed?: number }
  | { type: 'queue'; order: Order }
  | { type: 'unqueue'; index: number }
  | { type: 'endDay' }
  | { type: 'toStart' };

export const initialUiState: UiState = { screen: 'start', game: null, queue: [] };

export function uiReducer(state: UiState, action: UiAction): UiState {
  switch (action.type) {
    case 'start':
      return { screen: 'market', game: newGame({ seed: action.seed }), queue: [] };
    case 'queue':
      if (!state.game || state.screen !== 'market') return state;
      return { ...state, queue: [...state.queue, action.order] };
    case 'unqueue':
      return { ...state, queue: state.queue.filter((_, i) => i !== action.index) };
    case 'endDay': {
      if (!state.game || state.game.phase === 'over') return state;
      const game = resolveDay(state.game, state.queue);
      return { screen: game.phase === 'over' ? 'end' : 'market', game, queue: [] };
    }
    case 'toStart':
      return initialUiState;
  }
}

export function useGame() {
  return useReducer(uiReducer, initialUiState);
}
