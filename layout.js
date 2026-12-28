/* ==========================================================================
   PocketWise Shared Layout — Sidebar, Topbar, Alerts, Toasts, Confirm Modal
   ========================================================================== */

window.PocketWise = window.PocketWise || {};

(function (PW) {
  const NAV_ITEMS = [
    { section: 'Overview' },
    { id: 'dashboard', label: 'Home Dashboard', href: 'index.html', icon: 'dashboard' },
    { id: 'wallet', label: 'My Wallet', href: 'wallet.html', icon: 'wallet' },
    { id: 'income', label: 'Add Income', href: 'add-income.html', icon: 'income' },
    { id: 'expenses', label: 'Expense Tracker', href: 'expenses.html', icon: 'expense' },
    { section: 'Plan & Save' },
    { id: 'budget', label: 'Budget Planner', href: 'budget.html', icon: 'budget' },
    { id: 'goals', label: 'Savings Goals', href: 'goals.html', icon: 'goals' },
    { id: 'piggy', label: 'Virtual Piggy Bank', href: 'piggy-bank.html', icon: 'piggy' },
    { id: 'challenges', label: 'Savings Challenges', href: 'challenges.html', icon: 'challenge', pill: 'NEW' },
    { section: 'Insights' },
    { id: 'analytics', label: 'Reports & Analytics', href: 'analytics.html', icon: 'analytics' },
    { id: 'settings', label: 'Settings', href: 'settings.html', icon: 'settings' }
  ];

  // Apply saved theme immediately to avoid flash
  function applyTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    const metaBtn = document.getElementById('pw-theme-toggle');
    if (metaBtn) {
      metaBtn.innerHTML = t === 'dark' ? PW.icon('sun') : PW.icon('moon');
      metaBtn.title = t === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    }
    return t;
  }

  PW.applyTheme = applyTheme;

  // Apply immediately when script loads
  try {
    const initialState = PW.store.getState();
    applyTheme(initialState.settings.theme);
  } catch (e) { /* noop */ }

  PW.renderLayout = function ({ activePage, title, subtitle }) {
    const state = PW.store.getState();
    const summary = PW.store.getSummary(state);
    const alerts = PW.store.getAlerts(state);

    const navHTML = NAV_ITEMS.map(item => {
      if (item.section) {
        return `<div class="nav-section-label">${PW.escapeHTML(item.section)}</div>`;
      }
      const isActive = item.id === activePage ? ' active' : '';
      const pill = item.pill ? `<span class="nav-pill">${item.pill}</span>` : '';
      return `
        <a href="${item.href}" class="nav-link${isActive}">
          ${PW.icon(item.icon)}
          <span>${PW.escapeHTML(item.label)}</span>
          ${pill}
        </a>`;
    }).join('');

    const sidebarEl = document.getElementById('pw-sidebar');
    if (sidebarEl) {
      sidebarEl.innerHTML = `
        <a href="index.html" class="sidebar-brand">
          <div class="brand-logo">${PW.icon('logo')}</div>
          <div class="brand-text">
            <span class="brand-name">PocketWise</span>
            <span class="brand-tagline">Student Saving Wallet</span>
          </div>
        </a>
        <nav class="sidebar-nav" aria-label="Primary navigation">
          ${navHTML}
        </nav>
        <div class="sidebar-footer">
          <div class="sidebar-balance-mini">
            <div class="label">
              <span>Wallet Balance</span>
              <span class="text-purple">INR</span>
            </div>
            <div class="amount tabular" id="pw-sidebar-balance">${PW.formatINR(summary.walletBalance)}</div>
          </div>
          <a href="settings.html" class="sidebar-user">
            <div class="user-avatar" id="pw-sidebar-avatar">${PW.escapeHTML(PW.getInitials(state.settings.studentName))}</div>
            <div class="user-meta">
              <div class="name" id="pw-sidebar-username">${PW.escapeHTML(state.settings.studentName)}</div>
              <div class="role">College Student</div>
            </div>
          </a>
        </div>`;
    }

    const topbarEl = document.getElementById('pw-topbar');
    if (topbarEl) {
      const badgeHTML = alerts.length > 0
        ? `<span class="notif-badge" id="pw-notif-badge">${alerts.length}</span>`
        : '';
      topbarEl.innerHTML = `
        <div class="topbar-left">
          <button class="mobile-menu-btn" id="pw-menu-btn" aria-label="Open menu">
            ${PW.icon('menu')}
          </button>
          <div class="topbar-titles">
            <h1 class="page-title">${PW.escapeHTML(title)}</h1>
            <p class="page-subtitle">${PW.escapeHTML(subtitle || '')}</p>
          </div>
        </div>
        <div class="topbar-actions">
          <a href="expenses.html?add=1" class="btn btn-primary btn-sm">
            ${PW.icon('plus')}
            <span class="topbar-cta-label">Add Expense</span>
          </a>
          <button class="icon-btn" id="pw-theme-toggle" aria-label="Toggle theme" title="Toggle Dark/Light Mode">
            ${state.settings.theme === 'dark' ? PW.icon('sun') : PW.icon('moon')}
          </button>
          <button class="icon-btn" id="pw-notif-btn" aria-label="Smart Alerts" title="Smart Alerts">
            ${PW.icon('bell')}
            ${badgeHTML}
          </button>
        </div>`;
    }

    const footerEl = document.getElementById('pw-footer');
    if (footerEl) {
      footerEl.innerHTML = `PocketWise – Student Saving Wallet · All data stays safely in your browser (Local Storage) · Demo simulation only (no real banking).`;
    }

    // Ensure backdrop, alerts popover, toast container, confirm modal exist
    ensureGlobalContainers();
    bindLayoutEvents();
    PW.renderAlertsPopover();
  };

  PW.refreshChrome = function () {
    const state = PW.store.getState();
    const summary = PW.store.getSummary(state);
    const alerts = PW.store.getAlerts(state);

    const balEl = document.getElementById('pw-sidebar-balance');
    if (balEl) balEl.textContent = PW.formatINR(summary.walletBalance);

    const nameEl = document.getElementById('pw-sidebar-username');
    if (nameEl) nameEl.textContent = state.settings.studentName;

    const avEl = document.getElementById('pw-sidebar-avatar');
    if (avEl) avEl.textContent = PW.getInitials(state.settings.studentName);

    const notifBtn = document.getElementById('pw-notif-btn');
    if (notifBtn) {
      const existing = notifBtn.querySelector('.notif-badge');
      if (alerts.length > 0) {
        if (existing) existing.textContent = alerts.length;
        else notifBtn.insertAdjacentHTML('beforeend', `<span class="notif-badge" id="pw-notif-badge">${alerts.length}</span>`);
      } else if (existing) {
        existing.remove();
      }
    }

    PW.renderAlertsPopover();
  };

  PW.renderAlertsPopover = function () {
    const body = document.getElementById('pw-alerts-body');
    if (!body) return;
    const alerts = PW.store.getAlerts();
    if (alerts.length === 0) {
      body.innerHTML = `
        <div class="empty-state" style="padding: 24px 12px;">
          <div class="empty-icon">${PW.icon('checkCircle')}</div>
          <h3>All Clear!</h3>
          <p style="margin-bottom:0;">No budget warnings or low balance alerts right now. Great job managing your money!</p>
        </div>`;
      return;
    }

    body.innerHTML = alerts.map(a => {
      const ic = a.type === 'success' ? 'checkCircle' : (a.type === 'info' ? 'info' : 'alert');
      return `
        <div class="alert-banner ${a.type}">
          ${PW.icon(ic)}
          <div>
            <strong>${PW.escapeHTML(a.title)}</strong>
            <div style="font-size:0.8rem; margin-top:2px; opacity:0.92;">${PW.escapeHTML(a.message)}</div>
          </div>
        </div>`;
    }).join('');
  };

  function ensureGlobalContainers() {
    if (!document.getElementById('pw-sidebar-backdrop')) {
      document.body.insertAdjacentHTML('beforeend', '<div class="sidebar-backdrop" id="pw-sidebar-backdrop"></div>');
    }

    if (!document.getElementById('pw-alerts-popover')) {
      document.body.insertAdjacentHTML('beforeend', `
        <div class="alerts-popover" id="pw-alerts-popover" role="dialog" aria-label="Smart Alerts">
          <div class="alerts-popover-header">
            <span style="display:flex;align-items:center;gap:8px;">${PW.icon('sparkles')} Smart Alerts</span>
            <button class="icon-btn" style="width:32px;height:32px;" id="pw-alerts-close" aria-label="Close alerts">
              ${PW.icon('close')}
            </button>
          </div>
          <div class="alerts-popover-body" id="pw-alerts-body"></div>
        </div>`);
    }

    if (!document.getElementById('pw-toast-container')) {
      document.body.insertAdjacentHTML('beforeend', '<div class="toast-container" id="pw-toast-container" aria-live="polite"></div>');
    }

    if (!document.getElementById('pw-confirm-modal')) {
      document.body.insertAdjacentHTML('beforeend', `
        <div class="modal-backdrop" id="pw-confirm-modal" role="dialog" aria-modal="true">
          <div class="modal">
            <div class="modal-header">
              <h3 class="modal-title" id="pw-confirm-title">Are you sure?</h3>
              <button class="icon-btn" style="width:32px;height:32px;" id="pw-confirm-close">${PW.icon('close')}</button>
            </div>
            <div class="modal-body">
              <p id="pw-confirm-message" class="text-secondary" style="font-size:0.92rem;"></p>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" id="pw-confirm-cancel">Cancel</button>
              <button class="btn btn-danger" id="pw-confirm-ok">Confirm</button>
            </div>
          </div>
        </div>`);
    }
  }

  function bindLayoutEvents() {
    const sidebar = document.getElementById('pw-sidebar');
    const backdrop = document.getElementById('pw-sidebar-backdrop');
    const menuBtn = document.getElementById('pw-menu-btn');
    const closeMenu = () => {
      sidebar?.classList.remove('open');
      backdrop?.classList.remove('open');
    };

    menuBtn?.addEventListener('click', () => {
      sidebar?.classList.toggle('open');
      backdrop?.classList.toggle('open');
    });
    backdrop?.addEventListener('click', closeMenu);

    const themeBtn = document.getElementById('pw-theme-toggle');
    themeBtn?.addEventListener('click', () => {
      const current = PW.store.getState().settings.theme;
      const next = current === 'dark' ? 'light' : 'dark';
      PW.store.updateSettings({ theme: next });
      applyTheme(next);
      window.dispatchEvent(new CustomEvent('pw:themechange', { detail: { theme: next } }));
      PW.toast(`Switched to ${next === 'dark' ? 'Dark' : 'Light'} Mode`, 'info');
    });

    const notifBtn = document.getElementById('pw-notif-btn');
    const popover = document.getElementById('pw-alerts-popover');
    const closeBtn = document.getElementById('pw-alerts-close');

    notifBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      PW.renderAlertsPopover();
      popover?.classList.toggle('open');
    });
    closeBtn?.addEventListener('click', () => popover?.classList.remove('open'));

    document.addEventListener('click', (e) => {
      if (popover?.classList.contains('open') && !popover.contains(e.target) && !notifBtn?.contains(e.target)) {
        popover.classList.remove('open');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        popover?.classList.remove('open');
        closeMenu();
        document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
      }
    });
  }

  PW.toast = function (message, type) {
    ensureGlobalContainers();
    const container = document.getElementById('pw-toast-container');
    const kind = type || 'success';
    const ic = kind === 'error' ? 'alert' : (kind === 'warning' ? 'alert' : (kind === 'info' ? 'info' : 'checkCircle'));
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.innerHTML = `${PW.icon(ic)}<span>${PW.escapeHTML(message)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'all 0.25s ease';
      el.style.opacity = '0';
      el.style.transform = 'translateX(20px)';
      setTimeout(() => el.remove(), 260);
    }, 3400);
  };

  PW.confirm = function ({ title, message, confirmText, confirmClass, onConfirm }) {
    ensureGlobalContainers();
    const modal = document.getElementById('pw-confirm-modal');
    const okBtn = document.getElementById('pw-confirm-ok');
    const cancelBtn = document.getElementById('pw-confirm-cancel');
    const closeBtn = document.getElementById('pw-confirm-close');

    document.getElementById('pw-confirm-title').textContent = title || 'Confirm Action';
    document.getElementById('pw-confirm-message').textContent = message || 'Are you sure you want to continue?';
    okBtn.textContent = confirmText || 'Confirm';
    okBtn.className = `btn ${confirmClass || 'btn-danger'}`;

    const close = () => modal.classList.remove('open');
    const newOk = okBtn.cloneNode(true);
    okBtn.parentNode.replaceChild(newOk, okBtn);
    const newCancel = cancelBtn.cloneNode(true);
    cancelBtn.parentNode.replaceChild(newCancel, cancelBtn);
    const newClose = closeBtn.cloneNode(true);
    closeBtn.parentNode.replaceChild(newClose, closeBtn);

    newCancel.addEventListener('click', close);
    newClose.addEventListener('click', close);
    newOk.addEventListener('click', () => {
      close();
      if (typeof onConfirm === 'function') onConfirm();
    });

    modal.classList.add('open');
  };

  // Shared helper to render transaction list item
  PW.renderTxItem = function (tx, options) {
    const opts = options || {};
    const isInc = tx.type === 'income';
    const meta = isInc ? PW.getSourceMeta(tx.source) : PW.getCategoryMeta(tx.category);
    const sign = isInc ? '+' : '-';
    const actionsHTML = opts.showActions ? `
      <div class="tx-actions">
        <button class="icon-btn" style="width:32px;height:32px;" data-edit="${tx.id}" title="Edit">${PW.icon('edit')}</button>
        <button class="icon-btn" style="width:32px;height:32px;color:var(--rose-600);" data-delete="${tx.id}" title="Delete">${PW.icon('trash')}</button>
      </div>` : '';

    return `
      <div class="tx-item">
        <div class="tx-icon" style="background:${meta.bg}; color:${meta.color}; font-size:1.15rem;">
          ${meta.emoji}
        </div>
        <div class="tx-info">
          <div class="tx-title">${PW.escapeHTML(tx.description)}</div>
          <div class="tx-meta">
            <span>${PW.escapeHTML(meta.label)}</span>
            <span>•</span>
            <span>${PW.formatDate(tx.date)}</span>
            ${tx.isSample ? '<span class="badge badge-purple" style="padding:1px 6px;font-size:0.64rem;">Sample</span>' : ''}
          </div>
        </div>
        <div class="tx-amount tabular ${isInc ? 'income' : 'expense'}">${sign}${PW.formatINR(tx.amount)}</div>
        ${actionsHTML}
      </div>`;
  };
})(window.PocketWise);
