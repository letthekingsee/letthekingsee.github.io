/* Swiping left or right on the page moves to the next or previous screen, in the tabs' order.
   swipeTo is pure and unit tested (tests/unit/swipe.test.js); attach wires it to touches on the page.
   Loaded as window.Swipe, or required by the tests. */
(function (root) {
  'use strict';

  var MIN_TRAVEL = 50;   // px sideways before it counts as a swipe
  var MAX_TIME = 800;    // ms: a slower drag is reading, not swiping
  var STRAIGHTNESS = 2;  // sideways travel must be at least twice the up-and-down travel

  /* The screen a swipe lands on, or null: a swipe left (dx < 0) goes to the next tab, right to the one before.
     It stops at the ends rather than wrapping round. */
  function swipeTo(order, current, dx, dy, ms) {
    var i = order.indexOf(current);
    if (i < 0) return null;
    if (!(ms <= MAX_TIME)) return null;
    if (Math.abs(dx) < MIN_TRAVEL || Math.abs(dx) < STRAIGHTNESS * Math.abs(dy)) return null;
    var j = dx < 0 ? i + 1 : i - 1;
    return j >= 0 && j < order.length ? order[j] : null;
  }

  /* Touches that start on something that needs its own sideways moves are left alone. */
  var SKIP = 'input, textarea, select, [contenteditable], .no-swipe';

  /* opts: order() the screens' names, current() the one showing, blocked() true while a sheet or menu is open,
     go(name, dir) shows a screen (dir 'next' or 'back'). */
  function attach(el, opts) {
    var start = null;
    el.addEventListener('touchstart', function (e) {
      start = null;
      if (e.touches.length !== 1 || opts.blocked()) return;
      if (e.target.closest && e.target.closest(SKIP)) return;
      var t = e.touches[0];
      start = { x: t.clientX, y: t.clientY, at: Date.now() };
    }, { passive: true });
    el.addEventListener('touchcancel', function () { start = null; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (!start || e.touches.length) { start = null; return; }
      var t = e.changedTouches[0];
      var dx = t.clientX - start.x, dy = t.clientY - start.y, ms = Date.now() - start.at;
      start = null;
      if (opts.blocked()) return;
      var to = swipeTo(opts.order(), opts.current(), dx, dy, ms);
      if (to) opts.go(to, dx < 0 ? 'next' : 'back');
    }, { passive: true });
  }

  var api = { swipeTo: swipeTo, attach: attach };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.Swipe = api;
})(this);
