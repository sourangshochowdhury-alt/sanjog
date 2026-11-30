export const INDIA_TIMEZONE = 'Asia/Kolkata';

export interface IndiaDateTimeInfo {
  timeZone: string;
  istLabelBn: string;
  istLabelEn: string;
  timeBn: string;
  timeEn: string;
  dateBn: string;
  dateEn: string;
  weekdayBn: string;
  weekdayEn: string;
  spokenTimeBn: string;
  spokenTimeEn: string;
  spokenDateBn: string;
  spokenDateEn: string;
  isoDateIST: string; // YYYY-MM-DD in Asia/Kolkata
}

/**
 * Formats any Date strictly in Indian Standard Time (Asia/Kolkata) using Intl.DateTimeFormat.
 * Never depends on the browser's local timezone and never manually adds +5:30 offsets.
 */
export function formatIndiaDateTime(date: Date = new Date(), hour12 = true): IndiaDateTimeInfo {
  const timeBn = new Intl.DateTimeFormat('bn-IN', {
    timeZone: INDIA_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12,
  }).format(date);

  const timeEn = new Intl.DateTimeFormat('en-IN', {
    timeZone: INDIA_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12,
  }).format(date);

  const spokenShortTimeBn = new Intl.DateTimeFormat('bn-IN', {
    timeZone: INDIA_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12,
  }).format(date);

  const spokenShortTimeEn = new Intl.DateTimeFormat('en-IN', {
    timeZone: INDIA_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12,
  }).format(date);

  const dateBn = new Intl.DateTimeFormat('bn-IN', {
    timeZone: INDIA_TIMEZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);

  const dateEn = new Intl.DateTimeFormat('en-IN', {
    timeZone: INDIA_TIMEZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);

  const weekdayBn = new Intl.DateTimeFormat('bn-IN', {
    timeZone: INDIA_TIMEZONE,
    weekday: 'long',
  }).format(date);

  const weekdayEn = new Intl.DateTimeFormat('en-IN', {
    timeZone: INDIA_TIMEZONE,
    weekday: 'long',
  }).format(date);

  // Extract YYYY-MM-DD strictly in Asia/Kolkata for reliable rollover verification
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: INDIA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value ?? '';
  const m = parts.find((p) => p.type === 'month')?.value ?? '';
  const d = parts.find((p) => p.type === 'day')?.value ?? '';

  return {
    timeZone: INDIA_TIMEZONE,
    istLabelBn: 'ভারতীয় প্রমাণ সময় (IST · Asia/Kolkata)',
    istLabelEn: 'Indian Standard Time (IST · Asia/Kolkata)',
    timeBn,
    timeEn,
    dateBn,
    dateEn,
    weekdayBn,
    weekdayEn,
    spokenTimeBn: `ভারতে এখন সময় ${spokenShortTimeBn} (ভারতীয় প্রমাণ সময়)।`,
    spokenTimeEn: `The current time in India is ${spokenShortTimeEn} IST.`,
    spokenDateBn: `ভারতে আজ ${weekdayBn}, ${dateBn}।`,
    spokenDateEn: `Today in India is ${weekdayEn}, ${dateEn}.`,
    isoDateIST: `${y}-${m}-${d}`,
  };
}
