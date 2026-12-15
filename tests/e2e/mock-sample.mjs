// Sample numbers shaped like the approved mock (docs/mockups/computer-2026-12-15/), dated from today so the rows
// read the same on any day: one late bill, two coming, one paid; a new entry from Rose; three debts; a $500 floor.
// Every name and amount is made up.
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const day = (n) => { const t = new Date(); return iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() + n)); };
const monday = () => { const t = new Date(); return iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() + ((t.getDay() === 0 ? -6 : 1) - t.getDay()))); };

export function mockSample() {
  const bill = (id, name, amount, due, more = {}) => ({ id, name, type: 'general', amountFull: amount, amountMin: amount, dueDate: due, payMode: 'full',
    recurrence: 'once', paid: false, bankAccountId: 'a1', autopay: false, linkedDebtId: null, ...more });
  return {
    accounts: [{ id: 'a1', name: 'Checking', balance: 2400 }, { id: 'a2', name: 'Savings', balance: 1800 }],
    creditCards: [], floatFloor: 500, billWindowDays: 30, priorityManualOverride: false, paymentHistory: [],
    lastWeeklyPopupWeek: monday(), debtCatchUpDone: true,
    bills: [bill('b1', 'Phone', 85, day(-1)), bill('b2', 'Software', 60, day(2)), bill('b3', 'Studio rent', 900, day(5)),
      bill('b4', 'Insurance', 140, day(-4), { paid: true })],
    income: [
      { id: 'i1', name: 'Sample retainer', amount: 1200, expectedDate: day(12), confidence: 'confirmed', recurrence: 'once', received: false, agentFrom: 'Rose' },
      { id: 'i2', name: 'Booking deposit', amount: 300, expectedDate: day(3), confidence: 'likely', recurrence: 'once', received: false },
      { id: 'i3', name: 'Sample shoot', amount: 800, expectedDate: day(-4), receivedDate: day(-4), confidence: 'confirmed', recurrence: 'once', received: true }],
    agentNew: ['i1'], agentSeen: [], agentApplied: [],
    debts: [
      { id: 'd1', name: 'Sample card', balance: 640, apr: 24, priorityRank: 1, trackedInPriority: true,
        promos: [{ id: 'p1', name: null, amount: 640, apr: 0, promoType: 'zeroPct', promoDeadline: day(180), revertApr: 24 }] },
      { id: 'd2', name: 'Sample loan', balance: 5200, apr: 11.2, priorityRank: 2, trackedInPriority: true, promos: [] },
      { id: 'd3', name: 'Old card', balance: 400, apr: null, priorityRank: 3, trackedInPriority: true, promos: [] }],
  };
}
