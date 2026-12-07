import { SeedIcon } from './SeedIcon';

interface Props {
  day: number;
  days: number;
  queued: number;
  seedsAfter: number;
  onEndDay: () => void;
}

/** Always-visible wooden bar at the bottom: what's queued, Seeds after it runs, and End Day. */
export function EndDayBar({ day, days, queued, seedsAfter, onEndDay }: Props) {
  const isLastDay = day >= days;
  return (
    <div className="fixed inset-x-0 bottom-3 z-20 flex justify-center px-3">
      <div className="wood-frame flex w-full max-w-xl items-center gap-3 px-3 py-2">
        <div className="flex-1 text-sm leading-tight">
          <div className="text-ink-2">
            {queued === 0 ? 'No orders queued' : `${queued} order${queued === 1 ? '' : 's'} queued`}
          </div>
          <div className="flex items-center gap-1">
            <span className="text-ink-2">Seeds after:</span>
            <SeedIcon size={16} />
            <strong className="font-pixel tabular text-lg">{seedsAfter}</strong>
          </div>
        </div>
        <button
          type="button"
          onClick={onEndDay}
          className="btn-harvest px-6 py-2.5 text-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {isLastDay ? `End Day ${day} & cash out` : `End Day ${day}`}
        </button>
      </div>
    </div>
  );
}
