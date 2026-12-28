/* ==========================================================================
   PocketWise — Expense Tracker (CRUD, Filter, Search, CSV Export)
   ========================================================================== */

(function () {
  const PW = window.PocketWise;
  let selectedCategory = 'food';

  function renderCategoryGrid() {
    const grid = document.getElementById('exp-category-grid');
    grid.innerHTML = PW.EXPENSE_CATEGORIES.map(c => `
      <button type="button" class="source-tile${c.id === selectedCategory ? ' selected' : ''}" data-cat="${c.id}">
        <span style="font-size:1.35rem;">${c.emoji}</span>
        <span>${PW.escapeHTML(c.label)}</span>
      </button>`).join('');

    grid.querySelectorAll('.source-tile').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedCategory = btn.dataset.cat;
        grid.querySelectorAll('.source-tile').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
    });
  }

  function populateDropdowns(expenses) {
    const filterCat = document.getElementById('exp-filter-cat');
    const prevCat = filterCat.value;
    filterCat.innerHTML = '<option value="all">All Categories</option>' +
      PW.EXPENSE_CATEGORIES.map(c => `<option value="${c.id}">${c.emoji} ${PW.escapeHTML(c.label)}</option>`).join('');
    filterCat.value = prevCat || 'all';

    const editCat = document.getElementById('edit-exp-category');
    editCat.innerHTML = PW.EXPENSE_CATEGORIES.map(c => `<option value="${c.id}">${c.emoji} ${PW.escapeHTML(c.label)}</option>`).join('');

    const filterMonth = document.getElementById('exp-filter-month');
    const prevMonth = filterMonth.value;
    const months = [...new Set(expenses.map(e => (e.date || '').slice(0, 7)).filter(Boolean))].sort().reverse();
    filterMonth.innerHTML = '<option value="all">All Months</option>' +
      months.map(m => {
        const [y, mo] = m.split('-');
        const label = new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
        return `<option value="${m}">${label}</option>`;
      }).join('');
    if (months.includes(prevMonth)) filterMonth.value = prevMonth;
    else filterMonth.value = 'all';
  }

  function getFilteredExpenses(state) {
    const search = (document.getElementById('exp-search').value || '').trim().toLowerCase();
    const cat = document.getElementById('exp-filter-cat').value;
    const month = document.getElementById('exp-filter-month').value;
    const sort = document.getElementById('exp-sort').value;

    let list = state.transactions.filter(t => t.type === 'expense');

    if (search) {
      list = list.filter(t =>
        (t.description || '').toLowerCase().includes(search) ||
        PW.getCategoryMeta(t.category).label.toLowerCase().includes(search)
      );
    }
    if (cat && cat !== 'all') {
      list = list.filter(t => t.category === cat);
    }
    if (month && month !== 'all') {
      list = list.filter(t => (t.date || '').startsWith(month));
    }

    list.sort((a, b) => {
      if (sort === 'oldest') return (a.date || '').localeCompare(b.date || '');
      if (sort === 'highest') return Number(b.amount) - Number(a.amount);
      if (sort === 'lowest') return Number(a.amount) - Number(b.amount);
      return (b.date || '').localeCompare(a.date || '');
    });

    return list;
  }

  function render() {
    const state = PW.store.getState();
    const sum = PW.store.getSummary(state);
    const allExpenses = state.transactions.filter(t => t.type === 'expense');

    populateDropdowns(allExpenses);
    const filtered = getFilteredExpenses(state);
    const filteredSum = filtered.reduce((acc, e) => acc + (Number(e.amount) || 0), 0);

    document.getElementById('exp-month-total').textContent = PW.formatINR(sum.monthExpenses);
    document.getElementById('exp-budget-status').textContent =
      sum.remainingBudget >= 0
        ? `${PW.formatINR(sum.remainingBudget)} left in monthly budget`
        : `Over budget by ${PW.formatINR(Math.abs(sum.remainingBudget))}`;

    document.getElementById('exp-filtered-total').textContent = PW.formatINR(filteredSum);
    document.getElementById('exp-filtered-count').textContent = `${filtered.length} ${filtered.length === 1 ? 'record' : 'records'}`;

    // Top category this month
    let topId = null, topVal = 0;
    Object.entries(sum.monthByCategory).forEach(([k, v]) => {
      if (v > topVal) { topVal = v; topId = k; }
    });
    if (topId && topVal > 0) {
      const m = PW.getCategoryMeta(topId);
      document.getElementById('exp-top-cat').textContent = `${m.emoji} ${m.label}`;
      document.getElementById('exp-top-cat-amt').textContent = `${PW.formatINR(topVal)} spent this month`;
    } else {
      document.getElementById('exp-top-cat').textContent = '—';
      document.getElementById('exp-top-cat-amt').textContent = 'No spending this month';
    }

    const tbody = document.getElementById('exp-tbody');
    const tableWrap = document.getElementById('exp-table-wrap');
    const emptyEl = document.getElementById('exp-empty');

    if (filtered.length === 0) {
      tableWrap.style.display = 'none';
      emptyEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${PW.icon('expense')}</div>
          <h3>No expenses match</h3>
          <p style="margin-bottom:0;">Try clearing your filters or log a new daily expense above.</p>
        </div>`;
      return;
    }

    tableWrap.style.display = 'block';
    emptyEl.innerHTML = '';

    tbody.innerHTML = filtered.map(tx => {
      const meta = PW.getCategoryMeta(tx.category);
      return `
        <tr>
          <td>
            <div style="font-weight:600;">${PW.escapeHTML(tx.description)}</div>
            ${tx.isSample ? '<span class="badge badge-purple" style="padding:1px 6px;font-size:0.64rem;margin-top:2px;">Sample</span>' : ''}
          </td>
          <td>
            <span class="badge" style="background:${meta.bg};color:${meta.color};">
              ${meta.emoji} ${PW.escapeHTML(meta.label)}
            </span>
          </td>
          <td class="text-muted">${PW.formatDate(tx.date)}</td>
          <td class="tabular text-danger" style="font-weight:700;">-${PW.formatINR(tx.amount)}</td>
          <td style="text-align:right;white-space:nowrap;">
            <button class="btn btn-ghost btn-sm" data-edit="${tx.id}" title="Edit">${PW.icon('edit')}</button>
            <button class="btn btn-ghost btn-sm text-danger" data-del="${tx.id}" title="Delete">${PW.icon('trash')}</button>
          </td>
        </tr>`;
    }).join('');

    tbody.querySelectorAll('[data-edit]').forEach(btn => {
      btn.addEventListener('click', () => openEditModal(btn.dataset.edit));
    });
    tbody.querySelectorAll('[data-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        PW.confirm({
          title: 'Delete Expense',
          message: 'Deleting this expense will refund the amount back to your wallet balance. Continue?',
          confirmText: 'Delete',
          onConfirm: () => {
            PW.store.deleteTransaction(btn.dataset.del);
            PW.toast('Expense deleted.', 'info');
            PW.refreshChrome();
            render();
          }
        });
      });
    });
  }

  function openEditModal(id) {
    const tx = PW.store.getState().transactions.find(t => t.id === id);
    if (!tx) return;
    document.getElementById('edit-exp-id').value = tx.id;
    document.getElementById('edit-exp-amount').value = tx.amount;
    document.getElementById('edit-exp-date').value = tx.date;
    document.getElementById('edit-exp-category').value = tx.category;
    document.getElementById('edit-exp-desc').value = tx.description;
    document.getElementById('edit-expense-modal').classList.add('open');
  }

  function closeEditModal() {
    document.getElementById('edit-expense-modal').classList.remove('open');
  }

  function exportCSV() {
    const state = PW.store.getState();
    const list = getFilteredExpenses(state);
    if (list.length === 0) {
      PW.toast('No expenses to export.', 'warning');
      return;
    }
    const header = ['Date', 'Category', 'Description', 'Amount (INR)'];
    const rows = list.map(t => [
      t.date,
      `"${PW.getCategoryMeta(t.category).label.replace(/"/g, '""')}"`,
      `"${(t.description || '').replace(/"/g, '""')}"`,
      t.amount
    ]);
    const csv = [header.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pocketwise-expenses-${PW.store.isoToday()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    PW.toast('Expenses exported to CSV!', 'success');
  }

  document.addEventListener('DOMContentLoaded', () => {
    PW.renderLayout({
      activePage: 'expenses',
      title: 'Expense Tracker',
      subtitle: 'Record, edit, filter and manage your daily student spending'
    });

    document.getElementById('exp-date').value = PW.store.isoToday();
    renderCategoryGrid();
    render();

    if (new URLSearchParams(window.location.search).get('add') === '1') {
      document.getElementById('exp-amount').focus();
    }

    document.getElementById('expense-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const amountEl = document.getElementById('exp-amount');
      const dateEl = document.getElementById('exp-date');
      const descEl = document.getElementById('exp-desc');

      const amount = Number(amountEl.value);
      const date = dateEl.value;
      const desc = descEl.value.trim();

      let valid = true;
      document.getElementById('exp-amount-group').classList.toggle('invalid', !(amount > 0));
      if (!(amount > 0)) valid = false;
      document.getElementById('exp-date-group').classList.toggle('invalid', !date);
      if (!date) valid = false;
      document.getElementById('exp-desc-group').classList.toggle('invalid', !desc);
      if (!desc) valid = false;
      if (!valid) return;

      PW.store.addExpense({ amount, category: selectedCategory, description: desc, date });
      const sum = PW.store.getSummary();
      const limit = Number(PW.store.getState().categoryLimits[selectedCategory]) || 0;
      const catSpent = sum.monthByCategory[selectedCategory] || 0;

      if (sum.monthlyBudget > 0 && sum.monthExpenses > sum.monthlyBudget) {
        PW.toast('Expense added — warning: monthly budget exceeded!', 'warning');
      } else if (limit > 0 && catSpent > limit) {
        PW.toast(`Expense added — ${PW.getCategoryMeta(selectedCategory).label} limit exceeded!`, 'warning');
      } else {
        PW.toast(`Expense of ${PW.formatINR(amount)} recorded!`, 'success');
      }

      amountEl.value = '';
      descEl.value = '';
      dateEl.value = PW.store.isoToday();
      PW.refreshChrome();
      render();
    });

    ['exp-search', 'exp-filter-cat', 'exp-filter-month', 'exp-sort'].forEach(id => {
      document.getElementById(id).addEventListener('input', render);
      document.getElementById(id).addEventListener('change', render);
    });

    document.getElementById('btn-export-csv').addEventListener('click', exportCSV);
    document.getElementById('edit-exp-close').addEventListener('click', closeEditModal);
    document.getElementById('edit-exp-cancel').addEventListener('click', closeEditModal);

    document.getElementById('edit-expense-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('edit-exp-id').value;
      const amount = Number(document.getElementById('edit-exp-amount').value);
      const date = document.getElementById('edit-exp-date').value;
      const category = document.getElementById('edit-exp-category').value;
      const description = document.getElementById('edit-exp-desc').value.trim();

      if (!(amount > 0) || !date || !description) {
        PW.toast('Please fill all fields with valid values.', 'error');
        return;
      }

      PW.store.updateTransaction(id, { amount, date, category, description });
      closeEditModal();
      PW.toast('Expense updated!', 'success');
      PW.refreshChrome();
      render();
    });
  });
})();
