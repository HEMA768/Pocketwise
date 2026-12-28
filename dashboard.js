/* ==========================================================================
   PocketWise — Home Dashboard Logic
   ========================================================================== */

(function () {
  const PW = window.PocketWise;
  let categoryChart = null;

  function render() {
    const state = PW.store.getState();
    const sum = PW.store.getSummary(state);
    const alerts = PW.store.getAlerts(state);

    // Greeting based on time of day
    const hour = new Date().getHours();
    const greetWord = hour < 12 ? 'Good morning' : (hour < 17 ? 'Good afternoon' : 'Good evening');
    const firstName = (state.settings.studentName || 'Student').split(' ')[0];
    document.getElementById('dash-greeting').textContent = `${greetWord}, ${firstName}! 👋`;

    const pctUsed = sum.monthlyBudget > 0 ? Math.round((sum.monthExpenses / sum.monthlyBudget) * 100) : 0;
    document.getElementById('dash-summary-line').textContent =
      sum.remainingBudget >= 0
        ? `You have ${PW.formatINR(sum.remainingBudget)} left in this month's budget (${PW.formatINR(sum.dailyAllowance)}/day safe spend).`
        : `Heads up! You exceeded this month's budget by ${PW.formatINR(Math.abs(sum.remainingBudget))}.`;

    // Icons
    document.getElementById('ico-balance').innerHTML = PW.icon('wallet');
    document.getElementById('ico-income').innerHTML = PW.icon('trendUp');
    document.getElementById('ico-expense').innerHTML = PW.icon('trendDown');
    document.getElementById('ico-savings').innerHTML = PW.icon('piggy');
    document.getElementById('ico-budget').innerHTML = PW.icon('budget');

    // KPI values
    document.getElementById('kpi-balance').textContent = PW.formatINR(sum.walletBalance);
    document.getElementById('kpi-income').textContent = PW.formatINR(sum.totalIncome);
    document.getElementById('kpi-income-meta').textContent = `This month: ${PW.formatINR(sum.monthIncome)}`;
    document.getElementById('kpi-expense').textContent = PW.formatINR(sum.totalExpenses);
    document.getElementById('kpi-expense-meta').textContent = `This month: ${PW.formatINR(sum.monthExpenses)}`;
    document.getElementById('kpi-savings').textContent = PW.formatINR(sum.totalSavings);
    document.getElementById('kpi-savings-meta').textContent = `Goals ${PW.formatINR(sum.goalsSaved)} • Piggy ${PW.formatINR(sum.piggyBalance)}`;
    document.getElementById('kpi-budget').textContent = PW.formatINR(sum.remainingBudget);
    document.getElementById('kpi-budget').className = `kpi-value tabular ${sum.remainingBudget < 0 ? 'text-danger' : ''}`;
    document.getElementById('kpi-budget-meta').textContent = `Daily allowance: ${PW.formatINR(sum.dailyAllowance)}`;

    // Wallet Card
    document.getElementById('card-balance').textContent = PW.formatINR(sum.walletBalance);
    document.getElementById('card-holder').textContent = state.settings.studentName;

    // Budget Progress Bar
    const bar = document.getElementById('dash-budget-bar');
    const barWidth = Math.min(100, Math.max(0, pctUsed));
    bar.style.width = `${barWidth}%`;
    bar.className = `progress-fill shimmer ${pctUsed > 100 ? 'danger' : (pctUsed >= 80 ? 'amber' : 'purple')}`;
    const pctBadge = document.getElementById('dash-budget-pct');
    pctBadge.textContent = `${pctUsed}%`;
    pctBadge.className = `badge ${pctUsed > 100 ? 'badge-rose' : (pctUsed >= 80 ? 'badge-amber' : 'badge-purple')}`;
    document.getElementById('dash-budget-spent').textContent = `Spent: ${PW.formatINR(sum.monthExpenses)}`;
    document.getElementById('dash-budget-limit').textContent = `Limit: ${PW.formatINR(sum.monthlyBudget)}`;

    // Top 2 critical alerts on dashboard
    const dashAlerts = document.getElementById('dash-alerts');
    const topAlerts = alerts.filter(a => a.type === 'danger' || a.type === 'warning').slice(0, 2);
    dashAlerts.innerHTML = topAlerts.map(a => `
      <div class="alert-banner ${a.type}">
        ${PW.icon('alert')}
        <div><strong>${PW.escapeHTML(a.title)}:</strong> ${PW.escapeHTML(a.message)}</div>
      </div>`).join('');

    // Recent transactions (latest 6)
    const recentEl = document.getElementById('dash-recent-tx');
    const sorted = [...state.transactions].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    if (sorted.length === 0) {
      recentEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${PW.icon('expense')}</div>
          <h3>No transactions yet</h3>
          <p>Start by adding your pocket money or logging your first daily expense.</p>
          <a href="add-income.html" class="btn btn-primary btn-sm">+ Add Money</a>
        </div>`;
    } else {
      recentEl.innerHTML = sorted.slice(0, 6).map(tx => PW.renderTxItem(tx)).join('');
    }

    // Active Savings Goals (top 3)
    const goalsEl = document.getElementById('dash-goals-list');
    if (state.goals.length === 0) {
      goalsEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${PW.icon('goals')}</div>
          <h3>No savings goals yet</h3>
          <p>Create a target for a laptop, smartphone, bike or college trip.</p>
          <a href="goals.html" class="btn btn-secondary btn-sm">Create Goal</a>
        </div>`;
    } else {
      goalsEl.innerHTML = state.goals.slice(0, 3).map(g => {
        const pct = g.target > 0 ? Math.min(100, Math.round((g.saved / g.target) * 100)) : 0;
        const done = g.saved >= g.target;
        return `
          <div style="display:flex;flex-direction:column;gap:8px;padding:12px 14px;border-radius:14px;background:var(--bg-card-subtle);border:1px solid var(--border-color);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
              <span style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:0.9rem;">
                <span style="font-size:1.15rem;">${PW.escapeHTML(g.icon)}</span>
                ${PW.escapeHTML(g.name)}
              </span>
              <span class="badge ${done ? 'badge-green' : 'badge-blue'}">${done ? 'Completed!' : `${pct}%`}</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${done ? 'green' : ''}" style="width:${pct}%;background:${done ? '' : `linear-gradient(90deg, ${g.color || '#7c3aed'}, #10b981)`};"></div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:0.76rem;color:var(--text-muted);" class="tabular">
              <span>${PW.formatINR(g.saved)} saved</span>
              <span>Target: ${PW.formatINR(g.target)}</span>
            </div>
          </div>`;
      }).join('');
    }

    renderCategoryChart(sum.monthByCategory, state.settings.theme);
  }

  function renderCategoryChart(monthByCategory, theme) {
    const chartBox = document.querySelector('#dash-category-chart')?.parentElement || document.getElementById('dash-chart-box');
    const canvas = document.getElementById('dash-category-chart');
    if (!canvas) return;

    const entries = PW.EXPENSE_CATEGORIES
      .map(c => ({ label: c.label, value: monthByCategory[c.id] || 0, color: c.color }))
      .filter(e => e.value > 0);

    if (categoryChart) {
      categoryChart.destroy();
      categoryChart = null;
    }

    if (entries.length === 0) {
      const dpr = window.devicePixelRatio || 1;
      const w = (chartBox?.clientWidth || 420);
      const h = (chartBox?.clientHeight || 220);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = theme === 'dark' ? '#94a3b8' : '#64748b';
      ctx.font = '600 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No expenses recorded this month yet.', w / 2, h / 2);
      return;
    }

    if (typeof Chart === 'undefined') {
      drawOfflineDoughnut(canvas, entries, theme);
      return;
    }

    const isDark = theme === 'dark';
    categoryChart = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: entries.map(e => e.label),
        datasets: [{
          data: entries.map(e => e.value),
          backgroundColor: entries.map(e => e.color),
          borderWidth: 2,
          borderColor: isDark ? '#141e33' : '#ffffff',
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
        plugins: {
          legend: {
            position: 'right',
            labels: {
              color: isDark ? '#cbd5e1' : '#475569',
              padding: 12,
              font: { family: 'Plus Jakarta Sans, sans-serif', size: 12, weight: '600' },
              usePointStyle: true,
              pointStyle: 'circle'
            }
          },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.label}: ${PW.formatINR(ctx.raw)}`
            }
          }
        }
      }
    });
  }

  function drawOfflineDoughnut(canvas, entries, theme) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.parentElement.clientWidth || 420;
    const h = canvas.parentElement.clientHeight || 220;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const total = entries.reduce((s, e) => s + e.value, 0);
    const cx = Math.min(w * 0.3, 120);
    const cy = h / 2;
    const r = Math.min(cx - 16, h / 2 - 18);
    let angle = -Math.PI / 2;

    entries.forEach(e => {
      const slice = (e.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, angle, angle + slice);
      ctx.arc(cx, cy, r * 0.62, angle + slice, angle, true);
      ctx.closePath();
      ctx.fillStyle = e.color;
      ctx.fill();
      angle += slice;
    });

    ctx.font = '600 12px "Segoe UI", sans-serif';
    const lx = cx + r + 26;
    entries.slice(0, 6).forEach((e, i) => {
      const ly = 36 + i * 26;
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(lx, ly - 4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme === 'dark' ? '#cbd5e1' : '#334155';
      ctx.fillText(`${e.label} (${PW.formatINR(e.value)})`, lx + 12, ly);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    PW.renderLayout({
      activePage: 'dashboard',
      title: 'Home Dashboard',
      subtitle: 'Your pocket money, expenses and savings at a glance'
    });
    render();
    window.addEventListener('pw:themechange', render);
  });
})();
