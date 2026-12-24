// Dutch national holidays that are a day off at Team Rockstars IT. Computed, so no yearly upkeep.
// Left out on purpose: Goede Vrijdag and Bevrijdingsdag, which are normal working days there.

function easterSunday(year) {
  // Anonymous Gregorian algorithm
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(year, Math.floor(n / 31) - 1, (n % 31) + 1);
}

/** Name of the national holiday on this (local) date, or null. */
export function getHoliday(date) {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const is = (m, d) => month === m && day === d;

  if (is(1, 1)) return 'Nieuwjaarsdag';
  if (is(12, 25)) return 'Eerste Kerstdag';
  if (is(12, 26)) return 'Tweede Kerstdag';

  // Koningsdag moves to the 26th when the 27th is a Sunday
  const kingsDay = new Date(year, 3, 27).getDay() === 0 ? 26 : 27;
  if (is(4, kingsDay)) return 'Koningsdag';

  const easter = easterSunday(year);
  const isEasterPlus = (days) => {
    const d = new Date(year, easter.getMonth(), easter.getDate() + days);
    return is(d.getMonth() + 1, d.getDate());
  };
  if (isEasterPlus(0)) return 'Eerste Paasdag';
  if (isEasterPlus(1)) return 'Tweede Paasdag';
  if (isEasterPlus(39)) return 'Hemelvaartsdag';
  if (isEasterPlus(49)) return 'Eerste Pinksterdag';
  if (isEasterPlus(50)) return 'Tweede Pinksterdag';
  return null;
}
