/* ==========================================================================
   PocketWise — Savings Goals Page
   ========================================================================== */

(function () {
  const PW = window.PocketWise;
  let selectedIcon = '💻';
  const COLORS = ['#7c3aed', '#2563eb', '#10b981', '#06b6d4', '#ec4899', '#f59e0b'];

  function renderPresets() {
    const el = document.getElementById('goal-presets');
    el.innerHTML = PW.GOAL_PRESETS.map(p => `
      <button type="button" class="chip${p.icon === selectedIcon ? ' active' : ''}" data-icon="${p.icon}" data-label="${PW.escapeHTML(p.label)}" data-target="${p.suggested}">
        ${p.icon} ${PW.escapeHTML(p.label)}
      </button>`).join('');

    el.querySelectorAll('.chip').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedIcon = btn.dataset.icon;
        el.querySelectorAll('.chip').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        if (btn.dataset.label !== 'Custom Goal') {
          document.getElementById('goal-name').value = btn.dataset.label;
          document.getElementById('goal-target').value = btn.dataset.target;
        } else {
          document.getElementById('goal-name').focus();
        }
      });
    });
  }

  function render() {
    const state = PW.store.getState();
    const sum = PW.store.getSummary(state);

    const totalTarget = state.goals.reduce((s, g) => s + (Number(g.target) || 0), 0);
    const totalSaved = sum.goalsSaved;
    const totalRemaining = Math.max(0, totalTarget - totalSaved);

    document.getElementById('goals-total-saved').textContent = PW.formatINR(totalSaved);
    document.getElementById('goals-count-meta').textContent = `${state.goals.length} ${state.goals.length === 1 ? 'goal' : 'goals'} active`;
    document.getElementById('goals-total-target').textContent = PW.formatINR(totalTarget);
    document.getElementById('goals-remaining-meta').textContent = `${PW.formatINR(totalRemaining)} remaining overall`;
    document.getElementById('goals-wallet-bal').textContent = PW.formatINR(sum.walletBalance);

    const grid = document.getElementById('goals-grid');
    const emptyEl = document.getElementById('goals-empty');

    if (state.goals.length === 0) {
      grid.innerHTML = '';
      emptyEl.innerHTML = `
        <div class="card empty-state">
          <div class="empty-icon">${PW.icon('goals')}</div>
          <h3>No savings goals yet</h3>
          <p style="margin-bottom:0;">Pick a preset above (Laptop, Mobile, Bike) or create your own custom goal to start saving.</p>
        </div>`;
      return;
    }

    emptyEl.innerHTML = '';
    grid.innerHTML = state.goals.map((g, idx) => {
      const target = Number(g.target) || 1;
      const saved = Number(g.saved) || 0;
      const pct = Math.min(100, Math.round((saved / target) * 100));
      const rem = Math.max(0, target - saved);
      const done = saved >= target;
      const accent = g.color || COLORS[idx % COLORS.length];
      return `
        <div class="card card-hover goal-card${done ? ' completed' : ''}">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;">
            <div style="display:flex;align-items:center;gap:12px;">
              <div class="goal-icon" style="background:${accent}22;color:${accent};">${PW.escapeHTML(g.icon)}</div>
              <div>
                <h4 style="font-size:1rem;font-weight:700;">${PW.escapeHTML(g.name)}</h4>
                <span class="text-muted" style="font-size:0.75rem;">Created ${PW.formatDate(g.createdAt)}</span>
              </div>
            </div>
            <span class="badge ${done ? 'badge-green' : 'badge-purple'}">${done ? 'Completed! 🎉' : `${pct}%`}</span>
          </div>

          <div>
            <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px;">
              <span class="tabular" style="font-size:1.3rem;font-weight:800;">${PW.formatINR(saved)}</span>
              <span class="text-muted tabular" style="font-size:0.82rem;">of ${PW.formatINR(target)}</span>
            </div>
            <div class="progress-track lg">
              <div class="progress-fill shimmer ${done ? 'green' : ''}" style="width:${pct}%;background:${done ? '' : `linear-gradient(90deg, ${accent}, #10b981)`};"></div>
            </div>
            <div style="font-size:0.78rem;color:var(--text-muted);margin-top:8px;">
              ${done ? 'Goal reached! Amazing discipline.' : `Remaining: <strong class="tabular text-purple">${PW.formatINR(rem)}</strong>`}
            </div>
          </div>

          <div style="display:flex;gap:8px;margin-top:auto;">
            ${done
              ? `<button class="btn btn-secondary btn-sm btn-block" data-fund-goal="${g.id}">+ Add Extra</button>`
              : `<button class="btn btn-success btn-sm btn-block" data-fund-goal="${g.id}">+ Add Savings</button>`}
            <button class="btn btn-soft-danger btn-sm" data-del-goal="${g.id}" title="Delete Goal">${PW.icon('trash')}</button>
          </div>
        </div>`;
    }).join('');

    grid.querySelectorAll('[data-fund-goal]').forEach(btn => {
      btn.addEventListener('click', () => openFundModal(btn.dataset.fundGoal));
    });
    grid.querySelectorAll('[data-del-goal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const g = PW.store.getState().goals.find(item => item.id === btn.dataset.delGoal);
        PW.confirm({
          title: 'Delete Savings Goal',
          message: g && g.saved > 0
            ? `Deleting "${g.name}" will return ${PW.formatINR(g.saved)} back to your available wallet balance. Continue?`
            : `Delete "${g?.name || 'this goal'}"?`,
          confirmText: 'Delete Goal',
          onConfirm: () => {
            PW.store.deleteGoal(btn.dataset.delGoal);
            PW.toast('Goal removed & funds returned to wallet.', 'info');
            PW.refreshChrome();
            render();
          }
        });
      });
    });
  }

  function openFundModal(id) {
    const state = PW.store.getState();
    const g = state.goals.find(item => item.id === id);
    if (!g) return;
    const sum = PW.store.getSummary(state);
    const rem = Math.max(0, g.target - g.saved);

    document.getElementById('fund-goal-id').value = g.id;
    document.getElementById('fund-goal-title').textContent = `${g.icon} Add Savings to ${g.name}`;
    document.getElementById('fund-goal-info').innerHTML =
      `${PW.icon('info')}<div>Available wallet: <strong class="tabular">${PW.formatINR(sum.walletBalance)}</strong> • Remaining target: <strong class="tabular">${PW.formatINR(rem)}</strong></div>`;
    document.getElementById('fund-amount').value = '';
    document.getElementById('fund-amount-group').classList.remove('invalid');
    document.getElementById('fund-goal-modal').classList.add('open');
    document.getElementById('fund-amount').focus();
  }

  function closeFundModal() {
    document.getElementById('fund-goal-modal').classList.remove('open');
  }

  document.addEventListener('DOMContentLoaded', () => {
    PW.renderLayout({
      activePage: 'goals',
      title: 'Savings Goals',
      subtitle: 'Save step-by-step for your laptop, phone, bike or next trip'
    });
    renderPresets();
    render();

    document.getElementById('goal-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const nameEl = document.getElementById('goal-name');
      const targetEl = document.getElementById('goal-target');
      const name = nameEl.value.trim();
      const target = Number(targetEl.value);

      let valid = true;
      document.getElementById('goal-name-group').classList.toggle('invalid', !name);
      if (!name) valid = false;
      document.getElementById('goal-target-group').classList.toggle('invalid', !(target >= 100));
      if (!(target >= 100)) valid = false;
      if (!valid) return;

      const color = COLORS[PW.store.getState().goals.length % COLORS.length];
      PW.store.addGoal({ name, target, icon: selectedIcon, color });
      PW.toast(`Goal "${name}" created!`, 'success');
      nameEl.value = '';
      targetEl.value = '';
      PW.refreshChrome();
      render();
    });

    document.querySelectorAll('[data-fund]').forEach(chip => {
      chip.addEventListener('click', () => {
        document.getElementById('fund-amount').value = chip.dataset.fund;
      });
    });

    document.getElementById('fund-goal-close').addEventListener('click', closeFundModal);
    document.getElementById('fund-goal-cancel').addEventListener('click', closeFundModal);

    document.getElementById('fund-goal-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('fund-goal-id').value;
      const amt = Number(document.getElementById('fund-amount').value);
      const grp = document.getElementById('fund-amount-group');
      const err = document.getElementById('fund-amount-err');

      if (!(amt > 0)) {
        err.textContent = 'Enter a valid positive amount.';
        grp.classList.add('invalid');
        return;
      }

      const res = PW.store.contributeToGoal(id, amt);
      if (!res.ok) {
        err.textContent = res.error;
        grp.classList.add('invalid');
        return;
      }

      closeFundModal();
      if (res.completed) {
        PW.toast(`Goal "${res.goal.name}" completed! Congratulations! 🎉`, 'success');
      } else {
        PW.toast(`Added ${PW.formatINR(amt)} to "${res.goal.name}"!`, 'success');
      }
      PW.refreshChrome();
      render();
    });
  });
})();
