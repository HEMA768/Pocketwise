/* ==========================================================================
   PocketWise — My Wallet & Need or Want Checker
   ========================================================================== */

(function () {
  const PW = window.PocketWise;

  function render() {
    const state = PW.store.getState();
    const sum = PW.store.getSummary(state);
    const alerts = PW.store.getAlerts(state);

    document.getElementById('wallet-avail').textContent = PW.formatINR(sum.walletBalance);
    document.getElementById('wallet-networth').textContent = PW.formatINR(sum.netWorth);
    document.getElementById('wallet-holder').textContent = state.settings.studentName;

    document.getElementById('wb-income').textContent = PW.formatINR(sum.totalIncome);
    document.getElementById('wb-expenses').textContent = PW.formatINR(sum.totalExpenses);
    document.getElementById('wb-goals').textContent = PW.formatINR(sum.goalsSaved);
    document.getElementById('wb-piggy-ch').textContent = PW.formatINR(sum.piggyBalance + sum.challengeSaved);

    // Need or Want avoided summary
    document.getElementById('nw-total-badge').textContent = `Saved: ${PW.formatINR(state.needWantSaved.totalAvoided)}`;
    const histEl = document.getElementById('nw-history');
    const items = state.needWantSaved.items || [];
    if (items.length === 0) {
      histEl.innerHTML = `
        <div class="empty-state" style="padding:24px 12px;">
          <div class="empty-icon">${PW.icon('scale')}</div>
          <h3>No avoided purchases yet</h3>
          <p style="margin-bottom:0;">Use the Need or Want Checker before buying something to see how much you can save.</p>
        </div>`;
    } else {
      histEl.innerHTML = items.slice(0, 8).map(item => `
        <div class="tx-item">
          <div class="tx-icon" style="background:var(--green-50);color:var(--green-600);font-size:1.1rem;">🛡️</div>
          <div class="tx-info">
            <div class="tx-title">${PW.escapeHTML(item.name)}</div>
            <div class="tx-meta">
              <span>Avoided impulse buy</span>
              <span>•</span>
              <span>${PW.formatDate(item.date)}</span>
            </div>
          </div>
          <div class="tx-amount tabular income">+${PW.formatINR(item.price)}</div>
        </div>`).join('');
    }

    // Alerts section
    const alertsEl = document.getElementById('wallet-alerts-list');
    if (alerts.length === 0) {
      alertsEl.innerHTML = `
        <div class="alert-banner success">
          ${PW.icon('checkCircle')}
          <div><strong>Everything looks healthy!</strong> Your wallet balance and spending limits are in great shape.</div>
        </div>`;
    } else {
      alertsEl.innerHTML = alerts.map(a => {
        const ic = a.type === 'success' ? 'checkCircle' : (a.type === 'info' ? 'info' : 'alert');
        return `
          <div class="alert-banner ${a.type}">
            ${PW.icon(ic)}
            <div><strong>${PW.escapeHTML(a.title)}:</strong> ${PW.escapeHTML(a.message)}</div>
          </div>`;
      }).join('');
    }
  }

  function bindNeedWant() {
    const form = document.getElementById('nw-form');
    const resultEl = document.getElementById('nw-result');

    function syncRadioChips() {
      form.querySelectorAll('label.chip').forEach(lbl => lbl.classList.remove('active'));
      const checked = form.querySelector('input[name="nw-necessary"]:checked');
      checked?.closest('label.chip')?.classList.add('active');
    }

    // Sync active style on radio chip labels
    syncRadioChips();
    form.querySelectorAll('input[name="nw-necessary"]').forEach(radio => {
      radio.addEventListener('change', syncRadioChips);
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameInput = document.getElementById('nw-name');
      const priceInput = document.getElementById('nw-price');
      const nameGroup = document.getElementById('nw-name-group');
      const priceGroup = document.getElementById('nw-price-group');

      const name = nameInput.value.trim();
      const price = Number(priceInput.value);
      const necessary = form.querySelector('input[name="nw-necessary"]:checked')?.value === 'yes';

      let valid = true;
      nameGroup.classList.toggle('invalid', !name);
      if (!name) valid = false;
      priceGroup.classList.toggle('invalid', !(price > 0));
      if (!(price > 0)) valid = false;
      if (!valid) return;

      const sum = PW.store.getSummary();
      const yearlyEquivalent = price * 12;
      const pctOfBalance = sum.walletBalance > 0 ? Math.round((price / sum.walletBalance) * 100) : 100;

      if (necessary) {
        resultEl.innerHTML = `
          <div class="checker-result need">
            <div style="display:flex;align-items:center;gap:8px;font-weight:800;font-size:0.98rem;margin-bottom:6px;">
              <span>✅</span> Looks like a genuine NEED
            </div>
            <p style="font-size:0.86rem;margin-bottom:10px;">
              <strong>${PW.escapeHTML(name)}</strong> (${PW.formatINR(price)}) is marked essential — that's about <strong>${pctOfBalance}%</strong> of your available wallet balance.
              Consider comparing student discounts or waiting for campus sales before paying full price.
            </p>
            <div class="quick-actions">
              <a href="expenses.html?add=1" class="btn btn-success btn-sm">Log as Expense</a>
            </div>
          </div>`;
      } else {
        resultEl.innerHTML = `
          <div class="checker-result want">
            <div style="display:flex;align-items:center;gap:8px;font-weight:800;font-size:0.98rem;margin-bottom:6px;">
              <span>💡</span> Pause! This looks like a WANT
            </div>
            <p style="font-size:0.86rem;margin-bottom:8px;">
              Try the <strong>48-hour rule</strong> before buying <strong>${PW.escapeHTML(name)}</strong>.
              Skipping this purchase saves you <strong class="tabular">${PW.formatINR(price)}</strong> right now
              (${pctOfBalance}% of your wallet) — and avoiding similar monthly impulse buys saves <strong class="tabular">${PW.formatINR(yearlyEquivalent)}/year</strong>!
            </p>
            <div class="quick-actions" style="margin-top:10px;">
              <button type="button" class="btn btn-success btn-sm" id="nw-btn-piggy">Skip & Save to Piggy Bank</button>
              <button type="button" class="btn btn-secondary btn-sm" id="nw-btn-avoid">Mark Avoided (Keep in Wallet)</button>
            </div>
          </div>`;

        document.getElementById('nw-btn-piggy')?.addEventListener('click', () => {
          const res = PW.store.recordAvoidedPurchase(name, price, true);
          if (!res.ok) {
            PW.toast(res.error, 'error');
            return;
          }
          PW.toast(`Saved ${PW.formatINR(price)} in your Virtual Piggy Bank!`, 'success');
          form.reset();
          syncRadioChips();
          resultEl.innerHTML = '';
          PW.refreshChrome();
          render();
        });

        document.getElementById('nw-btn-avoid')?.addEventListener('click', () => {
          PW.store.recordAvoidedPurchase(name, price, false);
          PW.toast(`Smart move! ${PW.formatINR(price)} added to avoided savings.`, 'success');
          form.reset();
          syncRadioChips();
          resultEl.innerHTML = '';
          render();
        });
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    PW.renderLayout({
      activePage: 'wallet',
      title: 'My Wallet',
      subtitle: 'Digital student card, Need or Want Checker and Smart Alerts'
    });
    render();
    bindNeedWant();
  });
})();
