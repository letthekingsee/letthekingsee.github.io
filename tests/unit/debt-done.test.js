// A debt at $0 is paid off, its bill stops being due, and nothing is lost if it is owed again.
const test = require('node:test');
const assert = require('node:assert/strict');
const { sync, billCleared } = require('../../lib/debt-done.js');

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
    bill('other', { carriedOver: true, fromBillId: 'b9' }), bill('same-name'), bill('paid', { carriedOver: true, paid: true })] };
  sync(data);
  assert.deepEqual(data.bills.filter((b) => b.debtCleared).map((b) => b.id), ['old', 'new']);
  delete data.bills[1].debtCleared; // he says it is still owed
  sync(data);
  assert.equal(billCleared(data, data.bills[1]), false, 'and it stays that way');
});
