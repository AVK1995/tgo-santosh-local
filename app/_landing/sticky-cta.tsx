'use client';

/**
 * The docked CTA (page chrome, not a section).
 *
 * Hidden until the hero has left the screen, and hidden AGAIN once the closing
 * recap is in view: a docked bar that duplicates a CTA the reader can already
 * see is two primaries, which is none. It docks in with the same brick motion
 * as everything else, on a short delay so it lands after the page has settled
 * rather than competing with it.
 */
import { ArrowRight, CalendarBlank, Clock } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import {
  CHECKOUT_HREF,
  DISCOUNT_PCT,
  PRICE,
  SAME_TIME_EVERY_DAY,
  START_DATE,
  STRIKE_PRICE,
} from './offer';
import { SessionTimes } from './session-times';
import { C } from './shared';

export default function StickyCta() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const hero = document.querySelector('[data-hero]');
    const final = document.querySelector('[data-final]');
    if (!hero) return;

    const state = { pastHero: false, atFinal: false };
    const apply = () => setShow(state.pastHero && !state.atFinal);

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.target === hero) state.pastHero = !e.isIntersecting;
          if (e.target === final) state.atFinal = e.isIntersecting;
        }
        apply();
      },
      { threshold: 0 },
    );

    io.observe(hero);
    if (final) io.observe(final);
    return () => io.disconnect();
  }, []);

  return (
    <>
      {/* No spacer. The bar hides once the final CTA is in view (see atFinal
          above), so it is never on screen at the foot of the page and there is
          nothing to reserve room for. A spacer here renders as dead space below
          the footer, which is exactly where it is most visible. */}
      <div
        className={`fixed inset-x-0 bottom-0 z-50 transition-opacity duration-300 ${
          show ? 'kz-dock opacity-100' : 'pointer-events-none opacity-0'
        }`}
        style={{
          background: 'rgba(255,255,255,0.94)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          borderTop: `1px solid ${C.lineStrong}`,
          boxShadow: '0 -12px 36px -24px rgba(48,68,67,0.45)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        {/* The lit hairline that makes the bar read as a lifted surface rather
            than as a panel taped to the bottom of the window. */}
        <span
          aria-hidden
          className="absolute inset-x-0 top-0 h-px"
          style={{
            background: `linear-gradient(90deg, transparent, ${C.goldMid}, transparent)`,
          }}
        />

        <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div className="min-w-0 shrink-0">
            <p
              className="truncate font-display text-[13px] font-semibold leading-tight sm:text-[16.5px]"
              style={{ color: C.ink }}
            >
              5-Day Music Therapy Challenge
            </p>
            <p className="mt-0.5 flex items-baseline gap-1.5 tabular-nums">
              <s
                className="text-[12px] font-semibold decoration-2 sm:text-[13px]"
                style={{ color: C.inkSoft }}
              >
                {STRIKE_PRICE}
              </s>
              <span
                className="font-display text-[20px] font-semibold leading-none sm:text-[22px]"
                style={{ color: C.goldDeep }}
              >
                {PRICE}
              </span>
            </p>
            <p
              className="mt-1 hidden items-center gap-3 truncate text-[12px] sm:flex"
              style={{ color: C.inkSoft }}
            >
              <span className="inline-flex shrink-0 items-center gap-1.5">
                <CalendarBlank weight="bold" className="h-3 w-3" style={{ color: C.goldInk }} />
                Starts {START_DATE}
              </span>
              {/* With different times per day the line runs ~330px, which
                  would push the button at sm (640px). So the split schedule
                  only joins the docked bar from md up; a single time shows
                  from sm as before. Below sm this whole line is hidden. */}
              <span
                className={`shrink-0 items-center gap-1.5 ${
                  SAME_TIME_EVERY_DAY ? 'inline-flex' : 'hidden md:inline-flex'
                }`}
              >
                <Clock weight="bold" className="h-3 w-3" style={{ color: C.coralInk }} />
                <span>
                  <SessionTimes joiner="·" />
                </span>
              </span>
            </p>
          </div>

          <Link
            href={CHECKOUT_HREF}
            data-cta
            className="lego-press cta-shimmer group inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-full px-4 text-center text-[14px] font-bold leading-tight sm:flex-none sm:px-7 sm:text-[15px]"
            style={{
              background: C.ink,
              color: C.canvas,
              ['--shimmer' as string]: 'rgba(255,255,255,0.24)',
            }}
          >
            <span className="inline-flex items-center gap-2">
              Book My Spot - {DISCOUNT_PCT}% Off Today
              <ArrowRight
                weight="bold"
                className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </span>
          </Link>
        </div>
      </div>
    </>
  );
}
