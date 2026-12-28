/* ==========================================================================
   PocketWise — Settings & Data Management
   ========================================================================== */

(function () {
  const PW = window.PocketWise;

  function render() {
    const state = PW.store.getState();
    const sum = PW.store.getSummary(state);

    document.getElementById('set-name').value = state.settings.studentName || '';
    document.getElementById('set-pocket').value = state.settings.monthlyPocketMoney || 0;
    document.getElementById('set-budget').value = state.settings.monthlyBudget || 0;
    document.getElementById('set-low-bal').value = state.settings.lowBalanceThreshold || 0;
    document.getElementById('set-dark-toggle').checked = state.settings.theme === 'dark';

    const badge = document.getElementById('set-sample-badge');
    badge.textContent = `${sum.sampleCount} sample ${sum.sampleCount === 1 ? 'record' : 'records'}`;
    badge.className = `badge ${sum.sampleCount > 0 ? 'badge-blue' : 'badge-green'}`;
  }

  document.addEventListener('DOMContentLoaded', () => {
    PW.renderLayout({
      activePage: 'settings',
      title: 'Settings',
      subtitle: 'Profile, pocket money, theme, backup & data reset'
    });
    render();

    document.getElementById('settings-profile-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('set-name').value.trim();
      const pocket = Number(document.getElementById('set-pocket').value);
      const budget = Number(document.getElementById('set-budget').value);
      const lowBal = Number(document.getElementById('set-low-bal').value);

      document.getElementById('set-name-group').classList.toggle('invalid', !name);
      if (!name) return;

      PW.store.updateSettings({
        studentName: name,
        monthlyPocketMoney: Math.max(0, pocket || 0),
        monthlyBudget: Math.max(0, budget || 0),
        lowBalanceThreshold: Math.max(0, lowBal || 0)
      });

      PW.toast('Profile settings saved!', 'success');
      PW.refreshChrome();
      render();
    });

    document.getElementById('set-dark-toggle').addEventListener('change', (e) => {
      const next = e.target.checked ? 'dark' : 'light';
      PW.store.updateSettings({ theme: next });
      PW.applyTheme(next);
      PW.toast(`${next === 'dark' ? 'Dark' : 'Light'} Mode enabled`, 'info');
    });

    window.addEventListener('pw:themechange', render);

    document.getElementById('btn-export-json').addEventListener('click', () => {
      const data = PW.store.exportJSON();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pocketwise-backup-${PW.store.isoToday()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      PW.toast('Backup JSON downloaded!', 'success');
    });

    document.getElementById('input-import-json').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const merged = PW.store.importJSON(String(reader.result));
          PW.applyTheme(merged.settings.theme);
          PW.toast('Backup restored successfully!', 'success');
          PW.refreshChrome();
          render();
        } catch (err) {
          PW.toast('Invalid JSON backup file.', 'error');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    document.getElementById('btn-clear-sample').addEventListener('click', () => {
      const count = PW.store.getSummary().sampleCount;
      if (count === 0) {
        PW.toast('No sample data found to clear.', 'info');
        return;
      }
      PW.confirm({
        title: 'Clear Sample Data',
        message: `Remove ${count} preloaded demonstration records? Any data you created yourself will be kept safe.`,
        confirmText: 'Clear Sample Data',
        confirmClass: 'btn-primary',
        onConfirm: () => {
          PW.store.clearSampleData();
          PW.toast('Sample data cleared!', 'success');
          PW.refreshChrome();
          render();
        }
      });
    });

    document.getElementById('btn-load-sample').addEventListener('click', () => {
      PW.confirm({
        title: 'Restore Sample Data',
        message: 'This will replace current entries with realistic Indian college student sample data so you can explore every feature. Continue?',
        confirmText: 'Load Sample Data',
        confirmClass: 'btn-primary',
        onConfirm: () => {
          PW.store.loadSampleData();
          PW.toast('Sample student data loaded!', 'success');
          PW.refreshChrome();
          render();
        }
      });
    });

    document.getElementById('btn-reset-all').addEventListener('click', () => {
      PW.confirm({
        title: 'Reset All PocketWise Data',
        message: 'Are you sure? This permanently deletes ALL transactions, savings goals, piggy bank savings and challenge progress from your browser.',
        confirmText: 'Yes, Reset Everything',
        confirmClass: 'btn-danger',
        onConfirm: () => {
          PW.store.resetAllData();
          PW.toast('All data has been reset to zero.', 'info');
          PW.refreshChrome();
          render();
        }
      });
    });
  });
})();
