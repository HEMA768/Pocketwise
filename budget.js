/* ==========================================================================
   PocketWise — Smart Budget Planner
   ========================================================================== */

(function () {
  const PW = window.PocketWise;

  function render() {
    const state = PW.store.getState();
    const sum = PW.store.getSummary(state);

    const pct = sum.monthlyBudget > 0 ? Math.round((sum.monthExpenses / sum.monthlyBudget) * 100) : 0;

    document.getElementById('bgt-monthly').textContent = PW.formatINR(sum.monthlyBudget);
    document.getElementById('bgt-spent').textContent = PW.formatINR(sum.monthExpenses);
    document.getElementById('bgt-pct-meta').textContent = `${pct}% of budget used`;
    document.getElementById('bgt-remaining').textContent = PW.formatINR(sum.remainingBudget);
    document.getElementById('bgt-remaining').className = `kpi-value tabular ${sum.remainingBudget < 0 ? 'text-danger' : 'text-success'}`;
    document.getElementById('bgt-days-meta').textContent = `${sum.daysRemaining} day(s) left this month`;
    document.getElementById('bgt-daily').textContent = PW.formatINR(sum.dailyAllowance);

    document.getElementById('bgt-monthly-input').value = sum.monthlyBudget;

    const bar = document.getElementById('bgt-overall-bar');
    bar.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    bar.className = `progress-fill shimmer ${pct > 100 ? 'danger' : (pct >= 80 ? 'amber' : 'purple')}`;

    const badge = document.getElementById('bgt-status-badge');
    if (pct > 100) {
      badge.className = 'badge badge-rose';
      badge.textContent = `Overspent (${pct}%)`;
    } else if (pct >= 80) {
      badge.className = 'badge badge-amber';
      badge.textContent = `Caution (${pct}%)`;
    } else {
      badge.className = 'badge badge-green';
      badge.textContent = `On Track (${pct}%)`;
    }

    // Overspending Warnings
    const alertsEl = document.getElementById('budget-alerts');
    const warnings = [];
    if (sum.monthlyBudget > 0 && sum.monthExpenses > sum.monthlyBudget) {
      warnings.push({
        type: 'danger',
        title: 'Monthly Budget Exceeded',
        msg: `You are ${PW.formatINR(sum.monthExpenses - sum.monthlyBudget)} over your monthly budget cap.`
      });
    }
    PW.EXPENSE_CATEGORIES.forEach(cat => {
      const limit = Number(state.categoryLimits[cat.id]) || 0;
      const spent = sum.monthByCategory[cat.id] || 0;
      if (limit > 0 && spent > limit) {
        warnings.push({
          type: 'warning',
          title: `${cat.emoji} ${cat.label} Overspent`,
          msg: `Spent ${PW.formatINR(spent)} vs limit of ${PW.formatINR(limit)} (+${PW.formatINR(spent - limit)} over).`
        });
      }
    });

    alertsEl.innerHTML = warnings.map(w => `
      <div class="alert-banner ${w.type}">
        ${PW.icon('alert')}
        <div><strong>${PW.escapeHTML(w.title)}:</strong> ${PW.escapeHTML(w.msg)}</div>
      </div>`).join('');

    // Category rows
    const grid = document.getElementById('bgt-categories-grid');
    grid.innerHTML = PW.EXPENSE_CATEGORIES.map(cat => {
      const limit = Number(state.categoryLimits[cat.id]) || 0;
      const spent = sum.monthByCategory[cat.id] || 0;
      const catPct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
      const over = limit > 0 && spent > limit;
      const near = !over && catPct >= 80;
      return `
        <div class="budget-row${over ? ' exceeded' : ''}">
          <div class="budget-row-top">
            <div class="budget-row-cat">
              <span style="font-size:1.25rem;">${cat.emoji}</span>
              <span>${PW.escapeHTML(cat.label)}</span>
              ${over ? '<span class="badge badge-rose">Exceeded</span>' : (near ? '<span class="badge badge-amber">Near Limit</span>' : '')}
            </div>
            <div class="input-with-prefix" style="width:auto;">
              <span class="input-prefix" style="left:9px;font-size:0.8rem;">₹</span>
              <input type="number" class="form-control budget-limit-input tabular" min="0" step="50"
                     data-cat-limit="${cat.id}" value="${limit}" aria-label="${cat.label} limit" />
            </div>
          </div>
          <div class="progress-track">
            <div class="progress-fill ${over ? 'danger' : (near ? 'amber' : 'green')}" style="width:${Math.min(100, catPct)}%;"></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:0.76rem;color:var(--text-muted);" class="tabular">
            <span>Spent: <strong style="color:${over ? 'var(--rose-600)' : 'var(--text-primary)'};">${PW.formatINR(spent)}</strong></span>
            <span>${limit > 0 ? `${catPct}% • ${over ? 'Over by ' + PW.formatINR(spent - limit) : PW.formatINR(limit - spent) + ' left'}` : 'No limit set'}</span>
          </div>
        </div>`;
    }).join('');
  }

  document.addEventListener('DOMContentLoaded', () => {
    PW.renderLayout({
      activePage: 'budget',
      title: 'Smart Budget Planner',
      subtitle: 'Monthly limits, daily spending allowance and overspending alerts'
    });
    render();

    document.getElementById('bgt-overall-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = Number(document.getElementById('bgt-monthly-input').value);
      if (isNaN(val) || val < 0) {
        PW.toast('Please enter a valid non-negative budget amount.', 'error');
        return;
      }
      PW.store.updateBudgetSettings(val);
      PW.toast(`Monthly budget updated to ${PW.formatINR(val)}!`, 'success');
      PW.refreshChrome();
      render();
    });

    document.getElementById('btn-save-cat-limits').addEventListener('click', () => {
      const monthly = Number(document.getElementById('bgt-monthly-input').value) || PW.store.getState().settings.monthlyBudget;
      const limits = {};
      document.querySelectorAll('[data-cat-limit]').forEach(input => {
        limits[input.dataset.catLimit] = Math.max(0, Number(input.value) || 0);
      });
      PW.store.updateBudgetSettings(monthly, limits);
      PW.toast('All category spending limits saved!', 'success');
      PW.refreshChrome();
      render();
    });
  });
})();
