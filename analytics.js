/* ==========================================================================
   PocketWise — Reports & Analytics (Chart.js + graceful offline fallbacks)
   ========================================================================== */

(function () {
  const PW = window.PocketWise;
  let pieChart = null;
  let monthlyChart = null;
  let weeklyChart = null;

  function getLastMonths(count) {
    const out = [];
    const now = new Date();
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      out.push({ ym, label });
    }
    return out;
  }

  function getLastDays(count) {
    const out = [];
    const now = new Date();
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
      out.push({ iso, label });
    }
    return out;
  }

  function render() {
    const state = PW.store.getState();
    const sum = PW.store.getSummary(state);
    const isDark = state.settings.theme === 'dark';
    const textColor = isDark ? '#cbd5e1' : '#475569';
    const gridColor = isDark ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.07)';

    // Highest spending category this month
    let topId = null, topAmt = 0;
    Object.entries(sum.monthByCategory).forEach(([k, v]) => {
      if (v > topAmt) { topAmt = v; topId = k; }
    });
    if (topId && topAmt > 0) {
      const meta = PW.getCategoryMeta(topId);
      document.getElementById('an-top-cat').textContent = `${meta.emoji} ${meta.label}`;
      document.getElementById('an-top-cat-meta').textContent = `${PW.formatINR(topAmt)} this month`;
    } else {
      document.getElementById('an-top-cat').textContent = '—';
      document.getElementById('an-top-cat-meta').textContent = 'No spending yet';
    }

    // Weekly spending (last 7 days)
    const days = getLastDays(7);
    const weeklyTotals = days.map(d =>
      state.transactions
        .filter(t => t.type === 'expense' && t.date === d.iso)
        .reduce((s, t) => s + (Number(t.amount) || 0), 0)
    );
    const weeklySum = weeklyTotals.reduce((a, b) => a + b, 0);
    document.getElementById('an-weekly-total').textContent = PW.formatINR(weeklySum);
    document.getElementById('an-weekly-avg').textContent = `Avg ${PW.formatINR(Math.round(weeklySum / 7))} / day`;

    // Monthly savings & rate
    const monthlySaved = sum.monthIncome - sum.monthExpenses;
    const rate = sum.monthIncome > 0 ? Math.round((monthlySaved / sum.monthIncome) * 100) : 0;
    const msEl = document.getElementById('an-monthly-savings');
    msEl.textContent = PW.formatINR(monthlySaved);
    msEl.className = `kpi-value tabular ${monthlySaved < 0 ? 'text-danger' : 'text-success'}`;
    document.getElementById('an-savings-rate').textContent = `${rate}%`;

    // 1. Pie chart data
    const scope = document.getElementById('an-pie-scope').value;
    const byCat = {};
    PW.EXPENSE_CATEGORIES.forEach(c => { byCat[c.id] = 0; });
    state.transactions.forEach(t => {
      if (t.type !== 'expense') return;
      if (scope === 'month' && !(t.date || '').startsWith(PW.store.currentYearMonth())) return;
      const key = byCat.hasOwnProperty(t.category) ? t.category : 'other';
      byCat[key] += Number(t.amount) || 0;
    });
    const pieEntries = PW.EXPENSE_CATEGORIES
      .map(c => ({ label: c.label, value: byCat[c.id], color: c.color }))
      .filter(e => e.value > 0);

    renderPie(pieEntries, isDark, textColor);

    // 2. Monthly income vs expenses (6 months)
    const months = getLastMonths(6);
    const monthlyIncome = months.map(m =>
      state.transactions
        .filter(t => t.type === 'income' && (t.date || '').startsWith(m.ym))
        .reduce((s, t) => s + (Number(t.amount) || 0), 0)
    );
    const monthlyExpense = months.map(m =>
      state.transactions
        .filter(t => t.type === 'expense' && (t.date || '').startsWith(m.ym))
        .reduce((s, t) => s + (Number(t.amount) || 0), 0)
    );
    renderMonthlyBar(months.map(m => m.label), monthlyIncome, monthlyExpense, textColor, gridColor);

    // 3. Weekly spending chart
    renderWeeklyChart(days.map(d => d.label), weeklyTotals, textColor, gridColor);

    // 4. Monthly savings report table
    const tbody = document.getElementById('an-savings-tbody');
    tbody.innerHTML = months.slice().reverse().map((m, idx) => {
      const i = months.length - 1 - idx;
      const inc = monthlyIncome[i];
      const exp = monthlyExpense[i];
      const sav = inc - exp;
      return `
        <tr>
          <td style="font-weight:600;">${m.label}</td>
          <td class="tabular text-success">${PW.formatINR(inc)}</td>
          <td class="tabular text-danger">${PW.formatINR(exp)}</td>
          <td class="tabular" style="text-align:right;font-weight:700;color:${sav < 0 ? 'var(--rose-600)' : 'var(--blue-600)'};">${PW.formatINR(sav)}</td>
        </tr>`;
    }).join('');
  }

  function renderPie(entries, isDark, textColor) {
    const canvas = document.getElementById('an-pie-chart');
    if (pieChart) { pieChart.destroy(); pieChart = null; }
    if (entries.length === 0) {
      drawEmptyCanvas(canvas, 'No expense data for this period.', textColor);
      return;
    }
    if (typeof Chart === 'undefined') {
      drawFallbackPie(canvas, entries, textColor);
      return;
    }
    pieChart = new Chart(canvas, {
      type: 'pie',
      data: {
        labels: entries.map(e => e.label),
        datasets: [{
          data: entries.map(e => e.value),
          backgroundColor: entries.map(e => e.color),
          borderWidth: 2,
          borderColor: isDark ? '#141e33' : '#ffffff',
          hoverOffset: 10
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: textColor, usePointStyle: true, padding: 14, font: { family: 'Plus Jakarta Sans, sans-serif', size: 12, weight: '600' } }
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                const pct = total > 0 ? Math.round((ctx.raw / total) * 100) : 0;
                return ` ${ctx.label}: ${PW.formatINR(ctx.raw)} (${pct}%)`;
              }
            }
          }
        }
      }
    });
  }

  function renderMonthlyBar(labels, incData, expData, textColor, gridColor) {
    const canvas = document.getElementById('an-monthly-bar');
    if (monthlyChart) { monthlyChart.destroy(); monthlyChart = null; }
    if (typeof Chart === 'undefined') {
      drawFallbackBars(canvas, labels, incData, expData, textColor, gridColor);
      return;
    }
    monthlyChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Income',
            data: incData,
            backgroundColor: '#10b981',
            borderRadius: 7,
            maxBarThickness: 28
          },
          {
            label: 'Expenses',
            data: expData,
            backgroundColor: '#7c3aed',
            borderRadius: 7,
            maxBarThickness: 28
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: textColor, usePointStyle: true, padding: 14, font: { family: 'Plus Jakarta Sans, sans-serif', size: 12, weight: '600' } }
          },
          tooltip: {
            callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${PW.formatINR(ctx.raw)}` }
          }
        },
        scales: {
          x: { ticks: { color: textColor }, grid: { display: false } },
          y: {
            beginAtZero: true,
            ticks: { color: textColor, callback: (v) => '₹' + v },
            grid: { color: gridColor }
          }
        }
      }
    });
  }

  function renderWeeklyChart(labels, totals, textColor, gridColor) {
    const canvas = document.getElementById('an-weekly-chart');
    if (weeklyChart) { weeklyChart.destroy(); weeklyChart = null; }
    if (typeof Chart === 'undefined') {
      drawFallbackBars(canvas, labels, totals, null, textColor, gridColor);
      return;
    }
    weeklyChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Daily Spend',
          data: totals,
          backgroundColor: '#2563eb',
          hoverBackgroundColor: '#7c3aed',
          borderRadius: 8,
          maxBarThickness: 38
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: { label: (ctx) => ` Spent: ${PW.formatINR(ctx.raw)}` }
          }
        },
        scales: {
          x: { ticks: { color: textColor }, grid: { display: false } },
          y: {
            beginAtZero: true,
            ticks: { color: textColor, callback: (v) => '₹' + v },
            grid: { color: gridColor }
          }
        }
      }
    });
  }

  /* Graceful offline canvas renderers when CDN is unavailable */
  function prepCanvas(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.parentElement.clientWidth || 440;
    const h = canvas.parentElement.clientHeight || 270;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }

  function drawEmptyCanvas(canvas, msg, textColor) {
    const { ctx, w, h } = prepCanvas(canvas);
    ctx.fillStyle = textColor;
    ctx.font = '600 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(msg, w / 2, h / 2);
  }

  function drawFallbackPie(canvas, entries, textColor) {
    const { ctx, w, h } = prepCanvas(canvas);
    const total = entries.reduce((s, e) => s + e.value, 0);
    const cx = Math.min(w * 0.34, 130);
    const cy = h / 2;
    const r = Math.min(cx - 20, h / 2 - 22);
    let ang = -Math.PI / 2;
    entries.forEach(e => {
      const slice = (e.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, ang, ang + slice);
      ctx.closePath();
      ctx.fillStyle = e.color;
      ctx.fill();
      ang += slice;
    });
    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    const lx = cx + r + 24;
    entries.slice(0, 7).forEach((e, i) => {
      const ly = 36 + i * 28;
      ctx.fillStyle = e.color;
      ctx.fillRect(lx, ly - 9, 10, 10);
      ctx.fillStyle = textColor;
      ctx.fillText(`${e.label}: ${PW.formatINR(e.value)}`, lx + 16, ly);
    });
  }

  function drawFallbackBars(canvas, labels, dataA, dataB, textColor, gridColor) {
    const { ctx, w, h } = prepCanvas(canvas);
    const padL = 54, padR = 16, padT = 18, padB = 34;
    const cw = w - padL - padR;
    const ch = h - padT - padB;
    const maxVal = Math.max(100, ...dataA, ...(dataB || []));
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padT + (ch * i) / 4;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      ctx.fillStyle = textColor;
      ctx.font = '11px "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('₹' + Math.round(maxVal * (1 - i / 4)), padL - 6, y + 4);
    }
    const step = cw / labels.length;
    labels.forEach((lbl, i) => {
      const bx = padL + i * step + step * 0.2;
      if (dataB) {
        const bw = step * 0.28;
        const hA = (dataA[i] / maxVal) * ch;
        const hB = (dataB[i] / maxVal) * ch;
        ctx.fillStyle = '#10b981';
        ctx.fillRect(bx, padT + ch - hA, bw, hA);
        ctx.fillStyle = '#7c3aed';
        ctx.fillRect(bx + bw + 3, padT + ch - hB, bw, hB);
      } else {
        const bw = step * 0.56;
        const hA = (dataA[i] / maxVal) * ch;
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(bx, padT + ch - hA, bw, hA);
      }
      ctx.fillStyle = textColor;
      ctx.font = '11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, padL + i * step + step / 2, h - 12);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    PW.renderLayout({
      activePage: 'analytics',
      title: 'Reports & Analytics',
      subtitle: 'Interactive charts, weekly trends and monthly savings reports'
    });
    render();
    document.getElementById('an-pie-scope').addEventListener('change', render);
    window.addEventListener('pw:themechange', render);
  });
})();
