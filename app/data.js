// Pocket Table - data layer.
// Everything the app knows lives in one plain state object. This file
// owns the demo seed, localStorage persistence, and the shared helpers
// (money formatting, dates, escaping, totals, the debt simulator) that
// the views and the controller rely on.

const PT_KEY = 'pocket-table-v1';

// Every category belongs to exactly one money type. The tracker form
// derives a transaction's type from its category through this table,
// which keeps the 50/30/20 planner maths consistent everywhere.
const PT_TYPES = {
  'Salary': 'income',
  'Rent': 'need',
  'Groceries': 'need',
  'Utilities': 'need',
  'Transport': 'need',
  'Insurance': 'need',
  'Health': 'need',
  'Dining Out': 'want',
  'Streaming': 'want',
  'Shopping': 'want',
  'Fun': 'want',
  'Emergency Fund': 'saving',
  'Bali Trip': 'saving',
  'Investments': 'saving'
};

// Seed dates are generated relative to "now" so the demo always shows
// a household part-way through the current month. Day numbers are
// clamped to the real length of the month (February stops at 28/29).
function ptDay(dayNum) {
  const now = new Date();
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const d = Math.min(dayNum, last);
  const dt = new Date(now.getFullYear(), now.getMonth(), d);
  return dt.toISOString().slice(0, 10);
}

function ptTodayISO() {
  return new Date().toISOString().slice(0, 10);
}

let ptIdCounter = 0;
function ptId() {
  ptIdCounter += 1;
  return 'tx-' + Date.now().toString(36) + '-' + ptIdCounter;
}

// Build one seed transaction. The type is looked up from the category
// so the seed can never disagree with the planner's grouping.
function ptTx(id, day, label, category, amount) {
  return {
    id: id,
    date: ptDay(day),
    label: label,
    category: category,
    type: PT_TYPES[category],
    amount: amount
  };
}

// The demo household: the Alvarez family, $5,200 take-home pay, a plan
// that fits under that income, two savings goals and three debts.
function ptSeed() {
  const transactions = [
    ptTx('seed-01', 1, 'Paycheck - Alvarez Consulting', 'Salary', 5200),
    ptTx('seed-02', 2, 'Rent payment', 'Rent', 1450),
    ptTx('seed-03', 3, 'SuperMart weekly shop', 'Groceries', 186.40),
    ptTx('seed-04', 4, 'Electric bill', 'Utilities', 96.20),
    ptTx('seed-05', 5, 'Metro card top-up', 'Transport', 60),
    ptTx('seed-06', 5, 'Transfer to emergency fund', 'Emergency Fund', 300),
    ptTx('seed-07', 6, 'Streaming bundle (video + music)', 'Streaming', 27.99),
    ptTx('seed-08', 7, 'Water bill', 'Utilities', 48.60),
    ptTx('seed-09', 8, 'Farmers market run', 'Groceries', 74.25),
    ptTx('seed-10', 9, 'Car insurance premium', 'Insurance', 185),
    ptTx('seed-11', 10, "Dinner at Luna's", 'Dining Out', 82.50),
    ptTx('seed-12', 11, 'Gas refill', 'Transport', 52.30),
    ptTx('seed-13', 12, 'Transfer to Bali trip fund', 'Bali Trip', 180),
    ptTx('seed-14', 13, 'SuperMart weekly shop', 'Groceries', 172.85),
    ptTx('seed-15', 14, 'New running shoes', 'Shopping', 119.99),
    ptTx('seed-16', 15, 'Internet bill', 'Utilities', 59.99),
    ptTx('seed-17', 16, 'Coffee with friends', 'Dining Out', 24.75),
    ptTx('seed-18', 17, 'Pharmacy run', 'Health', 32.40),
    ptTx('seed-19', 18, 'Movie night tickets', 'Fun', 36),
    ptTx('seed-20', 19, 'Grocery top-up', 'Groceries', 58.10),
    ptTx('seed-21', 20, 'Bookstore haul', 'Shopping', 64.20),
    ptTx('seed-22', 21, 'Transfer to investments', 'Investments', 250)
  ];

  return {
    household: 'The Alvarez Family',
    income: 5200,
    plan: {
      'Rent': 1450,
      'Groceries': 700,
      'Utilities': 230,
      'Transport': 260,
      'Insurance': 190,
      'Health': 90,
      'Dining Out': 320,
      'Streaming': 45,
      'Shopping': 420,
      'Fun': 150,
      'Emergency Fund': 300,
      'Bali Trip': 180,
      'Investments': 250
    },
    transactions: transactions,
    goals: [
      { id: 'goal-emergency', name: 'Emergency fund', target: 10000, saved: 4200, monthly: 300 },
      { id: 'goal-bali', name: 'Bali trip', target: 3500, saved: 950, monthly: 180 }
    ],
    debts: [
      { id: 'debt-card', name: 'Credit card', balance: 2400, apr: 22, minimum: 65 },
      { id: 'debt-loan', name: 'Personal loan', balance: 5800, apr: 11, minimum: 140 },
      { id: 'debt-store', name: 'Store card', balance: 750, apr: 26, minimum: 35 }
    ],
    extraPayment: 250
  };
}

// ---------------------------------------------------------------------
// Persistence. The whole state is stored as one JSON blob. Loading is
// defensive: a missing or corrupt blob simply reseeds the demo, so the
// app can never boot into a broken blank page.
// ---------------------------------------------------------------------

function ptSave(state) {
  try {
    localStorage.setItem(PT_KEY, JSON.stringify(state));
  } catch (err) {
    // Storage can be unavailable (private mode, quota). The app keeps
    // running with the in-memory copy for this session.
  }
}

function ptLoad() {
  try {
    const raw = localStorage.getItem(PT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.transactions) && parsed.plan) {
        return parsed;
      }
    }
  } catch (err) {
    // Fall through to a fresh seed below.
  }
  const fresh = ptSeed();
  ptSave(fresh);
  return fresh;
}

function ptReset() {
  const fresh = ptSeed();
  ptSave(fresh);
  return fresh;
}

// ---------------------------------------------------------------------
// Small shared helpers.
// ---------------------------------------------------------------------

function fmtMoney(n) {
  return Number(n).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

// Escape anything a user typed before it goes into HTML.
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function ptIsThisMonth(iso) {
  const now = new Date();
  const d = new Date(iso + 'T12:00:00');
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

function ptMonthTransactions(state) {
  return state.transactions.filter(function (t) { return ptIsThisMonth(t.date); });
}

// Sum amounts for one type within a list of transactions.
function ptSumByType(list, type) {
  return list.reduce(function (acc, t) {
    return t.type === type ? acc + t.amount : acc;
  }, 0);
}

// Map of category -> amount actually spent/saved this month.
function ptActualByCategory(state) {
  const out = {};
  ptMonthTransactions(state).forEach(function (t) {
    if (t.type === 'income') return;
    out[t.category] = (out[t.category] || 0) + t.amount;
  });
  return out;
}

// Planned total for a set of categories (used by the planner groups).
function ptPlannedFor(state, categories) {
  return categories.reduce(function (acc, c) {
    return acc + (state.plan[c] || 0);
  }, 0);
}

// Whole weeks left in the current month, counting the current partial
// week, and never dropping below one.
function ptWeeksLeft() {
  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = lastDay - now.getDate() + 1;
  return Math.max(1, Math.ceil(daysLeft / 7));
}

// Month name a goal lands in if it keeps its monthly contribution.
function ptGoalETA(goal) {
  const remaining = Math.max(0, goal.target - goal.saved);
  if (remaining === 0) return 'Fully funded';
  if (goal.monthly <= 0) return 'No monthly amount set';
  const months = Math.ceil(remaining / goal.monthly);
  const eta = new Date();
  eta.setMonth(eta.getMonth() + months);
  const name = eta.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  return name + ' (' + months + ' mo)';
}

// ---------------------------------------------------------------------
// Debt payoff simulator. The household pays every minimum each month
// plus a fixed extra amount. The extra (and any minimum freed when a
// debt dies) is aimed at one target debt: the smallest balance for
// "snowball", the highest APR for "avalanche". Interest accrues
// monthly at APR/12 on the balance carried into the month.
// ---------------------------------------------------------------------

function ptSimulate(debts, extra, strategy) {
  const work = debts.map(function (d) {
    return {
      name: d.name,
      balance: d.balance,
      apr: d.apr,
      minimum: d.minimum
    };
  });
  const monthlyBudget = debts.reduce(function (acc, d) {
    return acc + d.minimum;
  }, 0) + extra;

  const startTotal = work.reduce(function (acc, d) { return acc + d.balance; }, 0);
  const series = [startTotal];
  let totalInterest = 0;
  let months = 0;
  const MAX_MONTHS = 600;

  function totalBalance() {
    return work.reduce(function (acc, d) { return acc + d.balance; }, 0);
  }

  function pickTarget() {
    const active = work.filter(function (d) { return d.balance > 0.005; });
    if (active.length === 0) return null;
    if (strategy === 'snowball') {
      active.sort(function (a, b) { return a.balance - b.balance; });
    } else {
      active.sort(function (a, b) { return b.apr - a.apr; });
    }
    return active[0];
  }

  while (totalBalance() > 0.005 && months < MAX_MONTHS) {
    months += 1;
    let budget = monthlyBudget;

    // 1) Interest lands first, on every balance still open.
    work.forEach(function (d) {
      if (d.balance > 0) {
        const interest = d.balance * (d.apr / 100 / 12);
        d.balance += interest;
        totalInterest += interest;
      }
    });

    // 2) Every open debt gets its minimum (or its full balance when
    //    the balance is smaller than the minimum).
    work.forEach(function (d) {
      if (d.balance > 0 && budget > 0) {
        const pay = Math.min(d.minimum, d.balance, budget);
        d.balance -= pay;
        budget -= pay;
      }
    });

    // 3) Whatever budget is left attacks the target debt; when the
    //    target dies mid-month the leftover cascades to the next one.
    let guard = 0;
    while (budget > 0.005 && guard < 50) {
      guard += 1;
      const target = pickTarget();
      if (!target) break;
      const pay = Math.min(target.balance, budget);
      target.balance -= pay;
      budget -= pay;
    }

    series.push(Math.max(0, totalBalance()));
  }

  return {
    months: months,
    totalInterest: totalInterest,
    series: series
  };
}

// Run both strategies and describe which one wins.
function ptCompareDebts(state) {
  const snowball = ptSimulate(state.debts, state.extraPayment, 'snowball');
  const avalanche = ptSimulate(state.debts, state.extraPayment, 'avalanche');
  let winner = 'tie';
  if (avalanche.totalInterest < snowball.totalInterest - 0.005) winner = 'avalanche';
  if (snowball.totalInterest < avalanche.totalInterest - 0.005) winner = 'snowball';
  return {
    snowball: snowball,
    avalanche: avalanche,
    winner: winner,
    saved: Math.abs(snowball.totalInterest - avalanche.totalInterest)
  };
}
