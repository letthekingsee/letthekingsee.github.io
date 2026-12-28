// The whole app run in a stand-in page (jsdom), for machines with no browser: it opens with no errors, the crew's
// logging turns on with a pasted key and with the key Rounds already has, the phone's public key goes up once, an
// invoice and a payment locked the standard way land on the Income screen within seconds, a copy is never used twice,
// a backup brought in can't bring them in again, and nothing about money ever goes to GitHub. Layout and tap sizes
// need a real browser: tests/e2e/run.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { IDBFactory } from 'fake-indexeddb';
import { ROOT, sleep, until, fakeGitHub, lockForAll, SAMPLE, open, data, click } from './helpers.mjs';


test('crew logging: off, a pasted key, entries landing, used once, nothing about money sent', { timeout: 120000 }, async () => {
  const gh = fakeGitHub();
  const phoneDb = new IDBFactory();
  const phone = await open(gh, { idb: phoneDb });
  const { w, d } = phone;
  await until(() => d.querySelector('#crewStatus.off'));
  assert.match(d.querySelector('#crewStatus').textContent, /off on this device/);

  click(d, '#btnCrew');
  await until(() => d.querySelector('#f-crew-token'));
  assert.match(d.querySelector('#modalCard').textContent, /only they can open it/);
  d.querySelector('#f-crew-token').value = 'fake1';
  click(d, '#f-crew-save');
  await until(() => d.querySelector('#crewStatus.on'));
  const keyWrites = gh.writes.filter((x) => x.name === 'runway/keys.json');
  assert.equal(keyWrites.length, 1, 'the public key goes up once');
  assert.equal(JSON.parse(keyWrites[0].text).keys[0].jwk.alg, 'RSA-OAEP-256');
  assert.match(JSON.parse(keyWrites[0].text).keys[0].seen, /^\d{4}-\d{2}-\d{2}$/, 'with the day it was last used');
  click(d, '#btnCrew');
  await until(() => /DEVICES THAT CAN OPEN ENTRIES/.test(d.querySelector('#modalCard').textContent));
  assert.match(d.querySelector('.crew-devices').textContent, /\(this one\)/, 'he can check which devices are listed');
  w.RunwayApp.closeModal();
  const early = data(w); // a backup from before the crew's entries

  const keys = gh.files['runway/keys.json'].text;
  gh.add({ id: 'e1', at: '2026-12-14T21:00:00Z', for: lockForAll(keys, { kind: 'invoice', name: 'Sample Client, Example Studio', amount: 1234.56, date: '2099-01-10', ref: '9001', from: 'Rose' }) });
  const t0 = Date.now();
  await until(() => d.querySelector('#income-pending .item.is-new'));
  assert.ok(Date.now() - t0 < 7000, `shows within seconds (${Date.now() - t0} ms)`);
  const row = d.querySelector('#income-pending .item.is-new').textContent;
  assert.match(row, /Sample Client, Example Studio/);
  assert.match(row, /\$1,234\.56/);
  assert.match(row, /From Rose\./);
  assert.doesNotMatch(row, /not confirmed|not counted on/, 'confirmed income carries no doubt on its line');
  assert.equal(data(w).income.find((i) => i.agentRef === '9001').confidence, 'confirmed');
  assert.match(d.querySelector('#income-pending .item.is-new .chip.new').textContent, /NEW/);
  assert.equal(d.querySelector('#tab-n-income').textContent, '1', 'the Income tab carries a count while it is new');
  assert.ok(d.querySelector('#crewNote').classList.contains('show'), 'a note says it arrived');
  assert.ok(d.querySelector('#tabbar .tab[data-screen="income"]').classList.contains('has-new'));

  gh.add({ id: 'e2', at: '2026-12-14T21:01:00Z', for: lockForAll(keys, { kind: 'payment', name: 'Sample Client, Example Studio', amount: 1234.56, date: '2026-12-15', ref: '9001', from: 'Rose' }) });
  gh.add({ id: 'e3', at: '2026-12-14T21:02:00Z', for: lockForAll(keys, { kind: 'invoice', name: 'Sample Client, Example Studio', amount: 1234.56, date: '2099-01-10', ref: '9001', from: 'Rose' }) });
  gh.add({ id: 'e4', at: '2026-12-14T21:03:00Z', for: { 'dev-someone-else': ['bm9wZQ=='] } });
  await until(() => data(w).agentApplied && data(w).agentApplied.length === 3);
  const mine = data(w).income.filter((i) => i.agentRef === '9001');
  assert.equal(mine.length, 1, 'the second copy of the invoice adds nothing');
  assert.equal(mine[0].received, true, 'the payment marks it received');
  assert.equal(mine[0].receivedDate, '2026-12-15');
  assert.equal(data(w).accounts[0].balance, 2400, 'nothing goes into an account by itself');

  // The payment asks which account it went into, as when he ticks one by hand.
  await until(() => d.querySelector('#income-came-in [data-act="crew-to-account"]'));
  assert.match(d.querySelector('#income-came-in').textContent, /CAME IN, PICK THE ACCOUNT\s*1/);
  assert.match(d.querySelector('#income-came-in').textContent, /Which account did it go into\?/);
  assert.equal(d.querySelector('#income-pending [data-act="crew-to-account"]'), null, 'not listed as pending');
  click(d, '#income-came-in [data-act="crew-to-account"]');
  await until(() => d.querySelector('#f-crewacct-add'));
  assert.equal(d.querySelector('#f-crewacct-amount').value, '1234.56');
  click(d, '#f-crewacct-add');
  await until(() => !data(w).income.find((i) => i.agentRef === '9001').agentToAccount);
  assert.equal(data(w).accounts[0].balance, 3634.56, 'added to Checking');
  assert.match(d.querySelector('#income-received').textContent, /Sample Client, Example Studio/);
  assert.equal(d.querySelector('#income-came-in').textContent, '', 'answered: the heading goes');

  click(d, '#tabbar .tab[data-screen="income"]');
  click(d, '#tabbar .tab[data-screen="bills"]');
  assert.equal(data(w).agentNew.length, 0, 'leaving Income clears the new marks');

  // A backup brought in can't bring the crew's entries in again, and one from before they came gets them back.
  const input = d.querySelector('#importFile');
  Object.defineProperty(input, 'files', { value: [{}] });
  const bringIn = async (backup) => {
    w.FileReader = class { readAsText() { this.result = JSON.stringify(backup); this.onload(); } };
    input.dispatchEvent(new w.Event('change'));
    await sleep(6500);
  };
  await bringIn(data(w));
  assert.equal(data(w).income.filter((i) => i.agentRef === '9001').length, 1, 'a backup from now adds nothing twice');
  await bringIn(early);
  const back = data(w).income.filter((i) => i.agentRef === '9001');
  assert.equal(back.length, 1, 'a backup from before: the entries come back once');
  assert.equal(back[0].received, true);

  const sent = () => gh.writes.map((x) => x.text).join('\n');
  assert.doesNotMatch(sent(), /1234|1,234|3634|Sample Client|2400|Studio rent|Booking deposit|Checking/);
  assert.equal(gh.writes.filter((x) => x.name === 'runway/inbox.json').length, 0, 'a device never writes the inbox');
  assert.deepEqual(phone.errors, []);
  phone.close();

  // A second device that already has Rounds set up turns on by itself and adds its own key.
  const idb = new IDBFactory();
  await new Promise((ok) => {
    const r = idb.open('rounds-device', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('meta', { keyPath: 'key' });
    r.onsuccess = () => { const tx = r.result.transaction('meta', 'readwrite'); tx.objectStore('meta').put({ key: 'sync', value: { repo: 'screenersbear/rounds-data', token: 'fake1' } }); tx.oncomplete = () => { r.result.close(); ok(); }; };
  });
  const mac = await open(gh, { idb });
  await until(() => mac.d.querySelector('#crewStatus.on'));
  assert.equal(JSON.parse(gh.files['runway/keys.json'].text).keys.length, 2);
  assert.deepEqual(mac.errors, []);
  mac.close();

  // Back on the phone, the new device is pointed out until he looks, and he can take one off the list.
  const again = await open(gh, { idb: phoneDb });
  await until(() => /A new device can open the crew's entries: browser\. Check it's yours\./.test(again.d.querySelector('#crewStatus').textContent));
  click(again.d, '#crewStatus [data-crew-setup]');
  await until(() => again.d.querySelector('[data-remove-device]'));
  assert.match(again.d.querySelector('.crew-devices').textContent, /\(new\)/);
  await until(() => !/A new device/.test(again.d.querySelector('#crewStatus').textContent));
  click(again.d, '[data-remove-device]');
  await until(() => JSON.parse(gh.files['runway/keys.json'].text).keys.length === 1);
  assert.doesNotMatch(sent(), /1234|Sample Client|2400/);
  assert.deepEqual(again.errors, []);
  again.close();
});

test('a key GitHub turns down shows what to do, in plain words', { timeout: 60000 }, async () => {
  const gh = fakeGitHub('the-right-key');
  const idb = new IDBFactory();
  const app = await open(gh, { idb });
  click(app.d, '#btnCrew');
  await until(() => app.d.querySelector('#f-crew-token'));
  app.d.querySelector('#f-crew-token').value = 'an-old-key';
  click(app.d, '#f-crew-save');
  await until(() => app.d.querySelector('#crewStatus.trouble'));
  assert.match(app.d.querySelector('#crewStatus').textContent, /turned the key down/);
  assert.ok(app.d.querySelector('#crewStatus [data-crew-setup]'), 'with a way to paste a new one');
  app.close();
});

test('bills wait in Coming Up until their month, and Start next month leaves them where they are', { timeout: 60000 }, async () => {
  const t = new Date();
  const month = (n) => { const d = new Date(t.getFullYear(), t.getMonth() + n, 15); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-15`; };
  const bill = (id, name, dueDate, recurrence, paid = false) => ({ ...SAMPLE.bills[0], id, name, dueDate, recurrence, paid });
  const bills = [bill('b1', 'Rent', month(0), 'monthly'), bill('b2', 'Internet', month(1), 'monthly'), bill('b3', 'Yearly renewal', month(11), 'yearly'),
    bill('b4', 'Late', month(-1), 'once'), bill('b5', 'No date', '', 'once'), bill('b6', 'Phone', month(0), 'monthly', true)];
  const app = await open(fakeGitHub(), { before: (w) => w.localStorage.setItem('runway_v1', JSON.stringify({ ...SAMPLE, bills })) });
  const { d, w } = app;
  const names = (sel) => [...d.querySelectorAll(`${sel} .item .t`)].map((x) => x.textContent.trim());
  assert.deepEqual(names('#bills-pending'), ['Late', 'Rent', 'No date']);
  assert.deepEqual(names('#bills-later'), ['Internet', 'Yearly renewal']);
  assert.equal(d.querySelector('#count-bills-later').textContent, '2');
  assert.ok(d.querySelector('#bills-later').classList.contains('collapsed'), 'shut to start');

  click(d, '#btnReset');
  await until(() => d.querySelector('#f-ask-yes'));
  click(d, '#f-ask-yes');
  await until(() => data(w).paymentHistory.length === 1);
  const after = data(w).bills;
  const due = (id) => after.find((b) => b.id === id).dueDate;
  assert.deepEqual([due('b1'), due('b2'), due('b3'), due('b6')], [month(1), month(1), month(11), month(1)], 'later bills are not pushed on again');
  assert.deepEqual(after.filter((b) => b.carriedOver).map((b) => [b.name, b.dueDate]), [['Rent', month(0)]], 'only what was owed this month leaves a copy');
  assert.deepEqual(app.errors, []);
  app.close();
});

test('a paid-off debt is tucked away and its bill stops being due', { timeout: 60000 }, async () => {
  const t = new Date();
  const month = (n) => { const d = new Date(t.getFullYear(), t.getMonth() + n, 15); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-15`; };
  const card = (id, name, more) => ({ ...SAMPLE.bills[0], id, name, type: 'creditCard', dueDate: month(0), amountFull: 200, amountMin: 35, payMode: 'min', ...more });
  const debt = (id, name, balance, rank) => ({ id, name, balance, apr: 20, promos: [], priorityRank: rank, trackedInPriority: true });
  const sample = { ...SAMPLE,
    bills: [card('b1', 'Paid card', { linkedDebtId: 'd1', amountFull: 0 }), card('c1', 'Paid card', { carriedOver: true, recurrence: 'once', dueDate: month(-1) }),
      card('b2', 'Open card', { linkedDebtId: 'd2' })],
    debts: [debt('d1', 'Paid card', 0, 1), debt('d2', 'Open card', 200, 2)] };
  const app = await open(fakeGitHub(), { before: (w) => w.localStorage.setItem('runway_v1', JSON.stringify(sample)) });
  const { d, w } = app;
  const names = (sel) => [...d.querySelectorAll(`${sel} .item .t`)].map((x) => x.textContent.trim());

  // Already at $0 when the app opens, the way his was.
  assert.deepEqual(names('#bills-pending'), ['Open card']);
  assert.deepEqual(names('#bills-paid'), ['Paid card', 'Paid card']);
  click(d, '#bills-paid .item[data-id="c1"] .row');
  assert.equal(d.querySelector('#bills-paid .acts [data-act="edit-bill"]'), null, 'a leftover never asks for the new balance');
  assert.match(d.querySelector('#bills-paid .item[data-id="c1"]').textContent, /Left from a month before/);
  assert.deepEqual(names('#debts-list'), ['Open card']);
  assert.equal(d.querySelector('#debts-list .num').textContent, '1', 'the next debt is number 1');
  assert.deepEqual(names('#debts-paid'), ['Paid card']);
  assert.ok(d.querySelector('#debts-paid').classList.contains('collapsed'), 'shut to start');
  assert.doesNotMatch(d.querySelector('#debts-paid').textContent, /\$/, 'no $0');
  assert.equal(d.querySelector('#bills-paid .chip.late'), null, 'a cleared bill is never late');

  // Paying the other one off, from Priority.
  click(d, '#debts-list .item .row');
  click(d, '[data-act="pay-debt"]');
  d.querySelector('#f-debtpay-amount').value = '200';
  click(d, '#f-debtpay-save');
  assert.deepEqual(names('#bills-pending'), []);
  assert.match(d.querySelector('#debts-list').textContent, /Every debt is paid off/);
  assert.equal(d.querySelector('#count-debts-paid').textContent, '2');
  assert.equal(d.querySelector('#rw-billsSum').textContent, '$0.00', 'the forecast stops counting them');

  // Deleting the paid-off debt doesn't make its bill due again, and next month leaves no copies.
  // (its row is still the open one, from the payment above)
  click(d, '[data-act="del-debt"]');
  click(d, '#f-ask-yes');
  assert.deepEqual(names('#bills-pending'), []);
  click(d, '#btnReset');
  click(d, '#f-ask-yes');
  assert.deepEqual(data(w).bills.map((b) => [b.id, b.dueDate]), [['b1', month(1)], ['b2', month(1)]]);

  // Owing on it again: a new balance on the bill brings both back.
  click(d, '#bills-paid .item[data-id="b1"] .row');
  click(d, '[data-act="edit-bill"]');
  d.querySelector('#f-bill-full').value = '80';
  click(d, '#f-bill-save');
  assert.deepEqual(names('#bills-later'), ['Paid card']);
  assert.deepEqual(names('#debts-list'), ['Paid card']);
  assert.ok(d.querySelector('#debts-paid-fold').hidden, 'the fold goes when it is empty');
  assert.deepEqual(app.errors, []);
  app.close();
});

test('paying a debt off by marking its bill paid keeps what was paid on the row', { timeout: 60000 }, async () => {
  const t = new Date();
  const today = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  const bills = [{ ...SAMPLE.bills[0], id: 'b1', name: 'Card', type: 'creditCard', amountFull: 200, amountMin: 35, dueDate: today, linkedDebtId: 'd1' }, SAMPLE.bills[0]].map((b, i) => (i ? { ...b, id: 'b9' } : b));
  const debts = [{ id: 'd1', name: 'Card', balance: 200, apr: 20, promos: [], priorityRank: 1, trackedInPriority: true }];
  const app = await open(fakeGitHub(), { before: (w) => w.localStorage.setItem('runway_v1', JSON.stringify({ ...SAMPLE, bills, debts })) });
  const { d } = app;
  click(d, '#bills-pending .item .row');
  click(d, '[data-act="pay-full"]');
  click(d, '#f-paybill-skip');
  assert.equal(d.querySelector('#bills-paid .amt').textContent, '$200.00');
  assert.equal(d.querySelector('#count-debts-paid').textContent, '1');

  // A slip: Not paid puts the balance back and the bill is due again.
  click(d, '#bills-paid [data-act="unpay-bill"]');
  assert.equal(d.querySelector('#bills-pending .amt').textContent, '$200.00');
  assert.equal(d.querySelector('#priority-total-debt').textContent, '$200.00');
  assert.ok(d.querySelector('#debts-paid-fold').hidden);
  assert.deepEqual(app.errors, []);
  app.close();
});

test('debts paid off before the update: unlinked bills with that name are asked about once', { timeout: 60000 }, async () => {
  const t = new Date();
  const soon = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-28`;
  const bills = [{ ...SAMPLE.bills[0], id: 'b1', name: 'Card' }, { ...SAMPLE.bills[0], id: 'b2', name: 'card', dueDate: soon }, { ...SAMPLE.bills[0], id: 'b3' }];
  const debts = [{ id: 'd1', name: 'Card', balance: 0, apr: 20, promos: [], priorityRank: 1 }];
  const start = (saved) => open(fakeGitHub(), { before: (w) => w.localStorage.setItem('runway_v1', JSON.stringify(saved)) });
  const app = await start({ ...SAMPLE, bills, debts });
  assert.match(app.d.querySelector('#modalCard').textContent, /IS THIS BILL PAID OFF TOO\?/);
  assert.equal(app.d.querySelector('#count-bills-pending').textContent, '1', 'nothing is hidden before he answers');
  click(app.d, '#f-ask-yes');
  click(app.d, '#f-ask-no');
  assert.equal(app.d.querySelector('#count-bills-paid').textContent, '1');
  assert.equal(app.d.querySelector('#count-bills-pending').textContent, '1');
  click(app.d, '#btnReset');
  click(app.d, '#f-ask-yes');
  const saved = data(app.w);
  assert.deepEqual(saved.bills.filter((b) => b.carriedOver).map((b) => b.debtCleared), [false], 'its copy next month remembers Still due');
  assert.deepEqual(app.errors, []);
  app.close();
  const again = await start(saved);
  assert.doesNotMatch(again.d.querySelector('#modalCard').textContent, /PAID OFF TOO/);
  assert.equal(again.d.querySelector('#count-bills-paid').textContent, '1');
  again.close();
});
