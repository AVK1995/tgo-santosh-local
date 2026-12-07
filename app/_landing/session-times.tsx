/**
 * The session time(s), rendered for the page rather than as a flat string.
 *
 * Same time every day → "7 PM", exactly as before.
 * Days differ         → "Day 1 at 11:30 AM, Day 2 to Day 5 at 7 PM".
 *
 * Each group ("Day 2 to Day 5 at 7 PM") is a no-wrap unit, so on a phone the line can
 * only break BETWEEN groups, never as "Day 2 to Day 5 at" / "7 PM". `stack` puts each
 * group on its own line, for narrow boxes (hero facts, thank-you card).
 *
 * No hooks and no 'use client': it renders the same on the server and in the
 * browser, and can be used from either kind of component.
 */
import { Fragment } from 'react';

import { SAME_TIME_EVERY_DAY, TIME_GROUPS } from './offer';

export function SessionTimes({
  layout = 'inline',
  joiner = 'at',
}: {
  layout?: 'inline' | 'stack';
  /** The word between the day label and the time: "Day 1 at 11:30 AM" or,
   *  with '·', "Day 1 · 11:30 AM" (tighter, for pills and chips). */
  joiner?: 'at' | '·';
}) {
  if (SAME_TIME_EVERY_DAY) return <>{TIME_GROUPS[0].times}</>;

  if (layout === 'stack') {
    return (
      <span className="inline-flex flex-col gap-0.5">
        {TIME_GROUPS.map((g) => (
          <span key={g.label} className="whitespace-nowrap">
            {g.label} {joiner} {g.times}
          </span>
        ))}
      </span>
    );
  }

  return (
    <>
      {TIME_GROUPS.map((g, i) => (
        <Fragment key={g.label}>
          {i > 0 && ', '}
          <span className="whitespace-nowrap">
            {g.label} {joiner} {g.times}
          </span>
        </Fragment>
      ))}
    </>
  );
}
