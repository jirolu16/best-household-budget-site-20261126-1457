// Pocket Table - controller.
// Owns the single state object, the hash router, and every event
// handler. Views render pure HTML from state; this file swaps that
// HTML into the page and then attaches the behaviour each view needs.

let ptState = ptLoad();

// Tracker UI state lives outside the persisted state on purpose: the
// active filters and the row being edited are session details, not
// household data.
const ptFilters = { category: 'all', type: 'all' };
let ptEditingId = null;

const PT_ROUTES = {
  '#/': 'dashboard',
  '#/planner': 'planner',
  '#/tracker': 'tracker',
  '#/goals': 'goals',
  '#/debts': 'debts'
};

function ptCurrentRoute() {
  const hash = window.location.hash || '#/';
  return PT_ROUTES[hash] || 'dashboard';
}

// Highlight the nav link for the route currently on screen.
function ptPaintNav(route) {
  document.querySelectorAll('.nav a').forEach(function (a) {
    const target = PT_ROUTES[a.getAttribute('href')] || '';
    if (target === route) {
      a.classList.add('active');
    } else {
      a.classList.remove('active');
    }
  });
}

// Render the current route into the main element. After the HTML is
// in place, route-specific wiring runs (only the tracker has any).
function ptRender() {
  const route = ptCurrentRoute();
  const app = document.getElementById('app');
  let html = '';

  if (route === 'dashboard') html = viewDashboard(ptState);
  else if (route === 'planner') html = viewPlanner(ptState);
  else if (route === 'goals') html = viewGoals(ptState);
  else if (route === 'debts') html = viewDebts(ptState);
  else if (route === 'tracker') {
    const editing = ptEditingId
      ? ptState.transactions.find(function (t) { return t.id === ptEditingId; }) || null
      : null;
    html = viewTracker(ptState, ptFilters, editing);
  }

  app.innerHTML = html;
  ptPaintNav(route);
  if (route === 'tracker') ptWireTracker();
}

// ---------------------------------------------------------------------
// Tracker wiring: the add/edit form, the two filters, and the
// edit/delete buttons inside the table. Everything mutates ptState,
// saves it, and re-renders so the screen always reflects storage.
// ---------------------------------------------------------------------

function ptWireTracker() {
  const form = document.getElementById('tx-form');
  if (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      ptHandleTxSubmit(form);
    });
  }

  const cancelBtn = document.getElementById('cancel-edit');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', function () {
      ptEditingId = null;
      ptRender();
    });
  }

  const catSel = document.getElementById('filter-category');
  if (catSel) {
    catSel.addEventListener('change', function () {
      ptFilters.category = catSel.value;
      ptRender();
    });
  }
  const typeSel = document.getElementById('filter-type');
  if (typeSel) {
    typeSel.addEventListener('change', function () {
      ptFilters.type = typeSel.value;
      ptRender();
    });
  }

  document.querySelectorAll('[data-edit]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      ptEditingId = btn.getAttribute('data-edit');
      ptRender();
      const labelInput = document.querySelector('#tx-form input[name="label"]');
      if (labelInput) labelInput.focus();
    });
  });

  document.querySelectorAll('[data-del]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const id = btn.getAttribute('data-del');
      const tx = ptState.transactions.find(function (t) { return t.id === id; });
      const name = tx ? tx.label : 'this transaction';
      if (window.confirm('Delete "' + name + '"?')) {
        ptState.transactions = ptState.transactions.filter(function (t) {
          return t.id !== id;
        });
        if (ptEditingId === id) ptEditingId = null;
        ptSave(ptState);
        ptRender();
      }
    });
  });
}

// Read the form, validate lightly, and either update the row being
// edited or append a brand-new transaction.
function ptHandleTxSubmit(form) {
  const data = new FormData(form);
  const label = String(data.get('label') || '').trim();
  const category = String(data.get('category') || 'Groceries');
  const date = String(data.get('date') || ptTodayISO());
  const amount = parseFloat(String(data.get('amount') || '0'));

  if (!label) {
    window.alert('Please give the transaction a label.');
    return;
  }
  if (!isFinite(amount) || amount <= 0) {
    window.alert('Please enter an amount above zero.');
    return;
  }

  if (ptEditingId) {
    const tx = ptState.transactions.find(function (t) { return t.id === ptEditingId; });
    if (tx) {
      tx.label = label;
      tx.category = category;
      tx.type = PT_TYPES[category] || 'need';
      tx.date = date;
      tx.amount = amount;
    }
    ptEditingId = null;
  } else {
    ptState.transactions.push({
      id: ptId(),
      date: date,
      label: label,
      category: category,
      type: PT_TYPES[category] || 'need',
      amount: amount
    });
  }

  ptSave(ptState);
  ptRender();
}

// ---------------------------------------------------------------------
// Reset + boot. The reset button lives in the page footer (index.html)
// so it is reachable from every route; it confirms first because it
// throws away any edits the household made to the demo data.
// ---------------------------------------------------------------------

function ptWireReset() {
  const btn = document.getElementById('reset-demo');
  if (!btn) return;
  btn.addEventListener('click', function () {
    if (window.confirm('Reset everything back to the demo household? Your edits to transactions will be lost.')) {
      ptState = ptReset();
      ptEditingId = null;
      ptFilters.category = 'all';
      ptFilters.type = 'all';
      ptRender();
    }
  });
}

window.addEventListener('hashchange', ptRender);
ptWireReset();
ptRender();
