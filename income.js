/* ==========================================================================
   PocketWise — Add Income Page
   ========================================================================== */

(function () {
  const PW = window.PocketWise;
  let selectedSource = 'pocket_money';

  function renderSourceGrid() {
    const grid = document.getElementById('inc-source-grid');
    grid.innerHTML = PW.INCOME_SOURCES.map(src => `
      <button type="button" class="source-tile${src.id === selectedSource ? ' selected' : ''}" data-source="${src.id}">
        <span style="font-size:1.35rem;">${src.emoji}</span>
        <span>${PW.escapeHTML(src.label)}</span>
      </button>`).join('');

    grid.querySelectorAll('.source-tile').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedSource = btn.dataset.source;
        grid.querySelectorAll('.source-tile').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
    });
  }

  function render() {
    const state = PW.store.getState();
    const sum = PW.store.getSummary(state);

    document.getElementById('inc-wallet-bal').textContent = PW.formatINR(sum.walletBalance);
    document.getElementById('inc-month-total').textContent = PW.formatINR(sum.monthIncome);
    document.getElementById('inc-pocket-target').textContent = PW.formatINR(state.settings.monthlyPocketMoney);

    const incomes = state.transactions
      .filter(t => t.type === 'income')
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    document.getElementById('inc-count-badge').textContent = `${incomes.length} ${incomes.length === 1 ? 'entry' : 'entries'}`;

    const histEl = document.getElementById('income-history');
    if (incomes.length === 0) {
      histEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${PW.icon('income')}</div>
          <h3>No income entries yet</h3>
          <p style="margin-bottom:0;">Add your monthly pocket money on the left to fund your wallet.</p>
        </div>`;
      return;
    }

    histEl.innerHTML = incomes.map(tx => `
      <div class="tx-item">
        <div class="tx-icon" style="background:${PW.getSourceMeta(tx.source).bg};color:${PW.getSourceMeta(tx.source).color};font-size:1.15rem;">
          ${PW.getSourceMeta(tx.source).emoji}
        </div>
        <div class="tx-info">
          <div class="tx-title">${PW.escapeHTML(tx.description)}</div>
          <div class="tx-meta">
            <span>${PW.escapeHTML(PW.getSourceMeta(tx.source).label)}</span>
            <span>•</span>
            <span>${PW.formatDate(tx.date)}</span>
            ${tx.isSample ? '<span class="badge badge-purple" style="padding:1px 6px;font-size:0.64rem;">Sample</span>' : ''}
          </div>
        </div>
        <div class="tx-amount tabular income">+${PW.formatINR(tx.amount)}</div>
        <button class="icon-btn" style="width:32px;height:32px;color:var(--rose-600);" data-del-inc="${tx.id}" title="Delete">${PW.icon('trash')}</button>
      </div>`).join('');

    histEl.querySelectorAll('[data-del-inc]').forEach(btn => {
      btn.addEventListener('click', () => {
        PW.confirm({
          title: 'Delete Income Entry',
          message: 'Removing this entry will automatically subtract it from your wallet balance. Continue?',
          confirmText: 'Delete',
          onConfirm: () => {
            PW.store.deleteTransaction(btn.dataset.delInc);
            PW.toast('Income entry deleted.', 'info');
            PW.refreshChrome();
            render();
          }
        });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    PW.renderLayout({
      activePage: 'income',
      title: 'Add Income',
      subtitle: 'Deposit pocket money, scholarships, freelance pay & gifts'
    });

    document.getElementById('inc-date').value = PW.store.isoToday();
    renderSourceGrid();
    render();

    document.querySelectorAll('.chip[data-amt]').forEach(chip => {
      chip.addEventListener('click', () => {
        document.getElementById('inc-amount').value = chip.dataset.amt;
      });
    });

    document.getElementById('btn-fill-pocket').addEventListener('click', () => {
      const pocket = PW.store.getState().settings.monthlyPocketMoney || 8000;
      document.getElementById('inc-amount').value = pocket;
      selectedSource = 'pocket_money';
      document.getElementById('inc-desc').value = 'Monthly pocket money';
      renderSourceGrid();
      PW.toast(`Pre-filled ${PW.formatINR(pocket)} pocket money!`, 'info');
    });

    document.getElementById('income-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const amountEl = document.getElementById('inc-amount');
      const dateEl = document.getElementById('inc-date');
      const descEl = document.getElementById('inc-desc');
      const amtGroup = document.getElementById('inc-amount-group');
      const dateGroup = document.getElementById('inc-date-group');

      const amount = Number(amountEl.value);
      const date = dateEl.value;
      let valid = true;

      amtGroup.classList.toggle('invalid', !(amount > 0));
      if (!(amount > 0)) valid = false;

      dateGroup.classList.toggle('invalid', !date);
      if (!date) valid = false;

      if (!valid) return;

      PW.store.addIncome({
        amount,
        source: selectedSource,
        description: descEl.value,
        date
      });

      PW.toast(`Added ${PW.formatINR(amount)} to your wallet!`, 'success');
      amountEl.value = '';
      descEl.value = '';
      dateEl.value = PW.store.isoToday();
      PW.refreshChrome();
      render();
    });
  });
})();
