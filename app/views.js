// Pocket Table — views. Each function returns the HTML for one page, built
// from the shared state in data.js. Anything the user typed is escaped
// before it reaches the page. main.js picks which view to show.

import {
  CATEGORIES, GROUPS, colorOfCategory, daysRemaining, etaText, groupOfCategory,
  monthName, monthsUntil, simulate, spentInGroup, spentInMonth, thisMonthKey, usd,
} from './data.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function stat(label, value, detail, tone = '') {
  return `<div class="stat">
    <div class="k">${esc(label)}</div>
    <div class="v ${tone}">${value}</div>
    <div class="d">${detail}</div>
  </div>`;
}

// One 50/30/20 group: bar of actual spending against its income target,
// plus the planned amount for context.
function groupBlock(key, planned, actual, target) {
  const g = GROUPS[key];
  const pct = target > 0 ? Math.min(100, (actual / target) * 100) : 0;
  const over = actual > target;
  return `<div class="group-block">
    <div class="group-top">
      <h3>${g.label} <span class="muted small">target ${g.target}%</span></h3>
      <span class="amounts">${usd(actual)} of ${usd(target)} target
        <span class="tag ${over ? 'over' : 'ok'}">${over ? `over by ${usd(actual - target)}` : `${usd(target - actual)} left`}</span>
      </span>
    </div>
    <div class="track" role="img" aria-label="${g.label}: ${usd(actual)} spent of a ${usd(target)} target">
      <div class="fill ${key} ${over ? 'over' : ''}" style="width:${pct}%"></div>
    </div>
    <div class="legend">
      <span><span class="dot actual"></span>Actual ${usd(actual)}</span>
      <span><span class="dot planned"></span>Planned ${usd(planned)}</span>
    </div>
  </div>`;
}

// SVG progress ring for a savings goal.
function ring(pct, color) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const shown = Math.max(0, Math.min(100, pct));
  const dash = (shown / 100) * c;
  return `<svg class="ring" width="84" height="84" viewBox="0 0 84 84" role="img" aria-label="${Math.round(shown)} percent saved">
    <circle cx="42" cy="42" r="${r}" fill="none" stroke="#eee9db" stroke-width="9"></circle>
    <circle cx="42" cy="42" r="${r}" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round"
      stroke-dasharray="${dash.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 42 42)"></circle>
    <text x="42" y="46" text-anchor="middle" class="pct">${Math.round(shown)}%</text>
  </svg>`;
}

// ---- dashboard -----------------------------------------------------------

export function dashboard(state) {
  const key = thisMonthKey();
  const income = Number(state.income) || 0;
  const planned = Object.values(state.plans).reduce((s, v) => s + Number(v || 0), 0);
  const actual = spentInMonth(state, key);
  const left = income - actual;
  const days = daysRemaining();
  const weeks = Math.max(1, Math.ceil(days / 7));
  const safeWeek = left / weeks;

  const recent = [...state.transactions]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 5);

  const groups = Object.keys(GROUPS)
    .map((g) => groupBlock(g, Number(state.plans[g]) || 0, spentInGroup(state, g, key), (income * GROUPS[g].target) / 100))
    .join('');

  const recentRows = recent
    .map((tx) => `<tr>
      <td class="nowrap">${esc(tx.date)}</td>
      <td><span class="cat-dot" style="background:${colorOfCategory(tx.category)}"></span>${esc(tx.desc)}</td>
      <td>${esc(tx.category)}</td>
      <td class="num">${usd(tx.amount)}</td>
    </tr>`)
    .join('');

  const goalBits = state.goals
    .map((g) => {
      const pct = g.target > 0 ? (g.saved / g.target) * 100 : 0;
      return `<div class="goal">
        ${ring(pct, '#a86f14')}
        <div class="goal-body">
          <div class="big">${esc(g.name)}</div>
          <div class="muted small">${usd(g.saved)} of ${usd(g.target)} &middot; ETA ${esc(etaText(monthsUntil(g.target, g.saved, g.monthly)))}</div>
        </div>
      </div>`;
    })
    .join('');

  return `<h1>Dashboard</h1>
<p class="intro">The Rivera household at a glance for ${esc(monthName(key))}. Every figure here comes from the same budget the other tools use.</p>
<div class="stat-row">
  ${stat('Monthly income', usd(income), 'after-tax household income')}
  ${stat('Planned vs actual', `${usd(planned)} / ${usd(actual)}`, 'planned spending vs spent so far', actual > planned ? 'bad' : '')}
  ${stat('Remaining', usd(left), `${usd(income)} income minus ${usd(actual)} spent`, left < 0 ? 'bad' : 'good')}
  ${stat('Safe to spend this week', usd(safeWeek), `${usd(left)} left for ${days} day${days === 1 ? '' : 's'}`, safeWeek < 0 ? 'bad' : 'good')}
</div>
<div class="cols-2">
  <section class="card">
    <h2>50/30/20 at a glance</h2>
    ${groups}
    <p><a href="#/planner">Open the planner &rarr;</a></p>
  </section>
  <section class="card">
    <h2>Savings goals</h2>
    ${goalBits || '<p class="empty">No goals yet.</p>'}
    <p><a href="#/goals">Open savings goals &rarr;</a></p>
  </section>
</div>
<section class="card">
  <h2>Recent spending</h2>
  <div class="scroll-x"><table>
    <thead><tr><th>Date</th><th>What</th><th>Category</th><th class="num">Amount</th></tr></thead>
    <tbody>${recentRows}</tbody>
  </table></div>
  <p><a href="#/tracker">Open the expense tracker &rarr;</a></p>
</section>`;
}

// ---- 50/30/20 planner ----------------------------------------------------

export function planner(state) {
  const key = thisMonthKey();
  const income = Number(state.income) || 0;
  const plannedTotal = Object.values(state.plans).reduce((s, v) => s + Number(v || 0), 0);
  const unplanned = income - plannedTotal;

  const cards = Object.keys(GROUPS)
    .map((g) => {
      const target = (income * GROUPS[g].target) / 100;
      const planned = Number(state.plans[g]) || 0;
      const actual = spentInGroup(state, g, key);
      const pct = target > 0 ? Math.min(100, (actual / target) * 100) : 0;
      const over = actual > target;
      const diff = planned - actual;
      return `<section class="card">
        <div class="group-top">
          <h3>${GROUPS[g].label}</h3>
          <span class="tag ${over ? 'over' : 'ok'}">${over ? `over target by ${usd(actual - target)}` : `${usd(target - actual)} under target`}</span>
        </div>
        <p class="muted small">Target ${GROUPS[g].target}% of income: <b>${usd(target)}</b></p>
        <div class="track" role="img" aria-label="${GROUPS[g].label}: ${usd(actual)} spent of a ${usd(target)} target">
          <div class="fill ${g} ${over ? 'over' : ''}" style="width:${pct}%"></div>
        </div>
        <div class="legend">
          <span><span class="dot actual"></span>Actual ${usd(actual)}</span>
          <span><span class="dot planned"></span>Planned ${usd(planned)}</span>
        </div>
        <div class="fields" style="margin-top:12px">
          <div class="field wide">
            <label for="plan-${g}">Planned for ${GROUPS[g].label.toLowerCase()}</label>
            <input id="plan-${g}" type="number" min="0" step="0.01" inputmode="decimal" data-plan="${g}" value="${planned}">
          </div>
          <div class="field">
            <label>Left to spend</label>
            <div class="static"><b>${usd(diff)}</b></div>
          </div>
        </div>
      </section>`;
    })
    .join('');

  return `<h1>50/30/20 planner</h1>
<p class="intro">Split the month's income into needs, wants and savings. The bars show what the household has actually spent so far against the 50/30/20 targets for its income.</p>
<section class="card">
  <div class="fields">
    <div class="field wide">
      <label for="income-input">Monthly household income</label>
      <input id="income-input" type="number" min="0" step="0.01" inputmode="decimal" value="${income}">
    </div>
    <div class="field">
      <label>Planned in total</label>
      <div class="static"><b>${usd(plannedTotal)}</b> of ${usd(income)}</div>
    </div>
    <div class="field">
      <label>Not yet planned</label>
      <div class="static"><b>${usd(unplanned)}</b></div>
    </div>
  </div>
  <p style="margin:14px 0 0"><button type="button" class="btn" data-action="save-planner">Save plan</button></p>
</section>
<div class="cols-3">${cards}</div>
<p class="muted small">Targets are 50% needs, 30% wants and 20% savings of income. Your own planned amounts can differ from the targets; the tags show where you stand either way.</p>`;
}

// ---- expense tracker -----------------------------------------------------

export function tracker(state, filter = 'all', editingId = null) {
  const key = thisMonthKey();
  const options = ['all', ...CATEGORIES.map((c) => c.name)]
    .map((c) => `<option value="${esc(c)}" ${c === filter ? 'selected' : ''}>${c === 'all' ? 'All categories' : esc(c)}</option>`)
    .join('');
  const editing = editingId ? state.transactions.find((tx) => tx.id === editingId) : null;
  const catOptions = CATEGORIES
    .map((c) => `<option value="${esc(c.name)}" ${editing && editing.category === c.name ? 'selected' : ''}>${esc(c.name)} (${groupOfCategory(c.name)})</option>`)
    .join('');

  const shown = [...state.transactions]
    .filter((tx) => filter === 'all' || tx.category === filter)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const shownTotal = shown.reduce((s, tx) => s + Number(tx.amount || 0), 0);
  const monthTotal = spentInMonth(state, key);

  const rows = shown
    .map((tx) => `<tr>
      <td class="nowrap">${esc(tx.date)}</td>
      <td><span class="cat-dot" style="background:${colorOfCategory(tx.category)}"></span>${esc(tx.desc)}</td>
      <td>${esc(tx.category)}</td>
      <td class="num">${usd(tx.amount)}</td>
      <td class="actions">
        <button type="button" class="btn btn-plain btn-small" data-action="edit-tx" data-id="${tx.id}">Edit</button>
        <button type="button" class="btn btn-danger btn-small" data-action="delete-tx" data-id="${tx.id}">Delete</button>
      </td>
    </tr>`)
    .join('');

  return `<h1>Expense tracker</h1>
<p class="intro">Every dollar the household spends, in one list. Add, edit or delete a transaction; the dashboard, planner and totals update at once.</p>
<section class="card">
  <h2>${editing ? 'Edit transaction' : 'Add a transaction'}</h2>
  <form id="tx-form" data-editing="${editing ? editing.id : ''}">
    <div class="fields">
      <div class="field"><label for="tx-date">Date</label><input id="tx-date" type="date" required value="${editing ? editing.date : new Date().toISOString().slice(0, 10)}"></div>
      <div class="field wide"><label for="tx-desc">Description</label><input id="tx-desc" type="text" required maxlength="120" placeholder="What was it?" value="${editing ? esc(editing.desc) : ''}"></div>
      <div class="field"><label for="tx-cat">Category</label><select id="tx-cat">${catOptions}</select></div>
      <div class="field"><label for="tx-amount">Amount ($)</label><input id="tx-amount" type="number" min="0.01" step="0.01" inputmode="decimal" required value="${editing ? editing.amount : ''}"></div>
    </div>
    <p style="margin:14px 0 0">
      <button type="submit" class="btn">${editing ? 'Save changes' : 'Add expense'}</button>
      ${editing ? '<button type="button" class="btn btn-plain" data-action="cancel-edit">Cancel</button>' : ''}
    </p>
  </form>
</section>
<section class="card">
  <div class="toolbar">
    <h2 style="margin:0">This month: ${esc(monthName(key))}</h2>
    <span class="spacer"></span>
    <label for="tx-filter" class="small muted" style="margin:0">Filter</label>
    <select id="tx-filter" style="width:auto">${options}</select>
  </div>
  <div class="scroll-x"><table>
    <thead><tr><th>Date</th><th>What</th><th>Category</th><th class="num">Amount</th><th></th></tr></thead>
    <tbody>${rows || '<tr><td colspan="5" class="empty">No transactions in this view yet.</td></tr>'}</tbody>
    <tfoot><tr class="total"><td colspan="3">Shown total</td><td class="num">${usd(shownTotal)}</td><td></td></tr></tfoot>
  </table></div>
  <p class="muted small">Month total across all categories: <b>${usd(monthTotal)}</b> &middot; ${shown.length} transaction${shown.length === 1 ? '' : 's'} shown.</p>
</section>`;
}

// ---- savings goals -------------------------------------------------------

export function goals(state) {
  const cards = state.goals
    .map((g) => {
      const pct = g.target > 0 ? Math.min(100, (g.saved / g.target) * 100) : 0;
      const months = monthsUntil(g.target, g.saved, g.monthly);
      const left = Math.max(0, g.target - g.saved);
      return `<section class="card goal">
        ${ring(pct, '#a86f14')}
        <div class="goal-body">
          <div class="group-top"><h3>${esc(g.name)}</h3>
            <span class="tag ${months === 0 ? 'ok' : 'info'}">${months === 0 ? 'Reached' : `ETA ${esc(etaText(months))}`}</span>
          </div>
          <div class="goal-bar"><div style="width:${pct}%"></div></div>
          <div class="muted small">${usd(g.saved)} saved of ${usd(g.target)} &middot; ${usd(left)} to go</div>
          <div class="fields" style="margin-top:10px">
            <div class="field"><label for="goal-saved-${g.id}">Saved so far ($)</label><input id="goal-saved-${g.id}" type="number" min="0" step="0.01" inputmode="decimal" value="${g.saved}"></div>
            <div class="field"><label for="goal-monthly-${g.id}">Monthly contribution ($)</label><input id="goal-monthly-${g.id}" type="number" min="0" step="0.01" inputmode="decimal" value="${g.monthly}"></div>
            <div class="field"><label>&nbsp;</label><button type="button" class="btn btn-plain" data-action="save-goal" data-id="${g.id}">Update</button></div>
            <div class="field"><label>&nbsp;</label><button type="button" class="btn btn-danger" data-action="delete-goal" data-id="${g.id}">Delete</button></div>
          </div>
        </div>
      </section>`;
    })
    .join('');

  return `<h1>Savings goals</h1>
<p class="intro">Give every dollar a destination. Each ring shows how close a goal is, and the ETA counts forward from the monthly contribution.</p>
${cards || '<p class="empty">No goals yet — add your first one below.</p>'}
<section class="card">
  <h2>Add a savings goal</h2>
  <form id="goal-form">
    <div class="fields">
      <div class="field wide"><label for="goal-name">Goal name</label><input id="goal-name" type="text" required maxlength="80" placeholder="e.g. House deposit, Holiday, New car"></div>
      <div class="field"><label for="goal-target">Target ($)</label><input id="goal-target" type="number" min="1" step="0.01" inputmode="decimal" required></div>
      <div class="field"><label for="goal-saved-new">Already saved ($)</label><input id="goal-saved-new" type="number" min="0" step="0.01" inputmode="decimal" value="0"></div>
      <div class="field"><label for="goal-monthly-new">Monthly contribution ($)</label><input id="goal-monthly-new" type="number" min="0" step="0.01" inputmode="decimal" value="0"></div>
    </div>
    <p style="margin:14px 0 0"><button type="submit" class="btn">Add goal</button></p>
  </form>
</section>`;
}

// ---- debt payoff ---------------------------------------------------------

function payoffChart(snow, aval) {
  const W = 640;
  const H = 260;
  const padL = 76;
  const padB = 30;
  const padT = 14;
  const padR = 26;
  const maxMonths = Math.max(snow.series.length, aval.series.length) - 1;
  const maxBal = Math.max(snow.series[0], aval.series[0], 1);
  const x = (i) => padL + ((W - padL - padR) * i) / Math.max(1, maxMonths);
  const y = (v) => padT + (H - padT - padB) * (1 - v / maxBal);
  const line = (series) => {
    const step = Math.max(1, Math.floor(series.length / 120));
    const pts = [];
    for (let i = 0; i < series.length; i += step) pts.push(`${x(i).toFixed(1)},${y(series[i]).toFixed(1)}`);
    pts.push(`${x(series.length - 1).toFixed(1)},${y(series[series.length - 1]).toFixed(1)}`);
    return pts.join(' ');
  };
  const yTicks = [0, 0.25, 0.5, 0.75, 1]
    .map((f) => {
      const v = maxBal * f;
      return `<line x1="${padL}" y1="${y(v)}" x2="${W - padR}" y2="${y(v)}" stroke="#eee9db" stroke-width="1"></line>
    <text x="${padL - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#6e7264">${usd(v)}</text>`;
    })
    .join('');
  const xTicks = [0, 0.25, 0.5, 0.75, 1]
    .map((f) => {
      const i = Math.round(maxMonths * f);
      return `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#6e7264">mo ${i}</text>`;
    })
    .join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Total debt balance over time for both payoff strategies">
    ${yTicks}
    <polyline points="${line(aval.series)}" fill="none" stroke="#33597e" stroke-width="2.5"></polyline>
    <polyline points="${line(snow.series)}" fill="none" stroke="#276a3f" stroke-width="2.5"></polyline>
    <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="#c8c1b0" stroke-width="1"></line>
    ${xTicks}
  </svg>
  <div class="legend">
    <span><span class="dot snow"></span>Snowball (smallest balance first)</span>
    <span><span class="dot aval"></span>Avalanche (highest APR first)</span>
  </div>`;
}

export function debts(state) {
  const extra = Number(state.extra) || 0;
  const totalOwed = state.debts.reduce((s, d) => s + Number(d.balance || 0), 0);
  const totalMin = state.debts.reduce((s, d) => s + Number(d.min || 0), 0);

  const rows = state.debts
    .map((d) => `<tr>
      <td>${esc(d.name)}</td>
      <td class="num">${usd(d.balance)}</td>
      <td class="num">${Number(d.apr).toFixed(2)}%</td>
      <td class="num">${usd(d.min)}</td>
      <td class="actions"><button type="button" class="btn btn-danger btn-small" data-action="delete-debt" data-id="${d.id}">Delete</button></td>
    </tr>`)
    .join('');

  let compare = '';
  if (state.debts.length > 0) {
    const snow = simulate(state.debts, extra, 'snowball');
    const aval = simulate(state.debts, extra, 'avalanche');
    const snowCheaper = snow.interest <= aval.interest;
    const gap = Math.abs(snow.interest - aval.interest);
    compare = `<section class="card">
      <h2>Snowball vs avalanche</h2>
      <p class="muted small">Both plans pay every minimum on time and put the extra ${usd(extra)} a month, plus any freed minimums, into one debt at a time. Snowball attacks the smallest balance first for quick wins; avalanche attacks the highest APR first to cut interest.</p>
      <div class="duel">
        <div class="duel-card ${snowCheaper ? 'best' : ''}">
          <h3>Snowball ${snowCheaper ? '<span class="tag ok">less interest</span>' : ''}</h3>
          <div class="big-num">${snow.months} months</div>
          <div class="muted small">to debt-free &middot; ${usd(snow.interest)} total interest</div>
        </div>
        <div class="duel-card ${!snowCheaper ? 'best' : ''}">
          <h3>Avalanche ${!snowCheaper ? '<span class="tag ok">less interest</span>' : ''}</h3>
          <div class="big-num">${aval.months} months</div>
          <div class="muted small">to debt-free &middot; ${usd(aval.interest)} total interest</div>
        </div>
      </div>
      <p class="small">${snowCheaper ? `Snowball saves ${usd(gap)} in interest here.` : `Avalanche saves ${usd(gap)} in interest here.`} Either plan beats paying minimums only.</p>
      <h3 style="margin-top:18px">Total balance over time</h3>
      ${payoffChart(snow, aval)}
      <p class="chart-note">The chart starts at ${usd(totalOwed)} today and runs until the slower plan finishes.</p>
    </section>`;
  }

  return `<h1>Debt payoff</h1>
<p class="intro">List what the household owes, then compare the two classic payoff orders. The same extra payment goes further when it is aimed at the right debt first.</p>
<section class="card">
  <div class="fields">
    <div class="field"><label for="extra-input">Extra payment each month ($)</label><input id="extra-input" type="number" min="0" step="0.01" inputmode="decimal" value="${extra}"></div>
    <div class="field"><label>&nbsp;</label><button type="button" class="btn" data-action="save-extra">Save extra payment</button></div>
    <div class="field"><label>Total owed</label><div class="static"><b>${usd(totalOwed)}</b></div></div>
    <div class="field"><label>Minimums a month</label><div class="static"><b>${usd(totalMin)}</b></div></div>
  </div>
</section>
<section class="card">
  <h2>Your debts</h2>
  <div class="scroll-x"><table>
    <thead><tr><th>Debt</th><th class="num">Balance</th><th class="num">APR</th><th class="num">Minimum</th><th></th></tr></thead>
    <tbody>${rows || '<tr><td colspan="5" class="empty">No debts listed.</td></tr>'}</tbody>
  </table></div>
  <h3 style="margin-top:18px">Add a debt</h3>
  <form id="debt-form">
    <div class="fields">
      <div class="field wide"><label for="debt-name">Name</label><input id="debt-name" type="text" required maxlength="80" placeholder="e.g. Credit card"></div>
      <div class="field"><label for="debt-balance">Balance ($)</label><input id="debt-balance" type="number" min="0.01" step="0.01" inputmode="decimal" required></div>
      <div class="field"><label for="debt-apr">APR (%)</label><input id="debt-apr" type="number" min="0" step="0.01" inputmode="decimal" required></div>
      <div class="field"><label for="debt-min">Minimum ($/mo)</label><input id="debt-min" type="number" min="0" step="0.01" inputmode="decimal" required></div>
    </div>
    <p style="margin:14px 0 0"><button type="submit" class="btn">Add debt</button></p>
  </form>
</section>
${compare}`;
}

export function notFound() {
  return `<h1>Not found</h1>
<p>There is no page at this address. <a href="#/">Back to the dashboard</a>.</p>`;
}
