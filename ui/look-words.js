/* The words and sums of the computer look that need no page: the day on the screen's top, a row's one dim date line,
   and where the floor's marker sits on its bar. Pure, unit tested (tests/unit/look-words.test.js).
   Loaded as window.LookWords, or required by the tests. */
(function (root) {
  'use strict';

  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* '2026-12-14' as a day at midnight here, or null when it isn't a date. */
  function parse(dateStr) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
    if (!m) return null;
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return isNaN(d) ? null : d;
  }

  /* 'TUE DEC 15': the day along the top of the screen. */
  function topDay(today) {
    return (DAYS[today.getDay()] + ' ' + MONTHS[today.getMonth()] + ' ' + today.getDate()).toUpperCase();
  }

  /* 'Mon Dec 14', with the year only when it isn't this one. */
  function dayWords(dateStr, today) {
    var d = parse(dateStr);
    if (!d) return '';
    var words = DAYS[d.getDay()] + ' ' + MONTHS[d.getMonth()] + ' ' + d.getDate();
    return d.getFullYear() === today.getFullYear() ? words : words + ', ' + d.getFullYear();
  }

  /* How far off a day is, said plainly: 'today', 'tomorrow', 'in 5 days'. Nothing past two weeks, or for the past. */
  function howSoon(days) {
    if (days === 0) return 'today';
    if (days === 1) return 'tomorrow';
    if (days > 1 && days <= 14) return 'in ' + days + ' days';
    return '';
  }

  /* A bill's one dim line: 'Was due Mon Dec 14', 'Due Thu Dec 17, in 2 days', 'Paid. Was due Fri Dec 11'. */
  function dueLine(dateStr, today, paid) {
    var d = parse(dateStr);
    if (!d) return paid ? 'Paid. No due date' : 'No due date';
    var day = dayWords(dateStr, today);
    if (paid) return 'Paid. Was due ' + day;
    var days = Math.round((d - today) / 86400000);
    if (days < 0) return 'Was due ' + day;
    if (days === 0) return 'Due today, ' + day;
    var soon = howSoon(days);
    return 'Due ' + day + (soon ? ', ' + soon : '');
  }

  /* Is a day in a later month than today's? No date is never later. */
  function dueLater(dateStr, today) {
    var d = parse(dateStr);
    return !!d && d.getFullYear() * 12 + d.getMonth() > today.getFullYear() * 12 + today.getMonth();
  }

  /* Where things sit on the floor's bar, `width` wide from x = 1. The bar runs from $0 to whichever is more, the
     leftover or the floor; `above` says the leftover clears the floor. */
  function floorBar(leftover, floor, width) {
    var over = Number(leftover) || 0, fl = Math.max(Number(floor) || 0, 0);
    var most = Math.max(over, fl, 1);
    var at = function (v) { return Math.round((1 + width * Math.min(Math.max(v, 0), most) / most) * 10) / 10; };
    return { floorX: at(fl), overX: at(over), above: over >= fl };
  }

  /* '$4,355': whole dollars, for the bar's tiny labels. */
  function wholeDollars(n) {
    var v = Math.round(Number(n) || 0);
    return (v < 0 ? '-' : '') + '$' + String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  var api = { parse: parse, topDay: topDay, dayWords: dayWords, howSoon: howSoon, dueLine: dueLine, dueLater: dueLater, floorBar: floorBar, wholeDollars: wholeDollars };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.LookWords = api;
})(this);
