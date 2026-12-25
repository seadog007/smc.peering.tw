// Incident times are Taiwan local time. Dates are formatted and days are cut in
// that zone, so every viewer sees the same dates whatever their own time zone is.
// No imports here: tests load this file on its own.
export const TAIPEI_TIME_ZONE = 'Asia/Taipei';

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
// Taiwan has kept UTC+8 with no daylight saving since 1980.
const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000;

/** Start of the Taipei calendar day that contains `time`, in epoch milliseconds. */
export function startOfTaipeiDay(time: number) {
  return Math.floor((time + TAIPEI_OFFSET_MS) / DAY_MS) * DAY_MS - TAIPEI_OFFSET_MS;
}

/** Date-only values are stored as Taipei midnight. Seconds are ignored. */
export function isTaipeiMidnight(time: number) {
  return time - startOfTaipeiDay(time) < MINUTE_MS;
}

// Building an Intl.DateTimeFormat is the expensive part of formatting, and
// toLocaleString(locale, options) builds a new one on every call. These are
// built once per locale; format() gives the same string toLocaleString would.
const formatterCache = new Map<string, Intl.DateTimeFormat>();

function getFormatter(lang: string | undefined, kind: 'date' | 'time') {
  const key = `${kind}|${lang ?? ''}`;
  let formatter = formatterCache.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(
      lang,
      kind === 'date'
        ? { timeZone: TAIPEI_TIME_ZONE, year: 'numeric', month: lang === 'en' ? 'short' : 'numeric', day: 'numeric' }
        : { timeZone: TAIPEI_TIME_ZONE, hour: '2-digit', minute: '2-digit', hour12: false },
    );
    formatterCache.set(key, formatter);
  }
  return formatter;
}

// toLocaleString returns this for an invalid date; format() would throw instead.
const INVALID_DATE = 'Invalid Date';

export function formatDate(dateInput: string | Date, locale?: string) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return INVALID_DATE;
  return getFormatter(locale, 'date').format(date);
}

export function formatDateTime(dateInput: string | Date, locale?: string) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  // toLocaleString printed "Invalid Date" once for each part.
  if (Number.isNaN(date.getTime())) return `${INVALID_DATE} ${INVALID_DATE}`;

  const dateStr = getFormatter(locale, 'date').format(date);

  if (isTaipeiMidnight(date.getTime())) {
    return dateStr;
  }

  const timeStr = getFormatter(locale, 'time').format(date);

  // Firefox zh-TW omits the space; add it manually.
  return `${dateStr} ${timeStr}`;
}
