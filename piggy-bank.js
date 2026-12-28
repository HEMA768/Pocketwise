/* ==========================================================================
   PocketWise — Virtual Piggy Bank Page
   ========================================================================== */

(function () {
  const PW = window.PocketWise;

  const ACHIEVEMENTS = [
    { id: 'first', icon: '🪙', title: 'First Coin', desc: 'Save your first ₹100', test: (b) => b >= 100 },
    { id: 'starter', icon: '🌱', title: 'Smart Starter', desc: 'Reach ₹500 saved', test: (b) => b >= 500 },
    { id: 'thousand', icon: '💎', title: '1K Club', desc: 'Save ₹1,000 in piggy bank', test: (b) => b >= 1000 },
    { id: 'habit', icon: '🔥', title: 'Consistent Saver', desc: 'Reach ₹2,500 saved', test: (b) => b >= 2500 },
    { id: 'pro', icon: '🚀', title: 'Campus Pro', desc: 'Save ₹5,000 milestone', test: (b) => b >= 5000 },
    { id: 'legend', icon: '👑', title: 'Piggy Legend', desc: 'Unlock at ₹10,000 saved', test: (b) => b >= 10000 }
  ];

  function animateCoinDrop() {
    const wrap = document.getElementById('piggy-svg-wrap');
    const coin = document.createElement('div');
    coin.className = 'coin-drop';
    coin.textContent = '₹';
    wrap.appendChild(coin);

    wrap.classList.remove('piggy-bounce');
    void wrap.offsetWidth;
    wrap.classList.add('piggy-bounce');

    setTimeout(() => coin.remove(), 900);
  }

  function render() {
    const state = PW.store.getState();
    const sum = PW.store.getSummary(state);
    const bal = Number(state.piggyBank.balance) || 0;
    const target = Number(state.piggyBank.target) || 5000;
    const pct = Math.min(100, Math.round((bal / target) * 100));

    document.getElementById('piggy-balance').textContent = PW.formatINR(bal);
    document.getElementById('piggy-wallet-avail').textContent = PW.formatINR(sum.walletBalance);
    document.getElementById('piggy-progress-bar').style.width = `${pct}%`;
    document.getElementById('piggy-pct-label').textContent = `${pct}% filled`;
    document.getElementById('piggy-target-label').textContent = `Target: ${PW.formatINR(target)}`;

    // Dynamic liquid fill inside SVG piggy ellipse (bottom y=158, height=100)
    const fillRect = document.getElementById('piggy-fill-rect');
    const h = Math.round((pct / 100) * 100);
    fillRect.setAttribute('height', String(h));
    fillRect.setAttribute('y', String(158 - h));

    // Achievements
    let unlockedCount = 0;
    document.getElementById('piggy-achievements').innerHTML = ACHIEVEMENTS.map(a => {
      const ok = a.test(bal);
      if (ok) unlockedCount++;
      return `
        <div class="achievement-card${ok ? ' unlocked' : ' locked'}">
          <div class="achievement-icon">${a.icon}</div>
          <div class="achievement-title">${a.title}</div>
          <div class="achievement-desc">${a.desc}</div>
        </div>`;
    }).join('');
    document.getElementById('pb-badge-count').textContent = `${unlockedCount} / ${ACHIEVEMENTS.length} Unlocked`;

    // History
    const histEl = document.getElementById('piggy-history');
    const history = state.piggyBank.history || [];
    if (history.length === 0) {
      histEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${PW.icon('piggy')}</div>
          <h3>Your Piggy Bank is waiting</h3>
          <p style="margin-bottom:0;">Drop your first coin above to start building your emergency stash.</p>
        </div>`;
      return;
    }

    histEl.innerHTML = history.map(h => {
      const isDep = h.type === 'deposit';
      return `
        <div class="tx-item">
          <div class="tx-icon" style="background:${isDep ? 'var(--green-50)' : 'var(--amber-50)'};color:${isDep ? 'var(--green-600)' : 'var(--amber-600)'};font-size:1.15rem;">
            ${isDep ? '🪙' : '↩️'}
          </div>
          <div class="tx-info">
            <div class="tx-title">${PW.escapeHTML(h.note)}</div>
            <div class="tx-meta">
              <span>${isDep ? 'Deposit' : 'Withdrawal'}</span>
              <span>•</span>
              <span>${PW.formatDate(h.date)}</span>
              ${h.isSample ? '<span class="badge badge-purple" style="padding:1px 6px;font-size:0.64rem;">Sample</span>' : ''}
            </div>
          </div>
          <div class="tx-amount tabular ${isDep ? 'income' : 'expense'}">${isDep ? '+' : '-'}${PW.formatINR(h.amount)}</div>
        </div>`;
    }).join('');
  }

  document.addEventListener('DOMContentLoaded', () => {
    PW.renderLayout({
      activePage: 'piggy',
      title: 'Virtual Piggy Bank',
      subtitle: 'Stash spare pocket money and unlock saving achievements'
    });
    render();

    document.querySelectorAll('[data-pb]').forEach(chip => {
      chip.addEventListener('click', () => {
        document.getElementById('pb-amount').value = chip.dataset.pb;
      });
    });

    document.getElementById('btn-pb-deposit').addEventListener('click', () => {
      const amtEl = document.getElementById('pb-amount');
      const noteEl = document.getElementById('pb-note');
      const grp = document.getElementById('pb-amount-group');
      const err = document.getElementById('pb-amount-err');

      const amt = Number(amtEl.value);
      if (!(amt > 0)) {
        err.textContent = 'Enter a valid positive amount.';
        grp.classList.add('invalid');
        return;
      }

      const res = PW.store.depositPiggy(amt, noteEl.value);
      if (!res.ok) {
        err.textContent = res.error;
        grp.classList.add('invalid');
        return;
      }

      grp.classList.remove('invalid');
      amtEl.value = '';
      noteEl.value = '';
      animateCoinDrop();
      PW.toast(`Dropped ${PW.formatINR(amt)} into your Piggy Bank! 🪙`, 'success');
      PW.refreshChrome();
      render();
    });

    document.getElementById('btn-pb-withdraw').addEventListener('click', () => {
      const amtEl = document.getElementById('pb-amount');
      const noteEl = document.getElementById('pb-note');
      const grp = document.getElementById('pb-amount-group');
      const err = document.getElementById('pb-amount-err');

      const amt = Number(amtEl.value);
      if (!(amt > 0)) {
        err.textContent = 'Enter a valid positive amount to withdraw.';
        grp.classList.add('invalid');
        return;
      }

      const res = PW.store.withdrawPiggy(amt, noteEl.value);
      if (!res.ok) {
        err.textContent = res.error;
        grp.classList.add('invalid');
        return;
      }

      grp.classList.remove('invalid');
      amtEl.value = '';
      noteEl.value = '';
      PW.toast(`Withdrew ${PW.formatINR(amt)} back to your wallet.`, 'info');
      PW.refreshChrome();
      render();
    });

    const modal = document.getElementById('pb-target-modal');
    document.getElementById('btn-piggy-target').addEventListener('click', () => {
      document.getElementById('pb-target-input').value = PW.store.getState().piggyBank.target;
      modal.classList.add('open');
    });
    document.getElementById('pb-target-close').addEventListener('click', () => modal.classList.remove('open'));
    document.getElementById('pb-target-cancel').addEventListener('click', () => modal.classList.remove('open'));
    document.getElementById('pb-target-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const t = Number(document.getElementById('pb-target-input').value);
      if (!(t >= 100)) {
        PW.toast('Target must be at least ₹100.', 'error');
        return;
      }
      PW.store.updatePiggyTarget(t);
      modal.classList.remove('open');
      PW.toast(`Piggy Bank target updated to ${PW.formatINR(t)}!`, 'success');
      render();
    });
  });
})();
