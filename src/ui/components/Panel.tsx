import type { ReactNode } from 'react';

interface Props {
  title?: string;
  /** id for the heading, so the section can be labelled by it. */
  titleId?: string;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** A chalkboard in a wooden frame, sitting in front of the farm background. */
export function Panel({ title, titleId, actions, className = '', children }: Props) {
  return (
    <section aria-labelledby={title ? titleId : undefined} className={`wood-frame p-4 ${className}`}>
      {(title || actions) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && (
            <h2 id={titleId} className="font-pixel text-lg font-bold text-accent">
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
