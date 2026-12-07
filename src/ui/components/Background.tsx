import { useCallback, useEffect, useRef, useState } from 'react';
import { background } from '../assets';

const STORAGE_KEY = 'sse.backgroundMotion';

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Whether the background animation plays. Starts off for players whose system asks
 * for reduced motion; the player's own choice (the pause button) is remembered.
 */
export function useBackgroundMotion(): [boolean, () => void] {
  const [playing, setPlaying] = useState<boolean>(() => {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (saved === 'on') return true;
    if (saved === 'off') return false;
    return !prefersReducedMotion();
  });

  const toggle = useCallback(() => {
    setPlaying((p) => {
      const next = !p;
      try {
        localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
      } catch {
        // storage unavailable (private mode): the choice just isn't remembered
      }
      return next;
    });
  }, []);

  return [playing, toggle];
}

/** Full-screen looping farm animation behind the dashboard. Purely decorative. */
export function Background({ playing }: { playing: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (playing) video.play().catch(() => {});
    else video.pause();
  }, [playing]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <video
        ref={ref}
        className="pixelated h-full w-full object-cover"
        src={background.video}
        poster={background.still}
        muted
        loop
        playsInline
        preload="auto"
        disablePictureInPicture
      />
      {/* Dims the busy scene so the panels in front stay easy to read. */}
      <div className="absolute inset-0 bg-black/40" />
    </div>
  );
}

export function MotionToggle({ playing, onToggle }: { playing: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={!playing}
      className="flex items-center gap-2 rounded-md border border-line bg-panel/90 px-3 py-1.5 text-sm text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" fill="currentColor">
        {playing ? (
          <>
            <rect x="2" y="1" width="3" height="10" rx="0.5" />
            <rect x="7" y="1" width="3" height="10" rx="0.5" />
          </>
        ) : (
          <path d="M3 1.5v9l7.5-4.5z" />
        )}
      </svg>
      {playing ? 'Pause background' : 'Play background'}
    </button>
  );
}
