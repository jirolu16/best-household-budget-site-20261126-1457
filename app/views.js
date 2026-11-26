// Pocket Table - views.
// Each view is a pure function from state to an HTML string. The
// controller in main.js drops the string into the page and then wires
// up any interactive bits (forms, filters, buttons) for that view.

// A circular progress ring drawn as two SVG circles: a soft track and
// a coloured arc whose length encodes the percentage. The percentage
// text sits in the middle via a wrapping element in the markup.
function ringSVG(pct, size, color) {
  const stroke = Math.max(6, Math.round(size / 9));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  const offset = c * (1 - clamped / 100);
  const mid = size / 2;
  return '' +
    '<svg class="ring" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="' + clamped.toFixed(0) + ' percent">' +
      '<circle cx="' + mid + '" cy="' + mid + '" r="' + r + '" fill="none" stroke="#e6e9f2" stroke-width="' + stroke + '"></circle>' +
      '<circle cx="' + mid + '" cy="' + mid + '" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="' + stroke + '" stroke-linecap="round" ' +
        'stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + offset.toFixed(1) + '" transform="rotate(-90 ' + mid + ' ' + mid + ')"></circle>' +
    '</svg>';
}

// One planned-vs-actual bar row for the dashboard. The scale is shared
// across rows (the largest of planned/actual in the whole list) so the
// bars stay honestly comparable.
function barRow(label, planned, actual, scale) {
  const planW = scale > 0 ? Math.max(2, (planned / scale) * 100) : 2;
  const actW = scale > 0 ? Math.max(2, (actual / scale) * 100) : 2;
  const over = actual - planned;
  const note = over > 0.005
    ? '<span class="over">+' + fmtMoney(over) + ' over</span>'
    : '<span class="under">' + fmtMoney(Math.abs(over)) + ' left</span>';
  return '' +
    '<div class="bar-row">' +
      '<div class="bar-head"><span>' + esc(label) + '</span>' + note + '</div>' +
      '<div class="bar-track"><div class="bar bar-plan" style="width:' + planW.toFixed(1) + '%"></div></div>' +
      '<div class="bar-track"><div class="bar bar-act" style="width:' + actW.toFixed(1) + '%"></div></div>' +
      '<div class="bar-nums">planned ' + fmtMoney(planned) + ' · spent ' + fmtMoney(actual) + '</div>' +
    '</div>';
}

// Small stat card used across the top of the dashboard.
function statCard(label, value, hint) {
  return '' +
    '<div class="stat">' +
      '<div class="stat-label">' + esc(label) + '</div>' +
      '<div class="stat-value">' + esc(value) + '</div>' +
      (hint ? '<div class="stat-hint">' + esc(hint) + '</div>' : '') +
    '</div>';
}

// ---------------------------------------------------------------------
// Dashboard: the month at a glance.
// ---------------------------------------------------------------------
function viewDashboard(state) {
  const monthTx = ptMonthTransactions(state);
  const income = ptSumByType(monthTx, 'income');
  const actualByCat = ptActualByCategory(state);

  const plannedTotal = Object.keys(state.plan).reduce(function (acc, c) {
    return acc + state.plan[c];
  }, 0);
  const actualTotal = Object.keys(actualByCat).reduce(function (acc, c) {
    return acc + actualByCat[c];
  }, 0);
  const remaining = income - actualTotal;
  const weeksLeft = ptWeeksLeft();
  const safePerWeek = remaining / weeksLeft;

  // Category bars share one scale so longer really means bigger.
  const cats = Object.keys(state.plan);
  let scale = 0;
  cats.forEach(function (c) {
    scale = Math.max(scale, state.plan[c], actualByCat[c] || 0);
  });
  const bars = cats.map(function (c) {
    return barRow(c, state.plan[c], actualByCat[c] || 0, scale);
  }).join('');

  const goalMini = state.goals.map(function (g) {
    const pct = g.target > 0 ? (g.saved / g.target) * 100 : 0;
    return '' +
      '<div class="goal-mini">' +
        '<div class="ring-wrap small">' + ringSVG(pct, 74, '#3d7bfd') +
          '<div class="ring-text">' + pct.toFixed(0) + '%</div>' +
        '</div>' +
        '<div>' +
          '<div class="goal-name">' + esc(g.name) + '</div>' +
          '<div class="goal-sub">' + fmtMoney(g.saved) + ' of ' + fmtMoney(g.target) + '</div>' +
          '<div class="goal-sub">ETA ' + esc(ptGoalETA(g)) + '</div>' +
        '</div>' +
      '</div>';
  }).join('');

  const recent = state.transactions.slice()
    .sort(function (a, b) { return b.date.localeCompare(a.date); })
    .slice(0, 5)
    .map(function (t) {
      const sign = t.type === 'income' ? '+' : '-';
      const cls = t.type === 'income' ? 'amt in' : 'amt out';
      return '<li><span class="tx-date">' + esc(t.date) + '</span>' +
        '<span class="tx-label">' + esc(t.label) + '</span>' +
        '<span class="' + cls + '">' + sign + fmtMoney(t.amount) + '</span></li>';
    }).join('');

  return '' +
    '<section class="page-head">' +
      '<h1>' + esc(state.household) + '</h1>' +
      '<p class="lede">One table for the whole month: what came in, what the plan says, and what actually left.</p>' +
    '</section>' +
    '<section class="stats">' +
      statCard('Income this month', fmtMoney(income), 'take-home pay') +
      statCard('Planned spend', fmtMoney(plannedTotal), 'budget for all categories') +
      statCard('Actual spend so far', fmtMoney(actualTotal), 'needs, wants and savings') +
      statCard('Remaining to spend', fmtMoney(remaining), 'income minus actual') +
      statCard('Safe to spend per week', fmtMoney(safePerWeek), 'across ' + weeksLeft + ' week(s) left') +
    '</section>' +
    '<section class="card">' +
      '<h2>Planned vs actual by category</h2>' +
      '<div class="legend"><span class="dot dot-plan"></span> planned <span class="dot dot-act"></span> actual</div>' +
      bars +
    '</section>' +
    '<section class="grid-2">' +
      '<div class="card"><h2>Savings goals</h2>' + goalMini +
        '<p class="more"><a href="#/goals">See goals in full</a></p></div>' +
      '<div class="card"><h2>Most recent activity</h2>' +
        '<ul class="recent">' + recent + '</ul>' +
        '<p class="more"><a href="#/tracker">Open the tracker</a></p></div>' +
    '</section>';
}

// ---------------------------------------------------------------------
// Planner: the 50/30/20 rule applied to this household's real numbers.
// ---------------------------------------------------------------------
function viewPlanner(state) {
  const monthTx = ptMonthTransactions(state);
  const actualByCat = ptActualByCategory(state);

  const groups = [
    { key: 'need', title: 'Needs', targetPct: 50 },
    { key: 'want', title: 'Wants', targetPct: 30 },
    { key: 'saving', title: 'Savings & debt-busting', targetPct: 20 }
  ];

  const rows = groups.map(function (g) {
    const cats = Object.keys(PT_TYPES).filter(function (c) {
      return PT_TYPES[c] === g.key;
    });
    const planned = ptPlannedFor(state, cats);
    const spent = cats.reduce(function (acc, c) {
      return acc + (actualByCat[c] || 0);
    }, 0);
    const target = state.income * g.targetPct / 100;
    const diff = planned - target;
    let note;
    if (Math.abs(diff) < 0.5) {
      note = 'Plan sits right on the ' + g.targetPct + '% target.';
    } else if (diff > 0) {
      note = 'Plan is ' + fmtMoney(diff) + ' over the ' + g.targetPct + '% target.';
    } else {
      note = 'Plan is ' + fmtMoney(Math.abs(diff)) + ' under the ' + g.targetPct + '% target.';
    }
    return '' +
      '<tr>' +
        '<td><strong>' + g.title + '</strong><div class="cell-sub">' + esc(cats.join(', ')) + '</div></td>' +
        '<td>' + g.targetPct + '%</td>' +
        '<td>' + fmtMoney(target) + '</td>' +
        '<td>' + fmtMoney(planned) + '</td>' +
        '<td>' + fmtMoney(spent) + '</td>' +
        '<td>' + esc(note) + '</td>' +
      '</tr>';
  }).join('');

  const planRows = Object.keys(state.plan).map(function (c) {
    const actual = actualByCat[c] || 0;
    const left = state.plan[c] - actual;
    return '<tr><td>' + esc(c) + '</td><td>' + esc(PT_TYPES[c]) + '</td>' +
      '<td>' + fmtMoney(state.plan[c]) + '</td><td>' + fmtMoney(actual) + '</td>' +
      '<td>' + (left < 0
        ? '<span class="over">' + fmtMoney(left) + '</span>'
        : fmtMoney(left)) + '</td></tr>';
  }).join('');

  return '' +
    '<section class="page-head"><h1>Planner</h1>' +
    '<p class="lede">The 50/30/20 rule: half of take-home pay for needs, thirty percent for wants, twenty percent for savings. Here is how this household\'s plan measures up.</p></section>' +
    '<section class="card"><h2>Rule check on ' + fmtMoney(state.income) + ' of income</h2>' +
      '<div class="table-scroll"><table class="tbl">' +
      '<thead><tr><th>Group</th><th>Target</th><th>Target amount</th><th>Planned</th><th>Spent so far</th><th>Note</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div></section>' +
    '<section class="card"><h2>Category plan for this month</h2>' +
      '<div class="table-scroll"><table class="tbl">' +
      '<thead><tr><th>Category</th><th>Type</th><th>Planned</th><th>Actual</th><th>Left</th></tr></thead>' +
      '<tbody>' + planRows + '</tbody></table></div></section>';
}

// ---------------------------------------------------------------------
// Tracker: the full transaction list with filters and an editor form.
// The form itself is wired up in main.js; this view renders whatever
// filter selection the controller passes in.
// ---------------------------------------------------------------------
function viewTracker(state, filters, editing) {
  const cats = Object.keys(PT_TYPES);
  const catOptions = ['<option value="all">All categories</option>'].concat(
    cats.map(function (c) {
      const sel = filters.category === c ? ' selected' : '';
      return '<option value="' + esc(c) + '"' + sel + '>' + esc(c) + '</option>';
    })
  ).join('');
  const typeOptions = ['all', 'income', 'need', 'want', 'saving'].map(function (t) {
    const sel = filters.type === t ? ' selected' : '';
    const label = t === 'all' ? 'All types' : t;
    return '<option value="' + t + '"' + sel + '>' + label + '</option>';
  }).join('');

  const formCatOptions = cats.map(function (c) {
    const sel = editing && editing.category === c ? ' selected' : '';
    return '<option value="' + esc(c) + '"' + sel + '>' + esc(c) + ' (' + PT_TYPES[c] + ')</option>';
  }).join('');

  const list = state.transactions.filter(function (t) {
    if (filters.category !== 'all' && t.category !== filters.category) return false;
    if (filters.type !== 'all' && t.type !== filters.type) return false;
    return true;
  }).slice().sort(function (a, b) { return b.date.localeCompare(a.date); });

  const totalIn = ptSumByType(list, 'income');
  const totalOut = list.reduce(function (acc, t) {
    return t.type === 'income' ? acc : acc + t.amount;
  }, 0);

  const rows = list.map(function (t) {
    return '<tr>' +
      '<td>' + esc(t.date) + '</td>' +
      '<td>' + esc(t.label) + '</td>' +
      '<td>' + esc(t.category) + '</td>' +
      '<td><span class="tag tag-' + esc(t.type) + '">' + esc(t.type) + '</span></td>' +
      '<td class="num">' + (t.type === 'income' ? '+' : '-') + fmtMoney(t.amount) + '</td>' +
      '<td class="row-actions">' +
        '<button type="button" class="btn small" data-edit="' + esc(t.id) + '">Edit</button> ' +
        '<button type="button" class="btn small danger" data-del="' + esc(t.id) + '">Delete</button>' +
      '</td></tr>';
  }).join('');

  const formTitle = editing ? 'Edit transaction' : 'Add a transaction';
  const submitLabel = editing ? 'Save changes' : 'Add transaction';

  return '' +
    '<section class="page-head"><h1>Tracker</h1>' +
    '<p class="lede">Every transaction for the household. Add, edit or remove entries; totals below follow the filters.</p></section>' +
    '<section class="card">' +
      '<h2>' + formTitle + '</h2>' +
      '<form id="tx-form" class="tx-form">' +
        '<label>Date <input type="date" name="date" required value="' + esc(editing ? editing.date : ptTodayISO()) + '"></label>' +
        '<label>Label <input type="text" name="label" required maxlength="60" placeholder="What was it?" value="' + esc(editing ? editing.label : '') + '"></label>' +
        '<label>Category <select name="category">' + formCatOptions + '</select></label>' +
        '<label>Amount <input type="number" name="amount" required min="0.01" step="0.01" placeholder="0.00" value="' + (editing ? editing.amount : '') + '"></label>' +
        '<div class="form-actions">' +
          '<button type="submit" class="btn primary">' + submitLabel + '</button>' +
          (editing ? '<button type="button" class="btn" id="cancel-edit">Cancel edit</button>' : '') +
        '</div>' +
      '</form>' +
    '</section>' +
    '<section class="card">' +
      '<div class="filter-row">' +
        '<label>Category <select id="filter-category">' + catOptions + '</select></label>' +
        '<label>Type <select id="filter-type">' + typeOptions + '</select></label>' +
      '</div>' +
      '<p class="totals">Showing ' + list.length + ' transaction(s) · money in ' + fmtMoney(totalIn) + ' · money out ' + fmtMoney(totalOut) + '</p>' +
      '<div class="table-scroll"><table class="tbl">' +
      '<thead><tr><th>Date</th><th>Label</th><th>Category</th><th>Type</th><th class="num">Amount</th><th></th></tr></thead>' +
      '<tbody>' + (rows || '<tr><td colspan="6">Nothing matches these filters yet.</td></tr>') + '</tbody>' +
      '</table></div>' +
    '</section>';
}

// ---------------------------------------------------------------------
// Goals: one card per goal with a big ring and an honest ETA.
// ---------------------------------------------------------------------
function viewGoals(state) {
  const cards = state.goals.map(function (g) {
    const pct = g.target > 0 ? (g.saved / g.target) * 100 : 0;
    const remaining = Math.max(0, g.target - g.saved);
    return '' +
      '<div class="card goal-card">' +
        '<div class="ring-wrap">' + ringSVG(pct, 132, '#3d7bfd') +
          '<div class="ring-text big">' + pct.toFixed(0) + '%</div>' +
        '</div>' +
        '<h2>' + esc(g.name) + '</h2>' +
        '<p class="goal-figure">' + fmtMoney(g.saved) + ' <span class="goal-of">of</span> ' + fmtMoney(g.target) + '</p>' +
        '<ul class="goal-facts">' +
          '<li>Still to go: <strong>' + fmtMoney(remaining) + '</strong></li>' +
          '<li>Monthly contribution: <strong>' + fmtMoney(g.monthly) + '</strong></li>' +
          '<li>On track to finish: <strong>' + esc(ptGoalETA(g)) + '</strong></li>' +
        '</ul>' +
      '</div>';
  }).join('');

  return '' +
    '<section class="page-head"><h1>Savings goals</h1>' +
    '<p class="lede">Rings fill as money lands. The ETA assumes the monthly contribution keeps arriving on time.</p></section>' +
    '<section class="grid-2">' + cards + '</section>';
}

// ---------------------------------------------------------------------
// Debts: both payoff strategies simulated, compared, and charted.
// ---------------------------------------------------------------------

// Build an SVG line chart with two balance-over-time series sharing
// one scale, plus a tiny bit of axis furniture (start and end labels).
function debtChart(snow, aval) {
  const W = 660, H = 230, PAD_L = 8, PAD_R = 8, PAD_T = 12, PAD_B = 22;
  const maxBal = Math.max(snow.series[0], aval.series[0], 1);
  const maxMonth = Math.max(snow.series.length - 1, aval.series.length - 1, 1);

  function points(series) {
    return series.map(function (v, i) {
      const x = PAD_L + (i / maxMonth) * (W - PAD_L - PAD_R);
      const y = PAD_T + (1 - v / maxBal) * (H - PAD_T - PAD_B);
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
  }

  return '' +
    '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Debt balance over time for both payoff strategies">' +
      '<line x1="' + PAD_L + '" y1="' + (H - PAD_B) + '" x2="' + (W - PAD_R) + '" y2="' + (H - PAD_B) + '" stroke="#c9d2e8" stroke-width="1"></line>' +
      '<polyline fill="none" stroke="#e8873a" stroke-width="2.5" points="' + points(snow.series) + '"></polyline>' +
      '<polyline fill="none" stroke="#3d7bfd" stroke-width="2.5" points="' + points(aval.series) + '"></polyline>' +
      '<text x="' + PAD_L + '" y="' + (H - 6) + '" class="chart-text">month 0 · ' + fmtMoney(maxBal) + '</text>' +
      '<text x="' + (W - PAD_R) + '" y="' + (H - 6) + '" text-anchor="end" class="chart-text">month ' + maxMonth + ' · $0</text>' +
    '</svg>' +
    '<div class="legend">' +
      '<span class="dot dot-snow"></span> snowball (smallest balance first) ' +
      '<span class="dot dot-aval"></span> avalanche (highest APR first)' +
    '</div>';
}

function viewDebts(state) {
  const cmp = ptCompareDebts(state);
  const totalBalance = state.debts.reduce(function (acc, d) { return acc + d.balance; }, 0);
  const totalMinimums = state.debts.reduce(function (acc, d) { return acc + d.minimum; }, 0);

  const debtRows = state.debts.map(function (d) {
    return '<tr><td><strong>' + esc(d.name) + '</strong></td>' +
      '<td>' + fmtMoney(d.balance) + '</td>' +
      '<td>' + d.apr + '%</td>' +
      '<td>' + fmtMoney(d.minimum) + '</td></tr>';
  }).join('');

  let verdict;
  if (cmp.winner === 'tie') {
    verdict = 'Both strategies cost the same interest here (' + fmtMoney(cmp.snowball.totalInterest) +
      '), so pick whichever keeps the household motivated.';
  } else {
    const name = cmp.winner === 'avalanche' ? 'Avalanche' : 'Snowball';
    verdict = name + ' wins for this household: it saves ' + fmtMoney(cmp.saved) +
      ' of interest compared with the other order.';
  }

  function strategyCard(title, res, blurb) {
    return '' +
      '<div class="card strat">' +
        '<h2>' + title + '</h2>' +
        '<p class="strat-blurb">' + blurb + '</p>' +
        '<p class="strat-figure">' + res.months + ' months <span class="goal-of">to debt-free</span></p>' +
        '<p>Total interest paid: <strong>' + fmtMoney(res.totalInterest) + '</strong></p>' +
      '</div>';
  }

  return '' +
    '<section class="page-head"><h1>Debt payoff</h1>' +
    '<p class="lede">Three debts, ' + fmtMoney(totalBalance) + ' in total. Every minimum gets paid (' +
      fmtMoney(totalMinimums) + '/mo) plus an extra ' + fmtMoney(state.extraPayment) + '/mo aimed at one target debt at a time.</p></section>' +
    '<section class="card"><h2>The debts</h2>' +
      '<div class="table-scroll"><table class="tbl">' +
      '<thead><tr><th>Debt</th><th>Balance</th><th>APR</th><th>Minimum / mo</th></tr></thead>' +
      '<tbody>' + debtRows + '</tbody></table></div></section>' +
    '<section class="grid-2">' +
      strategyCard('Snowball', cmp.snowball, 'Extra money hits the smallest balance first. Quick wins, debts disappear sooner one by one.') +
      strategyCard('Avalanche', cmp.avalanche, 'Extra money hits the highest APR first. Slower first win, but interest has less time to grow.') +
    '</section>' +
    '<section class="card"><h2>Balance over time</h2>' +
      debtChart(cmp.snowball, cmp.avalanche) +
      '<p class="verdict">' + esc(verdict) + '</p>' +
    '</section>';
}
