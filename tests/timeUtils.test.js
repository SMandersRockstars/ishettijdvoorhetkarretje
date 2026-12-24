import test from 'node:test';
import assert from 'node:assert/strict';
import { getHoliday } from '../src/utils/holidays.js';
import { checkIsPartyTime, computeNextPartyTime, computeTimeState, isPartyDay } from '../src/utils/timeUtils.js';

const config = { defaultPartyTime: { hour: 16, minute: 0 }, overrides: [{ date: '2026-02-13', hour: 15, minute: 30 }] };
const at = (y, m, d, h = 12, min = 0) => new Date(y, m - 1, d, h, min);
const party = (...a) => checkIsPartyTime(config, false, at(...a));
const next = (...a) => computeNextPartyTime(config, false, at(...a));

test('knows the Dutch holidays, including the moving ones', () => {
  assert.equal(getHoliday(at(2026, 4, 5)), 'Eerste Paasdag');
  assert.equal(getHoliday(at(2026, 4, 6)), 'Tweede Paasdag');
  assert.equal(getHoliday(at(2026, 5, 14)), 'Hemelvaartsdag');
  assert.equal(getHoliday(at(2026, 5, 25)), 'Tweede Pinksterdag');
  assert.equal(getHoliday(at(2027, 3, 28)), 'Eerste Paasdag');
  assert.equal(getHoliday(at(2026, 4, 27)), 'Koningsdag');
  assert.equal(getHoliday(at(2031, 4, 26)), 'Koningsdag'); // the 27th is a Sunday
  assert.equal(getHoliday(at(2031, 4, 27)), null);
  assert.equal(getHoliday(at(2026, 12, 24)), null);
});

test('Thursday 24 December 2026 is party time from 16:00 until midnight', () => {
  assert.equal(party(2026, 12, 24, 15, 59), false);
  assert.equal(party(2026, 12, 24, 16, 0), true);
  assert.equal(party(2026, 12, 24, 23, 59), true);
  assert.equal(party(2026, 12, 25, 0, 0), false);
  assert.deepEqual(next(2026, 12, 24, 14, 45), at(2026, 12, 24, 16));
  const state = computeTimeState(config, false, at(2026, 12, 24, 14, 45));
  assert.match(state.remainingTime, /0d 1h 15m/);
  assert.equal(state.nextPartyDayStr, 'donderdag');
});

test('Goede Vrijdag and Bevrijdingsdag are normal working days', () => {
  assert.equal(getHoliday(at(2026, 4, 3)), null);
  assert.equal(party(2026, 4, 2, 17), false);
  assert.equal(getHoliday(at(2026, 5, 5)), null);
  assert.equal(getHoliday(at(2035, 5, 5)), null);
});

test('a Friday that is a holiday still counts', () => {
  assert.equal(party(2026, 12, 25, 16), true);
});

test('works across a year boundary', () => {
  assert.equal(party(2026, 12, 31, 16), true);
});

test('normal weeks still run on Friday, overrides included', () => {
  assert.equal(party(2026, 12, 17, 17), false);
  assert.equal(party(2026, 12, 18, 16), true);
  assert.equal(party(2026, 2, 13, 15, 30), true);
  assert.deepEqual(next(2026, 1, 10), at(2026, 1, 16, 16)); // Saturday
  assert.deepEqual(next(2026, 1, 12), at(2026, 1, 16, 16)); // Monday
});

test('weekends and holidays themselves are not an extra karretje day', () => {
  assert.equal(isPartyDay(at(2026, 4, 5)), false); // Sunday before Tweede Paasdag
  assert.equal(isPartyDay(at(2029, 12, 25)), false); // Tuesday, Tweede Kerstdag follows
  assert.equal(isPartyDay(at(2029, 12, 24)), true); // Monday
});
