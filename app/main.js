// Pocket Table — router and wiring.
//
// Routes (hash-based, no build step):
//   #/          dashboard — income, planned vs actual, remaining, safe to spend
//   #/planner   50/30/20 planner
//   #/tracker   expense tracker
//   #/goals     savings goals
//   #/debts     debt payoff, snowball vs avalanche
//
// window.__shotReady is false while a page is rendering and true once it
// is on screen, so a screenshot script knows when to capture.

import { STORAGE_KEY, demoHousehold, loadOrDemo, uid, writeState } from './data.js';
import { dashboard, debts, goals, notFound, planner, tracker } from './views.js';

const app = document.getElementById('app');
let state = loadOrDemo();
let txFilter = 'all';
let editingTx = null;

const PAGE_TITLES = {
  dashboard: 'Pocket Table — one household budget, on one table',
  planner: '50/30/20 planner | Pocket Table',
  tracker: 'Expense tracker | Pocket Table',
  goals: 'Savings goals | Pocket Table',
  debts: 'Debt payoff | Pocket Table',
};

function route() {
  const hash = location.hash || '#/';
  if (hash.startsWith('#/planner')) return 'planner';
  if (hash.startsWith('#/tracker')) return 'tracker';
  if (hash.startsWith('#/goals')) return 'goals';
  if (hash.startsWith('#/debts')) return 'debts';
  return 'dashboard';
}

function render(keepScroll = false) {
  window.__shotReady = false;
  const page = route();
  document.title = PAGE_TITLES[page];
  if (page === 'tracker') app.innerHTML = tracker(state, txFilter, editingTx);
  else if (page === 'planner') app.innerHTML = planner(state);
  else if (page === 'goals') app.innerHTML = goals(state);
  else if (page === 'debts') app.innerHTML = debts(state);
  else if (page === 'dashboard') app.innerHTML = dashboard(state);
  else app.innerHTML = notFound();
  document.querySelectorAll('.tabs a').forEach((a) => {
    a.classList.toggle('active', a.dataset.tab === page);
  });
  if (!keepScroll) window.scrollTo(0, 0);
  window.__shotReady = true;
}

function persist() {
  writeState(state);
}

function asNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

document.getElementById('reset-demo').addEventListener('click', () => {
  if (!window.confirm('Restore the demo household? Your current budget will be replaced.')) return;
  localStorage.removeItem(STORAGE_KEY);
  state = demoHousehold();
  persist();
  txFilter = 'all';
  editingTx = null;
  render();
});

window.addEventListener('hashchange', () => {
  editingTx = null;
  render();
});

// ---- form submits ---------------------------------------------------------

document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  event.preventDefault();

  if (form.id === 'tx-form') {
    const date = form.querySelector('#tx-date').value;
    const desc = form.querySelector('#tx-desc').value.trim();
    const category = form.querySelector('#tx-cat').value;
    const amount = asNumber(form.querySelector('#tx-amount').value, NaN);
    if (!date || !desc || !amount || amount <= 0) return;
    const editing = form.dataset.editing;
    if (editing) {
      const row = state.transactions.find((tx) => tx.id === editing);
      if (row) Object.assign(row, { date, desc, category, amount });
      editingTx = null;
    } else {
      state.transactions.push({ id: uid(), date, desc, category, amount });
    }
    persist();
    render(true);
    return;
  }

  if (form.id === 'goal-form') {
    const name = form.querySelector('#goal-name').value.trim();
    const target = asNumber(form.querySelector('#goal-target').value, NaN);
    const saved = Math.max(0, asNumber(form.querySelector('#goal-saved-new').value));
    const monthly = Math.max(0, asNumber(form.querySelector('#goal-monthly-new').value));
    if (!name || !target || target <= 0) return;
    state.goals.push({ id: uid(), name, target, saved, monthly });
    persist();
    render(true);
    return;
  }

  if (form.id === 'debt-form') {
    const name = form.querySelector('#debt-name').value.trim();
    const balance = asNumber(form.querySelector('#debt-balance').value, NaN);
    const apr = Math.max(0, asNumber(form.querySelector('#debt-apr').value));
    const min = Math.max(0, asNumber(form.querySelector('#debt-min').value));
    if (!name || !balance || balance <= 0) return;
    state.debts.push({ id: uid(), name, balance, apr, min });
    persist();
    render(true);
  }
});

// ---- button clicks ----------------------------------------------------------

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  const id = button.dataset.id;

  if (action === 'save-planner') {
    state.income = Math.max(0, asNumber(document.getElementById('income-input').value));
    document.querySelectorAll('[data-plan]').forEach((input) => {
      state.plans[input.dataset.plan] = Math.max(0, asNumber(input.value));
    });
    persist();
    render(true);
    return;
  }

  if (action === 'save-extra') {
    state.extra = Math.max(0, asNumber(document.getElementById('extra-input').value));
    persist();
    render(true);
    return;
  }

  if (action === 'save-goal') {
    const goal = state.goals.find((g) => g.id === id);
    if (!goal) return;
    goal.saved = Math.max(0, asNumber(document.getElementById(`goal-saved-${id}`).value));
    goal.monthly = Math.max(0, asNumber(document.getElementById(`goal-monthly-${id}`).value));
    persist();
    render(true);
    return;
  }

  if (action === 'delete-goal') {
    state.goals = state.goals.filter((g) => g.id !== id);
    persist();
    render(true);
    return;
  }

  if (action === 'delete-debt') {
    state.debts = state.debts.filter((d) => d.id !== id);
    persist();
    render(true);
    return;
  }

  if (action === 'edit-tx') {
    editingTx = id;
    render(true);
    return;
  }

  if (action === 'cancel-edit') {
    editingTx = null;
    render(true);
    return;
  }

  if (action === 'delete-tx') {
    state.transactions = state.transactions.filter((tx) => tx.id !== id);
    if (editingTx === id) editingTx = null;
    persist();
    render(true);
  }
});

// ---- tracker filter ---------------------------------------------------------

document.addEventListener('change', (event) => {
  if (event.target.id === 'tx-filter') {
    txFilter = event.target.value;
    render(true);
  }
});

render();
