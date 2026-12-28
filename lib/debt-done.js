/* What happens when a debt reaches $0: it is marked paid off, its bill stops being due, and what that bill left behind
   from months before is settled with it. Nothing is deleted, and a balance put back brings the debt and its bill back.
   Pure, unit tested (tests/unit/debt-done.test.js). Loaded as window.DebtDone, or required by the tests.

   debt.paidOff    true once its balance reached $0. false: added with no balance yet, so still a debt to fill in.
   bill.debtCleared  true on a bill settled by a debt that it isn't (or is no longer) linked to. false: he said it is
                     still owed, so it isn't settled or asked about again. */
(function (root) {
  'use strict';

  function owes(debt) { return Number(debt.balance) > 0.004; }

  function sameName(a, b) {
    var plain = function (x) { return String(x.name || '').trim().replace(/\s+/g, ' ').toLowerCase(); };
    return plain(a) !== '' && plain(a) === plain(b);
  }

  /* What an unpaid month of this bill left behind. Copies made before fromBillId was kept are known by name only: the
     bill's kind often changed when he made it a debt. */
  function isLeftoverOf(copy, bill) {
    if (!copy.carriedOver || copy === bill || copy.linkedDebtId) return false;
    return copy.fromBillId ? copy.fromBillId === bill.id : sameName(copy, bill);
  }

  /* An old copy known only by its name, when a bill with no debt has that name too: it may be that bill's, so ask. */
  function couldBeAnothers(data, copy) {
    return !copy.fromBillId && data.bills.some(function (b) { return !b.carriedOver && !b.linkedDebtId && sameName(b, copy); });
  }

  /* Marks debts at $0 and unmarks any that owe again, and settles what a paid-off debt's bill left behind. It looks at
     every paid-off debt each time, so data saved before this existed is put right too. Returns whether anything changed. */
  function sync(data) {
    var changed = false;
    data.debts.forEach(function (d) {
      if (owes(d)) {
        if (d.paidOff !== undefined) { delete d.paidOff; changed = true; }
        return;
      }
      if (d.paidOff === undefined) { d.paidOff = true; changed = true; }
      if (d.paidOff !== true) return;
      data.bills.filter(function (b) { return b.linkedDebtId === d.id; }).forEach(function (bill) {
        data.bills.forEach(function (b) {
          if (!b.paid && b.debtCleared === undefined && isLeftoverOf(b, bill) && !couldBeAnothers(data, b)) { b.debtCleared = true; changed = true; }
        });
      });
    });
    return changed;
  }

  /* Bills still due that look like a paid-off debt's own but were never linked to it, or lost the link: it was made from
     that bill, or has its name. Only he knows, so the app asks. */
  function toAskAbout(data) {
    var paidOff = data.debts.filter(function (d) { return d.paidOff === true; });
    return data.bills.filter(function (b) {
      return !b.paid && !b.linkedDebtId && b.debtCleared === undefined &&
        paidOff.some(function (d) { return d.linkedBillId === b.id || sameName(d, b); });
    });
  }

  /* Is nothing due on this bill because its debt is paid off? */
  function billCleared(data, bill) {
    if (bill.debtCleared) return true;
    return !!bill.linkedDebtId && data.debts.some(function (d) { return d.id === bill.linkedDebtId && d.paidOff === true; });
  }

  var api = { sync: sync, billCleared: billCleared, isLeftoverOf: isLeftoverOf, toAskAbout: toAskAbout };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.DebtDone = api;
})(this);
