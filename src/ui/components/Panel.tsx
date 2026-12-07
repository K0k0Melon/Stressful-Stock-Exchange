import type { ReactNode } from 'react';

interface Props {
  title?: string;
  /** id for the heading, so the section can be labelled by it. */
  titleId?: string;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Near-opaque dark card that sits in front of the animated background. */
export function Panel({ title, titleId, actions, className = '', children }: Props) {
  return (
    <section
      aria-labelledby={title ? titleId : undefined}
      className={`rounded-xl border border-line bg-panel/95 p-4 shadow-lg shadow-black/40 backdrop-blur-sm ${className}`}
    >
      {(title || actions) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && (
            <h2 id={titleId} className="text-sm font-semibold tracking-wide text-ink-2 uppercase">
              {title}
            </h2>
          )}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
