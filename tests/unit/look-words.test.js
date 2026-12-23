// The computer look's own words and sums: the day on the screen's top, a row's dim date line, the floor's bar.
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../../ui/look-words.js');

const TODAY = new Date(2026, 11, 15); // Tue Dec 15, 2026

test('the day along the top of the screen', () => {
  assert.equal(W.topDay(TODAY), 'TUE DEC 15');
  assert.equal(W.topDay(new Date(2027, 0, 1)), 'FRI JAN 1');
});

test('a day in words, the year only when it is another one', () => {
  assert.equal(W.dayWords('2026-12-14', TODAY), 'Mon Dec 14');
  assert.equal(W.dayWords('2027-03-01', TODAY), 'Mon Mar 1, 2027');
  assert.equal(W.dayWords('', TODAY), '');
  assert.equal(W.dayWords('not a date', TODAY), '');
  assert.equal(W.parse(null), null);
});

test('how soon, said plainly', () => {
  assert.deepEqual([0, 1, 2, 14, 15, -1].map(W.howSoon), ['today', 'tomorrow', 'in 2 days', 'in 14 days', '', '']);
});

test("a bill's one dim line", () => {
  assert.equal(W.dueLine('2026-12-14', TODAY, false), 'Was due Mon Dec 14');
  assert.equal(W.dueLine('2026-12-15', TODAY, false), 'Due today, Tue Dec 15');
  assert.equal(W.dueLine('2026-12-16', TODAY, false), 'Due Wed Dec 16, tomorrow');
  assert.equal(W.dueLine('2026-12-17', TODAY, false), 'Due Thu Dec 17, in 2 days');
  assert.equal(W.dueLine('2027-02-20', TODAY, false), 'Due Sat Feb 20, 2027');
  assert.equal(W.dueLine('2026-12-11', TODAY, true), 'Paid. Was due Fri Dec 11');
  assert.equal(W.dueLine('', TODAY, false), 'No due date');
  assert.equal(W.dueLine(undefined, TODAY, true), 'Paid. No due date');
});

test('a bill waits for its month: later months only, never one with no date', () => {
  assert.equal(W.dueLater('2026-12-31', TODAY), false);
  assert.equal(W.dueLater('2026-11-30', TODAY), false);
  assert.equal(W.dueLater('2027-01-01', TODAY), true);
  assert.equal(W.dueLater('2027-11-19', TODAY), true);
  assert.equal(W.dueLater('2027-01-01', new Date(2027, 0, 1)), false);
  assert.equal(W.dueLater('', TODAY), false);
});

test("the floor's bar: the marker sits where the floor is between $0 and the leftover", () => {
  assert.deepEqual(W.floorBar(4355, 500, 298), { floorX: 35.2, overX: 299, above: true });
  assert.deepEqual(W.floorBar(500, 500, 298), { floorX: 299, overX: 299, above: true });
  // Under the floor: the bar runs to the floor, the leftover falls short of it.
  assert.deepEqual(W.floorBar(250, 500, 298), { floorX: 299, overX: 150, above: false });
  // Short of everything: the leftover can't go left of $0.
  assert.deepEqual(W.floorBar(-80, 500, 298), { floorX: 299, overX: 1, above: false });
  // Bad input never divides by nothing.
  assert.deepEqual(W.floorBar('x', null, 298), { floorX: 1, overX: 1, above: true });
});

test('whole dollars for the tiny labels', () => {
  assert.deepEqual([4355, 500.4, 0, -80.6, 1234567, 'x'].map(W.wholeDollars), ['$4,355', '$500', '$0', '-$81', '$1,234,567', '$0']);
});
