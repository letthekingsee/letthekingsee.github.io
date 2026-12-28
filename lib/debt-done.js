/* What happens when a debt reaches $0: it is marked paid off, its bill stops being due, and what that bill left behind
   from months before is settled with it. Nothing is deleted, and a balance put back brings the debt and its bill back.
   Pure, unit tested (tests/unit/debt-done.test.js). Loaded as window.DebtDone, or required by the tests.

   debt.paidOff    true once its balance reached $0. false: added with no balance yet, so still a debt to fill in.
   bill.debtCleared  true on a bill settled by a debt that it isn't (or is no longer) linked to. */
(function (root) {
  'use strict';

  function owes(debt) { return Number(debt.balance) > 0.004; }

  /* What an unpaid month of this bill left behind. Copies made before fromBillId was kept are known by name and kind. */
  function isLeftoverOf(copy, bill) {
    if (!copy.carriedOver || copy === bill || copy.linkedDebtId) return false;
    return copy.fromBillId ? copy.fromBillId === bill.id : (copy.name === bill.name && copy.type === bill.type);
  }

  /* Marks debts that just reached $0, and unmarks any that owe again. Returns whether anything changed. */
  function sync(data) {
    var changed = false;
    data.debts.forEach(function (d) {
      if (owes(d)) {
        if (d.paidOff !== undefined) { delete d.paidOff; changed = true; }
        return;
      }
      if (d.paidOff !== undefined) return;
      d.paidOff = true;
      changed = true;
      data.bills.filter(function (b) { return b.linkedDebtId === d.id; }).forEach(function (bill) {
        data.bills.forEach(function (b) { if (!b.paid && isLeftoverOf(b, bill)) b.debtCleared = true; });
      });
    });
    return changed;
  }

  /* Is nothing due on this bill because its debt is paid off? */
  function billCleared(data, bill) {
    if (bill.debtCleared) return true;
    return !!bill.linkedDebtId && data.debts.some(function (d) { return d.id === bill.linkedDebtId && d.paidOff === true; });
  }

  var api = { sync: sync, billCleared: billCleared, isLeftoverOf: isLeftoverOf };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.DebtDone = api;
})(this);
