/**
 * Every date, time, price and destination on the page comes through this file.
 * Nothing below it should ever hard-code one again: when the cohort moves, one
 * edit here moves the announcement bar, the hero, the pills, the schedule
 * heading, the docked bar, the footer and the metadata together.
 */

/* `??` does NOT catch an empty string, and .env.example ships every key blank.
   So a copied-but-unfilled .env.local would give Number('') === 0: a page
   advertising ₹0 and a Razorpay order for zero paise, with nothing throwing.
   Guard on a positive number, not on null. */
const RAW_PRICE = Number(process.env.NEXT_PUBLIC_PRICE_RUPEES);
export const PRICE_RUPEES = Number.isFinite(RAW_PRICE) && RAW_PRICE > 0 ? RAW_PRICE : 497;
export const PRICE_PAISE = PRICE_RUPEES * 100;
export const PRICE = `₹${PRICE_RUPEES.toLocaleString('en-IN')}`;

/* ── The two checkout add-ons (order bumps) ───────────────────────────────
   Same guard as the base price: a blank env key must fall back, never charge
   ₹0. Read with the literal `process.env.NEXT_PUBLIC_…` so Next inlines them
   into the browser bundle. The catalogue (names, copy, package codes) lives in
   app/checkout/addons.ts; only the numbers live here, beside the base price. */
const priceOr = (raw: string | undefined, fallback: number) => {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};
export const RECORDING_PRICE_RUPEES = priceOr(process.env.NEXT_PUBLIC_ADDON_RECORDING_RUPEES, 500);
export const PRIVATE_CALL_PRICE_RUPEES = priceOr(process.env.NEXT_PUBLIC_ADDON_CALL_RUPEES, 1500);

/* The price the announcement bar says it rises to, struck through against
   PRICE on the hero card and the checkout. */
export const STRIKE_PRICE_RUPEES = 1799;
export const STRIKE_PRICE = `₹${STRIKE_PRICE_RUPEES.toLocaleString('en-IN')}`;
/* Rounded down, so the label never claims more off than ₹1799 → PRICE gives. */
export const DISCOUNT_PCT = Math.floor(
  ((STRIKE_PRICE_RUPEES - PRICE_RUPEES) / STRIKE_PRICE_RUPEES) * 100,
);

/* ══ The 5-day schedule ════════════════════════════════════════════════════
   Every date and time on the site is derived from ONE place: a date and a
   time list per day, in .env.local.

     NEXT_PUBLIC_D1_DATE=20 Dec 2026        (also "2026-12-20", "20th December 2026")
     NEXT_PUBLIC_D1_TIMES=11:30 AM          (also "11:30am", "7 PM", "19:00")
     NEXT_PUBLIC_D2_DATE=21 Dec 2026
     NEXT_PUBLIC_D2_TIMES=7 PM
     …through D5.

   TIMES is a LIST: "6 AM, 7 PM" means the day has two slots to pick from, and
   the page writes it "6 AM & 7 PM". All times are India time (IST).

   Blank-friendly, so a half-filled file never renders a hole:
   - a blank Dn_DATE is the day after D(n-1);
   - a blank Dn_TIMES repeats D(n-1)'s times;
   - with no D1_DATE at all, the legacy NEXT_PUBLIC_START_DATE / START_AT
     pair is used, one time on all five days (the pre-schedule behaviour).

   What the page then says is decided here, not in the components:
   - every day the same  → "7 PM"                              (as before)
   - days differ         → "Day 1 at 11:30 AM, Day 2 to Day 5 at 7 PM" (consecutive
     days with the same times are merged into one range).
   Read with the literal `process.env.NEXT_PUBLIC_…` names so Next inlines
   them into the browser bundle. */

const IST = '+05:30';
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

type YMD = { y: number; m: number; d: number }; // m is 1-12
type HM = { h: number; min: number }; // 24h

/** "2026-12-20", "20 Dec 2026", "20th December, 2026", "Dec 20 2026". */
function parseDay(raw: string | undefined): YMD | null {
  const s = raw?.trim();
  if (!s) return null;
  let y: number, m: number, d: number;
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const dmy = s.match(/^(\d{1,2})(?:st|nd|rd|th)?[\s-]+([a-z]+)[\s,-]+(\d{4})$/i);
  const mdy = s.match(/^([a-z]+)[\s-]+(\d{1,2})(?:st|nd|rd|th)?[\s,-]+(\d{4})$/i);
  if (iso) {
    [y, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  } else if (dmy || mdy) {
    const [dd, mon, yy] = dmy ? [dmy[1], dmy[2], dmy[3]] : [mdy![2], mdy![1], mdy![3]];
    m = MONTHS.indexOf(mon.slice(0, 3).toLowerCase()) + 1;
    [y, d] = [Number(yy), Number(dd)];
  } else {
    return null;
  }
  const check = new Date(Date.UTC(y, m - 1, d));
  return m >= 1 && check.getUTCMonth() === m - 1 && check.getUTCDate() === d ? { y, m, d } : null;
}

/** "11:30 AM", "11:30am", "7 PM", "7pm", "19:00", "19". */
function parseTime(raw: string): HM | null {
  const t = raw.trim().toLowerCase().replace(/\./g, '');
  const hit = t.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!hit) return null;
  let h = Number(hit[1]);
  const min = Number(hit[2] ?? 0);
  const ap = hit[3];
  if (min > 59) return null;
  if (ap) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (ap === 'pm' ? 12 : 0);
  } else if (h > 23) {
    return null;
  }
  return { h, min };
}

function parseTimes(raw: string | undefined): HM[] {
  return (raw ?? '')
    .split(/[,&/|]|\band\b/i)
    .map((p) => parseTime(p))
    .filter((t): t is HM => t !== null);
}

const pad = (n: number) => String(n).padStart(2, '0');
const addDays = (v: YMD, n: number): YMD => {
  const t = new Date(Date.UTC(v.y, v.m - 1, v.d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
};
const ordinal = (d: number) =>
  `${d}${d % 100 >= 11 && d % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][d % 10] ?? 'th'}`;
/** The page's time style: "7 PM", "11:30 AM". */
const timeLabel = ({ h, min }: HM) =>
  `${h % 12 || 12}${min ? `:${pad(min)}` : ''} ${h < 12 ? 'AM' : 'PM'}`;

/* ── Legacy single-start fallback (NEXT_PUBLIC_START_DATE / START_AT) ───── */
const RAW_START_AT = process.env.NEXT_PUBLIC_START_AT?.trim() ?? '';
const LEGACY_START_AT = RAW_START_AT && !Number.isNaN(Date.parse(RAW_START_AT))
  ? RAW_START_AT
  : '2026-10-21T19:00:00+05:30';
const LEGACY = (() => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(new Date(LEGACY_START_AT));
  const n = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return {
    day: { y: n('year'), m: n('month'), d: n('day') } as YMD,
    time: { h: n('hour') % 24, min: n('minute') } as HM,
  };
})();

const RAW_DAYS: { date?: string; times?: string }[] = [
  { date: process.env.NEXT_PUBLIC_D1_DATE, times: process.env.NEXT_PUBLIC_D1_TIMES },
  { date: process.env.NEXT_PUBLIC_D2_DATE, times: process.env.NEXT_PUBLIC_D2_TIMES },
  { date: process.env.NEXT_PUBLIC_D3_DATE, times: process.env.NEXT_PUBLIC_D3_TIMES },
  { date: process.env.NEXT_PUBLIC_D4_DATE, times: process.env.NEXT_PUBLIC_D4_TIMES },
  { date: process.env.NEXT_PUBLIC_D5_DATE, times: process.env.NEXT_PUBLIC_D5_TIMES },
];

export type ScheduleDay = {
  /** 1-5 */
  day: number;
  /** "20th December", the copy style used in "Starts …". */
  dateLabel: string;
  /** "Sun, 20 Dec", for the compact per-day chips. */
  dateShort: string;
  /** ["11:30 AM"] or ["6 AM", "7 PM"] */
  times: string[];
  /** "11:30 AM" or "6 AM & 7 PM" */
  timesLabel: string;
  /** The first slot as an ISO timestamp in IST. */
  startsAt: string;
};

const D1_DAY = parseDay(RAW_DAYS[0].date);
const USES_LEGACY = !D1_DAY;
/* The calendar day behind each SCHEDULE entry, for the range labels below. */
const SCHEDULE_YMD: YMD[] = [];

export const SCHEDULE: ScheduleDay[] = (() => {
  const out: ScheduleDay[] = [];
  let prevDay: YMD = D1_DAY ?? LEGACY.day;
  let prevTimes: HM[] = parseTimes(RAW_DAYS[0].times);
  if (!prevTimes.length) prevTimes = [LEGACY.time];

  RAW_DAYS.forEach((raw, i) => {
    const day: YMD = i === 0 ? prevDay : (USES_LEGACY ? null : parseDay(raw.date)) ?? addDays(prevDay, 1);
    const own = USES_LEGACY ? [] : parseTimes(raw.times);
    const times = (i === 0 ? prevTimes : own.length ? own : prevTimes)
      .slice()
      .sort((a, b) => a.h * 60 + a.min - (b.h * 60 + b.min));
    const labels = times.map(timeLabel);
    const weekday = WEEKDAY_SHORT[new Date(Date.UTC(day.y, day.m - 1, day.d)).getUTCDay()];
    SCHEDULE_YMD.push(day);
    out.push({
      day: i + 1,
      dateLabel: `${ordinal(day.d)} ${MONTH_LONG[day.m - 1]}`,
      dateShort: `${weekday}, ${day.d} ${MONTH_SHORT[day.m - 1]}`,
      times: labels,
      timesLabel: labels.join(' & '),
      startsAt: `${day.y}-${pad(day.m)}-${pad(day.d)}T${pad(times[0].h)}:${pad(times[0].min)}:00${IST}`,
    });
    prevDay = day;
    prevTimes = times;
  });
  return out;
})();

/* The start date as written in copy ("21st October"). With the schedule set
   it is Day 1's date; otherwise the legacy NEXT_PUBLIC_START_DATE text. Every
   "Starts …" line (hero, announcement bar, checkout, thank-you pages, the
   Pabbly challenge_date) reads it. */
export const START_DATE = USES_LEGACY
  ? process.env.NEXT_PUBLIC_START_DATE?.trim() || SCHEDULE[0].dateLabel
  : SCHEDULE[0].dateLabel;

/* The first session, as an ISO timestamp in IST. Drives the countdowns. */
export const START_AT = USES_LEGACY ? LEGACY_START_AT : SCHEDULE[0].startsAt;

/* Day 1's date in the compact style ("20 Dec"), for pills and chips. */
export const START_DATE_SHORT = SCHEDULE[0].dateShort.split(', ')[1];

/* Day 1's time(s) on their own: "7 PM", "11:30 AM", "6 AM & 7 PM". */
export const START_TIME = SCHEDULE[0].timesLabel;

/** Runs of consecutive days that share the same times. One group = the same
 *  time every day. */
export type TimeGroup = {
  /** "Day 1", "Day 2 to Day 5" */
  label: string;
  /** "21–24 Dec", "20 Dec", "31 Dec – 3 Jan" */
  dates: string;
  /** "7 PM", "6 AM & 7 PM" */
  times: string;
  from: number;
  to: number;
};

export const TIME_GROUPS: TimeGroup[] = (() => {
  const groups: { from: number; to: number }[] = [];
  SCHEDULE.forEach((d, i) => {
    const last = groups[groups.length - 1];
    if (last && SCHEDULE[i - 1].timesLabel === d.timesLabel) last.to = d.day;
    else groups.push({ from: d.day, to: d.day });
  });
  return groups.map(({ from, to }) => {
    const a = SCHEDULE_YMD[from - 1];
    const b = SCHEDULE_YMD[to - 1];
    const [aM, bM] = [MONTH_SHORT[a.m - 1], MONTH_SHORT[b.m - 1]];
    const dates = from === to
      ? `${a.d} ${aM}`
      : a.m === b.m && a.y === b.y
        ? `${a.d}–${b.d} ${aM}`
        : `${a.d} ${aM} – ${b.d} ${bM}`;
    return {
      label: from === to ? `Day ${from}` : `Day ${from} to Day ${to}`,
      dates,
      times: SCHEDULE[from - 1].timesLabel,
      from,
      to,
    };
  });
})();

/** True when all five days run at the same time(s). */
export const SAME_TIME_EVERY_DAY = TIME_GROUPS.length === 1;
/** True when every day has exactly one slot (no "pick a time"). */
export const ONE_SESSION_A_DAY = SCHEDULE.every((d) => d.times.length === 1);

/* The session time(s) as ONE plain string, for metadata, the terms page,
   Pabbly and any line that cannot hold markup:
     same every day → "7 PM"
     otherwise      → "Day 1 at 11:30 AM, Day 2 to Day 5 at 7 PM"
   On the page itself, prefer <SessionTimes /> (./session-times), which keeps
   each "Day 2 to Day 5 at 7 PM" from breaking across lines on a phone. */
export const SESSION_TIMES = SAME_TIME_EVERY_DAY
  ? TIME_GROUPS[0].times
  : TIME_GROUPS.map((g) => `${g.label} at ${g.times}`).join(', ');

export const PRODUCT_NAME = '5-Day Music Therapy Practitioner Challenge';
/** The GA4 item id. One slug, read by the browser tracker and by the webhook's
 *  server-side purchase, so the two cannot describe different products. */
export const GA4_ITEM_ID = 'santosh-5day-music-therapy';
export const BRAND = 'Anahat Music Therapy';
export const GUIDE_NAME = 'Santosh Ghatpande';

/* Stat bar figures, all from the source copy. */
export const STUDENTS_TRAINED = '4000+';
export const YEARS_IN_FIELD = '15+ Years';
export const RECOGNITION_YEAR = 'SiliconIndia 2026';

/* The value-stack line items live in app/checkout/included.ts and the total is
   derived from them there, never typed. It comes to the ₹6,291 the source copy
   names. */

/**
 * The WhatsApp community invite. The thank-you page is built around joining it
 * as the single next step, so an empty value there shows the buyer a dead
 * button at the exact moment they have just paid.
 *
 * ⚠️ REQUIRED BEFORE LAUNCH. Create the group, take the invite link.
 */
export const WHATSAPP_INVITE = process.env.NEXT_PUBLIC_WHATSAPP_INVITE ?? '';

/**
 * The SEPARATE WhatsApp group the session recordings are shared in, joined
 * only by buyers of the recordings add-on (/thank-you/recordings and
 * /thank-you/complete). ⚠️ REQUIRED BEFORE LAUNCH if the add-on is on sale.
 */
export const WHATSAPP_RECORDINGS_INVITE = process.env.NEXT_PUBLIC_WHATSAPP_RECORDINGS_INVITE ?? '';

/**
 * The calendar link where a private-call buyer picks their slot (Calendly,
 * Google appointment schedule, etc.). Opens in a new tab from
 * /thank-you/private-call and /thank-you/complete.
 * ⚠️ REQUIRED BEFORE LAUNCH if the add-on is on sale.
 */
export const CALL_BOOKING_URL = process.env.NEXT_PUBLIC_CALL_BOOKING_URL ?? '';

/** The next click is a payment. Every CTA on the page, including the docked
 *  bar, points here. */
export const CHECKOUT_HREF = '/checkout';

/** The CTA label and its reassurance line. */
export const CTA_LABEL = `Start Your 5-Day Music Therapy Challenge · ${DISCOUNT_PCT}% Off Today`;
export const CTA_NOTE = 'Join Risk-Free · 100% Money-Back Guarantee';
/** The Option 2 card carries its own label. */
export const CTA_LABEL_OPTION = `Take Action · ${DISCOUNT_PCT}% Off Today`;
