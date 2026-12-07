import { useEffect, useRef } from 'react';
import { Background, MotionToggle, useBackgroundMotion } from './components/Background';
import { EndScreen } from './screens/EndScreen';
import { MarketScreen } from './screens/MarketScreen';
import { StartScreen } from './screens/StartScreen';
import { useGame } from './useGame';

/** Dev builds only: `?seed=123` fixes the game for testing. Real games never expose a seed. */
function devSeed(): number | undefined {
  if (!import.meta.env.DEV) return undefined;
  const raw = new URLSearchParams(window.location.search).get('seed');
  const n = raw === null ? NaN : Number(raw);
  return Number.isInteger(n) ? n : undefined;
}

export function App() {
  const [state, dispatch] = useGame();
  const [motion, toggleMotion] = useBackgroundMotion();
  const announce = useRef<HTMLParagraphElement>(null);

  // Move focus to the new screen's heading and announce the day for screen-reader users.
  const marker = `${state.screen}:${state.game?.day ?? 0}:${state.game?.phase ?? ''}`;
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (state.screen === 'market' && state.game && announce.current) {
      announce.current.textContent = `Day ${state.game.day} of ${state.game.config.days}. Prices updated.`;
    }
    if (state.screen !== 'market' || state.game?.day === 1) {
      document.querySelector<HTMLElement>('.screen-heading')?.focus();
    }
  }, [marker, state.screen, state.game]);

  return (
    <>
      <Background playing={motion} />
      <div className="relative z-10 min-h-screen">
        {state.screen !== 'market' && (
          <div className="fixed right-3 bottom-3 z-20">
            <MotionToggle playing={motion} onToggle={toggleMotion} />
          </div>
        )}
        <p ref={announce} className="sr-only" aria-live="polite" />

        {state.screen === 'start' && <StartScreen onStart={() => dispatch({ type: 'start', seed: devSeed() })} />}
        {state.screen === 'market' && state.game && (
          <MarketScreen
            game={state.game}
            queue={state.queue}
            onQueue={(order) => dispatch({ type: 'queue', order })}
            onUnqueue={(index) => dispatch({ type: 'unqueue', index })}
            onEndDay={() => dispatch({ type: 'endDay' })}
            headerExtra={<MotionToggle playing={motion} onToggle={toggleMotion} compact />}
          />
        )}
        {state.screen === 'end' && state.game && (
          <EndScreen game={state.game} onPlayAgain={() => dispatch({ type: 'toStart' })} />
        )}
      </div>
    </>
  );
}
