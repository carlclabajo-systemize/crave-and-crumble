import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monthGrid, formatDate, addDays, isoDate } from '../calendar.js';

test('December 2026 starts on a Tuesday and fills whole weeks (Sunday first)', () => {
  const weeks = monthGrid(2026, 11, { min: '2026-12-27' });
  assert.equal(weeks[0][0].iso, '2026-11-29', 'leading days from November');
  assert.equal(weeks[0][2].iso, '2026-12-01');
  assert.ok(weeks.every(w => w.length === 7));
  assert.equal(weeks.at(-1).at(-1).iso, '2027-01-02', 'trailing days from January');
});

test('days before the earliest date are disabled; days from other months are marked', () => {
  const days = monthGrid(2026, 11, { min: '2026-12-27' }).flat();
  const d = iso => days.find(x => x.iso === iso);
  assert.equal(d('2026-12-26').disabled, true);
  assert.equal(d('2026-12-27').disabled, false);
  assert.equal(d('2026-11-30').outside, true);
  assert.equal(d('2026-12-15').outside, false);
});

test('the chosen day and today are flagged', () => {
  const days = monthGrid(2026, 11, { min: '2026-12-27', selected: '2026-12-30', today: '2026-12-24' }).flat();
  assert.deepEqual(days.filter(x => x.selected).map(x => x.iso), ['2026-12-30']);
  assert.deepEqual(days.filter(x => x.today).map(x => x.iso), ['2026-12-24']);
});

test('dates read nicely for people', () => {
  assert.equal(formatDate('2027-01-03'), 'Sun, 3 Jan 2027');
  assert.equal(formatDate(''), '');
});

test('date maths stays on whole days across month and year ends', () => {
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(addDays('2027-03-01', -1), '2027-02-28');
  assert.equal(isoDate(new Date(2026, 11, 24, 23, 59)), '2026-12-24', 'uses the local date, not UTC');
});
