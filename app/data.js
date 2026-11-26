// Pocket Table — data layer.
//
// One plain object holds the whole household budget and is saved as JSON
// in localStorage under a single key. Every tool on the site (dashboard,
// planner, tracker, goals, debts) reads and writes that one object, so
// the numbers can never disagree with each other.
//
// On first visit the demo household below is loaded. "Reset demo" in the
// header restores it at any time.

export const STORAGE_KEY = 'pocket-table-v2';

// The three buckets of the 50/30/20 rule. Every category belongs to one.
export const GROUPS = {
  needs: { label: 'Needs', target: 50, color: '#276a3f' },
  wants: { label: 'Wants', target: 30, color: '#33597e' },
  savings: { label: 'Savings', target: 20, color: '#a86f14' },
};

export const CATEGORIES = [
  { name: 'Housing', group: 'needs', color: '#276a3f' },
  { name: 'Groceries', group: 'needs', color: '#4a9159' },
  { name: 'Transport', group: 'needs', color: '#6fae7d' },
  { name: 'Utilities', group: 'needs', color: '#95c29e' },
  { name: 'Health', group: 'needs', color: '#b5d2ba' },
  { name: 'Debt payments', group: 'needs', color: '#1c4d2c' },
  { name: 'Dining', group: 'wants', color: '#33597e' },
  { name: 'Entertainment', group: 'wants', color: '#5d86a6' },
  { name: 'Shopping', group: 'wants', color: '#8aabc0' },
  { name: 'Subscriptions', group: 'wants', color: '#aec4d3' },
  { name: 'Savings', group: 'savings', color: '#a86f14' },
  { name: 'Other', group: 'wants', color: '#8f867c' },
];

export function groupOfCategory(name) {
  const hit = CATEGORIES.find((c) => c.name === name);
  return hit ? hit.group : 'wants';
}

export function colorOfCategory(name) {
  const hit = CATEGORIES.find((c) => c.name === name);
  return hit ? hit.color : '#8f867c';
}

// ---- formatting and dates -----------------------------------------------

export function uid() {
  return `tx-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export function usd(n) {
  const v = Number(n) || 0;
  const sign = v < 0 ? '-' : '';
  return `${sign}$${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function thisMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function monthName(key) {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function daysRemaining() {
  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return Math.max(0, lastDay - now.getDate());
}

// Whole months until a goal is reached at a fixed monthly contribution.
export function monthsUntil(target, saved, monthly) {
  if (saved >= target) return 0;
  if (monthly <= 0) return null;
  return Math.ceil((target - saved) / monthly);
}

export function etaText(months) {
  if (months === null) return 'add a monthly amount to see when';
  if (months === 0) return 'reached';
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

// ---- persistence --------------------------------------------------------

export function readState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function writeState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function loadOrDemo() {
  const saved = readState();
  if (saved) return saved;
  const fresh = demoHousehold();
  writeState(fresh);
  return fresh;
}

// ---- the demo household -------------------------------------------------
//
// Dates are built from the current month, so the demo always reads as a
// lived-in month whenever the site is first opened. The Rivera household:
// two incomes, a flat, a credit card and a personal loan.

export function demoHousehold() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const day = (n) => `${y}-${m}-${String(n).padStart(2, '0')}`;
  const t = (n, what, category, amount) => ({ id: uid(), date: day(n), desc: what, category, amount });

  return {
    income: 4650,
    plans: { needs: 2350, wants: 1050, savings: 800 },
    extra: 120,
    transactions: [
      t(1, 'Rent — Willow Court flat', 'Housing', 1320),
      t(2, 'Weekly shop — GreenGrocer', 'Groceries', 172.5),
      t(3, 'Train monthly pass', 'Transport', 58),
      t(4, 'Electric + gas bill', 'Utilities', 104.2),
      t(5, 'Friday takeaway', 'Dining', 31.8),
      t(6, 'Movie night', 'Entertainment', 27),
      t(7, 'Dentist check-up', 'Health', 45),
      t(8, 'Weekly shop — GreenGrocer', 'Groceries', 158.9),
      t(9, 'Petrol', 'Transport', 41.75),
      t(10, 'Broadband bill', 'Utilities', 49.99),
      t(11, 'Birthday gift for Mum', 'Shopping', 42.5),
      t(12, 'Music streaming', 'Subscriptions', 11.99),
      t(13, 'Transfer to emergency fund', 'Savings', 350),
      t(14, 'School lunch money', 'Other', 22),
      t(15, 'Weekly shop — GreenGrocer', 'Groceries', 149.6),
      t(16, 'Credit card payment', 'Debt payments', 60),
      t(17, 'Personal loan payment', 'Debt payments', 145),
      t(18, 'Coffee and cake', 'Dining', 14.25),
      t(19, 'New school shoes', 'Shopping', 64.99),
      t(20, 'Water bill', 'Utilities', 38.4),
    ],
    goals: [
      { id: uid(), name: 'Emergency fund', target: 8000, saved: 3150, monthly: 350 },
      { id: uid(), name: 'New family car', target: 6000, saved: 1800, monthly: 250 },
    ],
    debts: [
      { id: uid(), name: 'Credit card', balance: 2400, apr: 22.99, min: 60 },
      { id: uid(), name: 'Personal loan', balance: 5600, apr: 9.5, min: 145 },
    ],
  };
}

// ---- month totals -------------------------------------------------------

export function transactionsInMonth(state, key) {
  const want = key || thisMonthKey();
  return state.transactions.filter((tx) => tx.date.slice(0, 7) === want);
}

export function spentInMonth(state, key) {
  return transactionsInMonth(state, key).reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
}

export function spentInGroup(state, group, key) {
  return transactionsInMonth(state, key)
    .filter((tx) => groupOfCategory(tx.category) === group)
    .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
}

// ---- debt payoff simulation ---------------------------------------------
//
// Month by month: interest accrues on each balance, every debt gets its
// minimum, then the leftover pool (the extra payment plus minimums freed
// as debts are cleared) goes to the priority debt. Snowball attacks the
// smallest balance first; avalanche attacks the highest APR first.
// Returns months to debt-free, total interest, and the total balance at
// the start of every month for the chart.

export function simulate(debts, extra, strategy) {
  const ordered = [...debts].sort((a, b) =>
    strategy === 'snowball' ? a.balance - b.balance : b.apr - a.apr,
  );
  const rows = ordered.map((d) => ({ ...d }));
  const series = [rows.reduce((s, d) => s + d.balance, 0)];
  let interestPaid = 0;
  let months = 0;
  const extraPay = Math.max(0, Number(extra) || 0);

  while (rows.some((d) => d.balance > 0.005) && months < 600) {
    months += 1;
    for (const d of rows) {
      if (d.balance <= 0) continue;
      const interest = (d.balance * d.apr) / 100 / 12;
      d.balance += interest;
      interestPaid += interest;
    }
    let pool = extraPay;
    for (const d of rows) {
      if (d.balance <= 0) continue;
      const pay = Math.min(d.balance, d.min);
      d.balance -= pay;
      pool += d.min - pay;
    }
    for (const d of rows) {
      if (pool <= 0) break;
      if (d.balance <= 0) continue;
      const pay = Math.min(d.balance, pool);
      d.balance -= pay;
      pool -= pay;
    }
    series.push(rows.reduce((s, d) => s + Math.max(0, d.balance), 0));
  }
  return { months, interest: interestPaid, series };
}
