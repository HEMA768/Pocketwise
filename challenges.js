/* ==========================================================================
   PocketWise — 7-Day & 30-Day Savings Challenges
   ========================================================================== */

(function () {
  const PW = window.PocketWise;
  let activeTab = 'd7';

  function longestStreak(days) {
    if (!days || days.length === 0) return 0;
    const sorted = [...new Set(days)].sort((a, b) => a - b);
    let best = 1, cur = 1;
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] === sorted[i - 1] + 1) {
        cur++;
        if (cur > best) best = cur;
      } else {
        cur = 1;
      }
    }
    return best;
  }

  function render() {
    const state = PW.store.getState();
    const sum = PW.store.getSummary(state);
    const totalDays = activeTab === 'd7' ? 7 : 30;
    const ch = state.challenges[activeTab];
    const doneDays = new Set(ch.completedDays || []);
    const pct = Math.round((doneDays.size / totalDays) * 100);
    const goalAmount = totalDays * (Number(ch.amountPerDay) || 50);

    const bestStreak = Math.max(
      longestStreak(state.challenges.d7.completedDays),
      longestStreak(state.challenges.d30.completedDays)
    );

    document.getElementById('ch-total-saved').textContent = PW.formatINR(sum.challengeSaved);
    document.getElementById('ch-progress-text').textContent = `${doneDays.size} / ${totalDays}`;
    document.getElementById('ch-pct-meta').textContent = `${pct}% completed`;
    document.getElementById('ch-streak').textContent = `${bestStreak} ${bestStreak === 1 ? 'day' : 'days'}`;
    document.getElementById('ch-wallet-bal').textContent = PW.formatINR(sum.walletBalance);

    document.getElementById('ch-amount-input').value = ch.amountPerDay;
    document.getElementById('ch-banner-title').textContent =
      activeTab === 'd7' ? '7-Day Sprint Savings Challenge' : '30-Day Habit Builder Challenge';
    document.getElementById('ch-banner-goal').textContent =
      `Saved: ${PW.formatINR(doneDays.size * ch.amountPerDay)} / Target: ${PW.formatINR(goalAmount)}`;
    document.getElementById('ch-progress-bar').style.width = `${pct}%`;

    // Day tiles
    const grid = document.getElementById('ch-days-grid');
    let tilesHTML = '';
    for (let d = 1; d <= totalDays; d++) {
      const done = doneDays.has(d);
      tilesHTML += `
        <button type="button" class="day-tile${done ? ' done' : ''}" data-day="${d}" aria-pressed="${done}">
          <span class="day-num">Day ${d}</span>
          <span class="day-amt tabular">${done ? '✓ ' : ''}₹${ch.amountPerDay}</span>
        </button>`;
    }
    grid.innerHTML = tilesHTML;

    grid.querySelectorAll('.day-tile').forEach(btn => {
      btn.addEventListener('click', () => {
        const day = Number(btn.dataset.day);
        const res = PW.store.toggleChallengeDay(activeTab, day);
        if (!res.ok) {
          PW.toast(res.error, 'error');
          return;
        }
        if (res.added) {
          const isComplete = res.completedCount === totalDays;
          PW.toast(
            isComplete
              ? `Challenge complete! You rocked all ${totalDays} days! 🏆`
              : `Day ${day} checked off! +₹${ch.amountPerDay} saved.`,
            'success'
          );
        } else {
          PW.toast(`Day ${day} unchecked — funds returned to wallet.`, 'info');
        }
        PW.refreshChrome();
        render();
      });
    });

    // Achievement badges
    const d7c = (state.challenges.d7.completedDays || []).length;
    const d30c = (state.challenges.d30.completedDays || []).length;
    const badges = [
      { icon: '✨', title: 'Day One', desc: 'Complete your first day', ok: d7c + d30c >= 1 },
      { icon: '🔥', title: '3-Day Streak', desc: 'Hit 3 consecutive days', ok: bestStreak >= 3 },
      { icon: '🏅', title: '7-Day Finisher', desc: 'Finish 7-Day Sprint', ok: d7c >= 7 },
      { icon: '⚡', title: 'Halfway Hero', desc: 'Reach Day 15 of 30', ok: d30c >= 15 },
      { icon: '💰', title: '₹1,000 Saver', desc: 'Save ₹1,000 in challenges', ok: sum.challengeSaved >= 1000 },
      { icon: '👑', title: '30-Day Master', desc: 'Finish the 30-day habit', ok: d30c >= 30 }
    ];

    const earned = badges.filter(b => b.ok).length;
    document.getElementById('ch-badges-count').textContent = `${earned} / ${badges.length} Earned`;
    document.getElementById('ch-badges-grid').innerHTML = badges.map(b => `
      <div class="achievement-card${b.ok ? ' unlocked' : ' locked'}">
        <div class="achievement-icon">${b.icon}</div>
        <div class="achievement-title">${b.title}</div>
        <div class="achievement-desc">${b.desc}</div>
      </div>`).join('');
  }

  document.addEventListener('DOMContentLoaded', () => {
    PW.renderLayout({
      activePage: 'challenges',
      title: 'Savings Challenges',
      subtitle: 'Build a daily saving habit with 7-day and 30-day trackers'
    });
    render();

    document.querySelectorAll('.challenge-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        activeTab = tab.dataset.tab;
        document.querySelectorAll('.challenge-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        render();
      });
    });

    document.getElementById('btn-ch-save-amt').addEventListener('click', () => {
      const val = Number(document.getElementById('ch-amount-input').value);
      if (!(val >= 10)) {
        PW.toast('Daily amount must be at least ₹10.', 'error');
        return;
      }
      PW.store.setChallengeAmount(activeTab, val);
      PW.toast(`Daily saving set to ${PW.formatINR(val)}!`, 'success');
      PW.refreshChrome();
      render();
    });
  });
})();
