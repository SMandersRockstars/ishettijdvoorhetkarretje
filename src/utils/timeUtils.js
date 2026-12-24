// Pure time utility functions — take config as a parameter so they remain testable

import { getHoliday } from './holidays.js';

export function isFriday(date = new Date()) {
  return date.getDay() === 5;
}

export function getPartyTime(date, config) {
  const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const override = (config.overrides || []).find((o) => o.date === dateStr);
  if (override) {
    return { hour: override.hour, minute: override.minute };
  }
  return { ...config.defaultPartyTime };
}

/**
 * Karretje days: every Friday, plus the last working day before a national holiday.
 * The Mon-Thu limit keeps weekends out (e.g. the Sunday before Tweede Paasdag).
 */
export function isPartyDay(date) {
  if (isFriday(date)) return true;
  const day = date.getDay();
  if (day < 1 || day > 4 || getHoliday(date)) return false;
  const tomorrow = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  return getHoliday(tomorrow) !== null;
}

// The moment the party starts on the given day
function partyStart(date, config) {
  const { hour, minute } = getPartyTime(date, config);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, minute);
}

export function checkIsPartyTime(config, testMode = false, now = new Date()) {
  if (testMode) return true;
  // From party time until midnight
  return isPartyDay(now) && now >= partyStart(now, config);
}

export function computeNextPartyTime(config, testMode = false, now = new Date()) {
  if (checkIsPartyTime(config, testMode, now)) return new Date(now);

  // Not party time yet today, so the first karretje day from today on (at most a week away)
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  while (!isPartyDay(target)) target.setDate(target.getDate() + 1);
  return partyStart(target, config);
}

export function computeTimeState(config, testMode = false, now = new Date()) {
  const party = checkIsPartyTime(config, testMode, now);
  const nextPartyTime = computeNextPartyTime(config, testMode, now);

  let remainingTime;
  if (party) {
    remainingTime = 'HET IS TIJD VOOR HET KARRETJE!';
  } else {
    const ms = nextPartyTime - now;
    const days = Math.floor(ms / (1000 * 60 * 60 * 24));
    const hours = Math.floor((ms % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    remainingTime = `Nog: ${days}d ${hours}h ${minutes}m voordat het tijd is voor het karretje`;
  }

  const nextTimeStr = `${String(nextPartyTime.getHours()).padStart(2, '0')}:${String(
    nextPartyTime.getMinutes()
  ).padStart(2, '0')}`;

  return {
    isPartyTime: party,
    message: party ? 'JA' : 'NEE',
    remainingTime,
    nextPartyTimeStr: nextTimeStr,
    nextPartyDayStr: nextPartyTime.toLocaleDateString('nl-NL', { weekday: 'long' }),
  };
}

