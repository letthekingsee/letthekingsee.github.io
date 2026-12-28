// A debt at $0 is paid off, its bill stops being due, and nothing is lost if it is owed again.
const test = require('node:test');
const assert = require('node:assert/strict');
const { sync, billCleared, toAskAbout } = require('../../lib/debt-done.js');

const bill = (id, more = {}) => ({ id, name: 'Sample card', type: 'creditCard', paid: false, linkedDebtId: null, ...more });

test('a debt at $0 is paid off and its bill is cleared; a balance brings both back', () => {
  const data = { debts: [{ id: 'd1', balance: 0 }, { id: 'd2', balance: 5 }], bills: [bill('b1', { linkedDebtId: 'd1' }), bill('b2', { linkedDebtId: 'd2' })] };
  assert.equal(sync(data), true);
  assert.equal(data.debts[0].paidOff, true);
  assert.deepEqual(data.bills.map((b) => billCleared(data, b)), [true, false]);
  assert.equal(sync(data), false, 'nothing more to do');
  data.debts[0].balance = 20;
  assert.equal(sync(data), true);
  assert.equal(billCleared(data, data.bills[0]), false);
});

test('a debt added with no balance yet is not paid off, until it has had one', () => {
  const data = { debts: [{ id: 'd1', balance: 0, paidOff: false }], bills: [bill('b1', { linkedDebtId: 'd1' })] };
  sync(data);
  assert.equal(billCleared(data, data.bills[0]), false);
  data.debts[0].balance = 20; sync(data);
  data.debts[0].balance = 0; sync(data);
  assert.equal(billCleared(data, data.bills[0]), true);
});

test('unpaid copies from months before are settled, other bills are left alone', () => {
  const data = { debts: [{ id: 'd1', balance: 0 }], bills: [bill('b1', { linkedDebtId: 'd1' }),
    bill('old', { carriedOver: true }), bill('new', { carriedOver: true, fromBillId: 'b1', name: 'Renamed since' }),
    bill('other', { carriedOver: true, fromBillId: 'b9' }), bill('rent', { name: 'Rent' }), bill('paid', { carriedOver: true, paid: true })] };
  sync(data);
  assert.deepEqual(data.bills.filter((b) => b.debtCleared).map((b) => b.id), ['old', 'new']);
  data.bills[1].debtCleared = false; // he says it is still owed
  sync(data);
  assert.equal(billCleared(data, data.bills[1]), false, 'and it stays that way');
});

test('data from before: a leftover saved under another kind is settled even when the debt was already marked', () => {
  const data = { debts: [{ id: 'd1', balance: 0, paidOff: true }], bills: [bill('b1', { linkedDebtId: 'd1' }),
    bill('old', { carriedOver: true, type: 'general', name: ' sample  Card' })] };
  assert.equal(sync(data), true);
  assert.equal(data.bills[1].debtCleared, true);
  assert.equal(sync(data), false);
});

test('an unlinked bill that looks like a paid-off debt is asked about, never settled on its own', () => {
  const data = { debts: [{ id: 'd1', name: 'Sample card', balance: 0, linkedBillId: 'was' }, { id: 'd2', name: 'Open', balance: 9 }],
    bills: [bill('same'), bill('was', { name: 'Renamed' }), bill('open', { name: 'Open' }), bill('no', { debtCleared: false }), bill('done', { paid: true }), bill('else', { name: 'Rent' })] };
  sync(data);
  assert.ok(data.bills.every((b) => !billCleared(data, b)));
  assert.deepEqual(toAskAbout(data).map((b) => b.id), ['same', 'was']);
});

test('an old copy that may belong to another bill of the same name is asked about; so is a bill unticked as debt', () => {
  const data = { debts: [{ id: 'd1', name: 'Sample card', balance: 0 }, { id: 'd2', name: 'Loan', balance: 0, trackedInPriority: false, linkedBillId: 'loan' }],
    bills: [bill('b1', { linkedDebtId: 'd1' }), bill('twin'), bill('old', { carriedOver: true }), bill('loan', { name: 'Loan' })] };
  sync(data);
  assert.equal(data.bills[2].debtCleared, undefined);
  assert.deepEqual(toAskAbout(data).map((b) => b.id), ['twin', 'old', 'loan']);
});
