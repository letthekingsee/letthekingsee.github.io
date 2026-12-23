// Swiping left and right between screens: which screen a swipe lands on.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../../ui/swipe.js');

const ORDER = ['runway', 'bills', 'income', 'priority', 'floor'];

test('a swipe left goes to the next screen, a swipe right to the one before', () => {
  assert.equal(S.swipeTo(ORDER, 'bills', -120, 10, 250), 'income');
  assert.equal(S.swipeTo(ORDER, 'bills', 120, -10, 250), 'runway');
});

test('it stops at the ends instead of wrapping round', () => {
  assert.equal(S.swipeTo(ORDER, 'runway', 120, 0, 200), null);
  assert.equal(S.swipeTo(ORDER, 'floor', -120, 0, 200), null);
});

test('scrolling, short nudges and slow drags are not swipes', () => {
  assert.equal(S.swipeTo(ORDER, 'income', -80, 60, 200), null, 'mostly up and down');
  assert.equal(S.swipeTo(ORDER, 'income', -30, 0, 200), null, 'too short');
  assert.equal(S.swipeTo(ORDER, 'income', -200, 0, 1500), null, 'too slow');
  assert.equal(S.swipeTo(ORDER, 'nowhere', -200, 0, 200), null, 'unknown screen');
});
