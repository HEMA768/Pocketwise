/* ==========================================================================
   PocketWise Store — LocalStorage persistence, calculations & Smart Alerts
   ========================================================================== */

window.PocketWise = window.PocketWise || {};

(function (PW) {
  const STORAGE_KEY = 'pocketwise_wallet_v1';

  function isoDateOffset(daysAgo) {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function isoMonthDate(monthsAgo, dayOfMonth) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - monthsAgo);
    const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    const clampedDay = Math.min(dayOfMonth, maxDay);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(clampedDay).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function buildEmptyState(existingSettings) {
    const settings = Object.assign(
      {
        studentName: 'Student',
        monthlyPocketMoney: 8000,
        monthlyBudget: 6500,
        theme: 'light',
        lowBalanceThreshold: 500
      },
      existingSettings || {}
    );
    return {
      version: 1,
      settings,
      transactions: [],
      categoryLimits: {
        food: 1800,
        travel: 1000,
        shopping: 1200,
        recharge: 500,
        education: 1200,
        entertainment: 800,
        health: 500,
        other: 500
      },
      goals: [],
      piggyBank: {
        balance: 0,
        target: 5000,
        history: []
      },
      challenges: {
        d7: { completedDays: [], amountPerDay: 50, sampleDays: [] },
        d30: { completedDays: [], amountPerDay: 50, sampleDays: [] }
      },
      needWantSaved: {
        totalAvoided: 0,
        items: []
      }
    };
  }

  function buildSampleState(themePreference) {
    const today = new Date();
    const dom = today.getDate();
    const safeDay = (d) => Math.max(1, Math.min(d, dom));

    return {
      version: 1,
      settings: {
        studentName: 'Aarav Sharma',
        monthlyPocketMoney: 8000,
        monthlyBudget: 6000,
        theme: themePreference || 'light',
        lowBalanceThreshold: 800
      },
      categoryLimits: {
        food: 1800,
        travel: 900,
        shopping: 1000,
        recharge: 450,
        education: 1100,
        entertainment: 600,
        health: 400,
        other: 350
      },
      transactions: [
        // Current month income
        { id: 's_inc_1', type: 'income', amount: 8000, source: 'pocket_money', description: 'Monthly pocket money from parents', date: isoMonthDate(0, 1), isSample: true },
        { id: 's_inc_2', type: 'income', amount: 2500, source: 'freelance', description: 'Logo design freelance project', date: isoMonthDate(0, safeDay(6)), isSample: true },
        { id: 's_inc_3', type: 'income', amount: 1500, source: 'scholarship', description: 'College merit stipend credit', date: isoMonthDate(0, safeDay(10)), isSample: true },

        // Previous months income for rich bar charts
        { id: 's_inc_m1_1', type: 'income', amount: 8000, source: 'pocket_money', description: 'Monthly pocket money', date: isoMonthDate(1, 1), isSample: true },
        { id: 's_inc_m1_2', type: 'income', amount: 1800, source: 'part_time', description: 'Campus library assistant pay', date: isoMonthDate(1, 18), isSample: true },
        { id: 's_inc_m2_1', type: 'income', amount: 8000, source: 'pocket_money', description: 'Monthly pocket money', date: isoMonthDate(2, 1), isSample: true },
        { id: 's_inc_m2_2', type: 'income', amount: 1200, source: 'gift', description: 'Festival gift from uncle', date: isoMonthDate(2, 14), isSample: true },
        { id: 's_inc_m3_1', type: 'income', amount: 7500, source: 'pocket_money', description: 'Monthly pocket money', date: isoMonthDate(3, 1), isSample: true },
        { id: 's_inc_m3_2', type: 'income', amount: 1000, source: 'freelance', description: 'PPT formatting gig', date: isoMonthDate(3, 21), isSample: true },

        // Current month expenses (including recent 7 days for weekly report)
        { id: 's_exp_1', type: 'expense', amount: 140, category: 'food', description: 'College canteen lunch & chai', date: isoDateOffset(0), isSample: true },
        { id: 's_exp_2', type: 'expense', amount: 90, category: 'travel', description: 'Metro round trip to campus', date: isoDateOffset(1), isSample: true },
        { id: 's_exp_3', type: 'expense', amount: 299, category: 'recharge', description: 'Jio 28-day student data plan', date: isoDateOffset(2), isSample: true },
        { id: 's_exp_4', type: 'expense', amount: 480, category: 'education', description: 'DSA notes printout & spiral binding', date: isoDateOffset(3), isSample: true },
        { id: 's_exp_5', type: 'expense', amount: 320, category: 'entertainment', description: 'Movie ticket with hostel friends', date: isoDateOffset(4), isSample: true },
        { id: 's_exp_6', type: 'expense', amount: 260, category: 'food', description: 'Evening momos & cold coffee', date: isoDateOffset(5), isSample: true },
        { id: 's_exp_7', type: 'expense', amount: 799, category: 'shopping', description: 'Casual cotton t-shirt sale', date: isoDateOffset(6), isSample: true },
        { id: 's_exp_8', type: 'expense', amount: 420, category: 'food', description: 'Weekend biryani order', date: isoMonthDate(0, safeDay(3)), isSample: true },
        { id: 's_exp_9', type: 'expense', amount: 350, category: 'travel', description: 'Monthly bus pass top-up', date: isoMonthDate(0, safeDay(2)), isSample: true },
        { id: 's_exp_10', type: 'expense', amount: 380, category: 'entertainment', description: 'Cricket turf slot split', date: isoMonthDate(0, safeDay(5)), isSample: true },
        { id: 's_exp_11', type: 'expense', amount: 210, category: 'health', description: 'Pharmacy vitamins & balm', date: isoMonthDate(0, safeDay(4)), isSample: true },
        { id: 's_exp_12', type: 'expense', amount: 520, category: 'food', description: 'Mess extra snacks & fruits', date: isoMonthDate(0, safeDay(8)), isSample: true },

        // Previous months expenses for charts
        { id: 's_exp_m1_1', type: 'expense', amount: 1750, category: 'food', description: 'Monthly food & snacks', date: isoMonthDate(1, 10), isSample: true },
        { id: 's_exp_m1_2', type: 'expense', amount: 820, category: 'travel', description: 'Commute & metro pass', date: isoMonthDate(1, 12), isSample: true },
        { id: 's_exp_m1_3', type: 'expense', amount: 1450, category: 'shopping', description: 'Lab coat & sneakers', date: isoMonthDate(1, 19), isSample: true },
        { id: 's_exp_m1_4', type: 'expense', amount: 650, category: 'education', description: 'Reference textbooks', date: isoMonthDate(1, 6), isSample: true },
        { id: 's_exp_m1_5', type: 'expense', amount: 550, category: 'entertainment', description: 'Outings & OTT split', date: isoMonthDate(1, 24), isSample: true },

        { id: 's_exp_m2_1', type: 'expense', amount: 1620, category: 'food', description: 'Campus food expenses', date: isoMonthDate(2, 9), isSample: true },
        { id: 's_exp_m2_2', type: 'expense', amount: 900, category: 'education', description: 'Online workshop fee', date: isoMonthDate(2, 15), isSample: true },
        { id: 's_exp_m2_3', type: 'expense', amount: 740, category: 'travel', description: 'Bus & auto fares', date: isoMonthDate(2, 20), isSample: true },
        { id: 's_exp_m2_4', type: 'expense', amount: 1120, category: 'shopping', description: 'Backpack replacement', date: isoMonthDate(2, 22), isSample: true },
        { id: 's_exp_m2_5', type: 'expense', amount: 299, category: 'recharge', description: 'Monthly mobile plan', date: isoMonthDate(2, 4), isSample: true },

        { id: 's_exp_m3_1', type: 'expense', amount: 1890, category: 'food', description: 'Dining & hostel snacks', date: isoMonthDate(3, 8), isSample: true },
        { id: 's_exp_m3_2', type: 'expense', amount: 850, category: 'travel', description: 'Home visit train ticket', date: isoMonthDate(3, 18), isSample: true },
        { id: 's_exp_m3_3', type: 'expense', amount: 960, category: 'education', description: 'Lab manual & stationery', date: isoMonthDate(3, 11), isSample: true },
        { id: 's_exp_m3_4', type: 'expense', amount: 680, category: 'entertainment', description: 'Fest entry & games', date: isoMonthDate(3, 25), isSample: true }
      ],
      goals: [
        { id: 's_goal_1', name: 'New Coding Laptop', target: 55000, saved: 8000, icon: '💻', color: '#7c3aed', createdAt: isoMonthDate(2, 5), isSample: true },
        { id: 's_goal_2', name: 'Smartphone Upgrade', target: 18000, saved: 3500, icon: '📱', color: '#2563eb', createdAt: isoMonthDate(1, 10), isSample: true },
        { id: 's_goal_3', name: 'Wireless Earbuds', target: 2500, saved: 2500, icon: '🎧', color: '#10b981', createdAt: isoMonthDate(1, 2), isSample: true }
      ],
      piggyBank: {
        balance: 1850,
        target: 5000,
        history: [
          { id: 's_pb_1', type: 'deposit', amount: 500, note: 'Leftover pocket money stash', date: isoDateOffset(14), isSample: true },
          { id: 's_pb_2', type: 'deposit', amount: 350, note: 'Skipped weekend coffee order', date: isoDateOffset(8), isSample: true },
          { id: 's_pb_3', type: 'deposit', amount: 1000, note: 'Freelance bonus saving', date: isoDateOffset(3), isSample: true }
        ]
      },
      challenges: {
        d7: { completedDays: [1, 2, 3, 4], amountPerDay: 50, sampleDays: [1, 2, 3, 4] },
        d30: { completedDays: [1, 2, 3, 4, 5, 6, 7], amountPerDay: 50, sampleDays: [1, 2, 3, 4, 5, 6, 7] }
      },
      needWantSaved: {
        totalAvoided: 1299,
        items: [
          { id: 's_nw_1', name: 'RGB Gaming Mouse', price: 799, necessary: false, avoided: true, date: isoDateOffset(9), isSample: true },
          { id: 's_nw_2', name: 'Designer Coffee Tumbler', price: 500, necessary: false, avoided: true, date: isoDateOffset(4), isSample: true }
        ]
      }
    };
  }

  function mergeWithDefaults(parsed) {
    const base = buildEmptyState();
    if (!parsed || typeof parsed !== 'object') return base;
    return {
      version: 1,
      settings: Object.assign(base.settings, parsed.settings || {}),
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      categoryLimits: Object.assign(base.categoryLimits, parsed.categoryLimits || {}),
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      piggyBank: {
        balance: Number(parsed.piggyBank?.balance) || 0,
        target: Number(parsed.piggyBank?.target) || 5000,
        history: Array.isArray(parsed.piggyBank?.history) ? parsed.piggyBank.history : []
      },
      challenges: {
        d7: {
          completedDays: Array.isArray(parsed.challenges?.d7?.completedDays) ? parsed.challenges.d7.completedDays : [],
          amountPerDay: Number(parsed.challenges?.d7?.amountPerDay) || 50,
          sampleDays: Array.isArray(parsed.challenges?.d7?.sampleDays) ? parsed.challenges.d7.sampleDays : []
        },
        d30: {
          completedDays: Array.isArray(parsed.challenges?.d30?.completedDays) ? parsed.challenges.d30.completedDays : [],
          amountPerDay: Number(parsed.challenges?.d30?.amountPerDay) || 50,
          sampleDays: Array.isArray(parsed.challenges?.d30?.sampleDays) ? parsed.challenges.d30.sampleDays : []
        }
      },
      needWantSaved: {
        totalAvoided: Number(parsed.needWantSaved?.totalAvoided) || 0,
        items: Array.isArray(parsed.needWantSaved?.items) ? parsed.needWantSaved.items : []
      }
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const sample = buildSampleState('light');
        save(sample);
        return sample;
      }
      return mergeWithDefaults(JSON.parse(raw));
    } catch (e) {
      const sample = buildSampleState('light');
      save(sample);
      return sample;
    }
  }

  function save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('PocketWise save failed:', e);
    }
    return state;
  }

  function currentYearMonth() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function getChallengeTotal(state) {
    const d7 = (state.challenges.d7.completedDays || []).length * (Number(state.challenges.d7.amountPerDay) || 0);
    const d30 = (state.challenges.d30.completedDays || []).length * (Number(state.challenges.d30.amountPerDay) || 0);
    return d7 + d30;
  }

  PW.store = {
    STORAGE_KEY,
    uid,
    isoToday: () => isoDateOffset(0),
    currentYearMonth,

    getState: load,
    saveState: save,

    getSummary(stateInput) {
      const s = stateInput || load();
      const ym = currentYearMonth();

      let totalIncome = 0;
      let totalExpenses = 0;
      let monthIncome = 0;
      let monthExpenses = 0;
      const monthByCategory = {};

      PW.EXPENSE_CATEGORIES.forEach(c => { monthByCategory[c.id] = 0; });

      s.transactions.forEach(tx => {
        const amt = Number(tx.amount) || 0;
        const isThisMonth = typeof tx.date === 'string' && tx.date.startsWith(ym);
        if (tx.type === 'income') {
          totalIncome += amt;
          if (isThisMonth) monthIncome += amt;
        } else if (tx.type === 'expense') {
          totalExpenses += amt;
          if (isThisMonth) {
            monthExpenses += amt;
            const cat = monthByCategory.hasOwnProperty(tx.category) ? tx.category : 'other';
            monthByCategory[cat] += amt;
          }
        }
      });

      const goalsSaved = s.goals.reduce((sum, g) => sum + (Number(g.saved) || 0), 0);
      const piggyBalance = Number(s.piggyBank.balance) || 0;
      const challengeSaved = getChallengeTotal(s);
      const totalSavings = goalsSaved + piggyBalance + challengeSaved;

      const walletBalance = totalIncome - totalExpenses - totalSavings;
      const monthlyBudget = Number(s.settings.monthlyBudget) || 0;
      const remainingBudget = monthlyBudget - monthExpenses;

      const now = new Date();
      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const daysRemaining = Math.max(1, daysInMonth - now.getDate() + 1);
      const dailyAllowance = remainingBudget > 0 ? Math.floor(remainingBudget / daysRemaining) : 0;

      const netWorth = walletBalance + totalSavings;
      const sampleCount =
        s.transactions.filter(t => t.isSample).length +
        s.goals.filter(g => g.isSample).length +
        s.piggyBank.history.filter(h => h.isSample).length +
        (s.challenges.d7.sampleDays?.length || 0) +
        (s.challenges.d30.sampleDays?.length || 0) +
        (s.needWantSaved.items || []).filter(i => i.isSample).length;

      return {
        totalIncome,
        totalExpenses,
        monthIncome,
        monthExpenses,
        monthByCategory,
        goalsSaved,
        piggyBalance,
        challengeSaved,
        totalSavings,
        walletBalance,
        netWorth,
        monthlyBudget,
        remainingBudget,
        daysRemaining,
        dailyAllowance,
        sampleCount
      };
    },

    getAlerts(stateInput) {
      const s = stateInput || load();
      const sum = this.getSummary(s);
      const alerts = [];

      const threshold = Number(s.settings.lowBalanceThreshold) || 500;
      if (sum.walletBalance < 0) {
        alerts.push({
          type: 'danger',
          title: 'Negative Wallet Balance',
          message: `Your available wallet balance is ${PW.formatINR(sum.walletBalance)}. Add income or withdraw from your Piggy Bank.`
        });
      } else if (sum.walletBalance <= threshold && (sum.totalIncome > 0 || sum.totalExpenses > 0)) {
        alerts.push({
          type: 'warning',
          title: 'Low Wallet Balance',
          message: `Available balance is ${PW.formatINR(sum.walletBalance)}, below your ${PW.formatINR(threshold)} alert threshold.`
        });
      }

      if (sum.monthlyBudget > 0) {
        const pct = (sum.monthExpenses / sum.monthlyBudget) * 100;
        if (sum.monthExpenses > sum.monthlyBudget) {
          alerts.push({
            type: 'danger',
            title: 'Monthly Budget Exceeded',
            message: `You've spent ${PW.formatINR(sum.monthExpenses)} against your ${PW.formatINR(sum.monthlyBudget)} monthly budget (${Math.round(pct)}%).`
          });
        } else if (pct >= 80) {
          alerts.push({
            type: 'warning',
            title: 'Approaching Monthly Budget',
            message: `You've used ${Math.round(pct)}% of your monthly budget. ${PW.formatINR(sum.remainingBudget)} left for ${sum.daysRemaining} day(s).`
          });
        }
      }

      PW.EXPENSE_CATEGORIES.forEach(cat => {
        const limit = Number(s.categoryLimits[cat.id]) || 0;
        const spent = sum.monthByCategory[cat.id] || 0;
        if (limit > 0 && spent > limit) {
          alerts.push({
            type: 'danger',
            title: `${cat.label} Limit Exceeded`,
            message: `Spent ${PW.formatINR(spent)} this month vs limit of ${PW.formatINR(limit)}.`
          });
        }
      });

      s.goals.forEach(g => {
        if (Number(g.saved) >= Number(g.target) && Number(g.target) > 0) {
          alerts.push({
            type: 'success',
            title: `Goal Completed: ${g.name}`,
            message: `Congratulations! You saved ${PW.formatINR(g.saved)} and hit your ${PW.formatINR(g.target)} target.`
          });
        }
      });

      if ((s.challenges.d7.completedDays || []).length === 7) {
        alerts.push({
          type: 'success',
          title: '7-Day Challenge Complete!',
          message: `Awesome streak! You saved ${PW.formatINR(7 * s.challenges.d7.amountPerDay)} in 7 days.`
        });
      }

      if ((s.challenges.d30.completedDays || []).length === 30) {
        alerts.push({
          type: 'success',
          title: '30-Day Challenge Master!',
          message: `Incredible discipline! You completed all 30 days and saved ${PW.formatINR(30 * s.challenges.d30.amountPerDay)}.`
        });
      }

      return alerts;
    },

    // Mutations
    addIncome({ amount, source, description, date }) {
      const s = load();
      const tx = {
        id: uid('inc'),
        type: 'income',
        amount: Number(amount),
        source: source || 'pocket_money',
        description: (description || '').trim() || PW.getSourceMeta(source).label,
        date: date || isoDateOffset(0),
        isSample: false
      };
      s.transactions.unshift(tx);
      save(s);
      return tx;
    },

    addExpense({ amount, category, description, date }) {
      const s = load();
      const tx = {
        id: uid('exp'),
        type: 'expense',
        amount: Number(amount),
        category: category || 'other',
        description: (description || '').trim() || PW.getCategoryMeta(category).label,
        date: date || isoDateOffset(0),
        isSample: false
      };
      s.transactions.unshift(tx);
      save(s);
      return tx;
    },

    updateTransaction(id, updates) {
      const s = load();
      const idx = s.transactions.findIndex(t => t.id === id);
      if (idx === -1) return null;
      s.transactions[idx] = Object.assign({}, s.transactions[idx], updates, { isSample: false });
      save(s);
      return s.transactions[idx];
    },

    deleteTransaction(id) {
      const s = load();
      s.transactions = s.transactions.filter(t => t.id !== id);
      save(s);
    },

    addGoal({ name, target, icon, color }) {
      const s = load();
      const goal = {
        id: uid('goal'),
        name: name.trim(),
        target: Number(target),
        saved: 0,
        icon: icon || '🎯',
        color: color || '#7c3aed',
        createdAt: isoDateOffset(0),
        isSample: false
      };
      s.goals.push(goal);
      save(s);
      return goal;
    },

    contributeToGoal(id, amount) {
      const s = load();
      const g = s.goals.find(item => item.id === id);
      if (!g) return { ok: false, error: 'Goal not found.' };
      const sum = this.getSummary(s);
      const amt = Number(amount);
      if (amt > sum.walletBalance) {
        return { ok: false, error: `Insufficient wallet balance (${PW.formatINR(sum.walletBalance)} available).` };
      }
      g.saved = Number(g.saved) + amt;
      save(s);
      return { ok: true, goal: g, completed: g.saved >= g.target };
    },

    deleteGoal(id) {
      const s = load();
      s.goals = s.goals.filter(g => g.id !== id);
      save(s);
    },

    depositPiggy(amount, note) {
      const s = load();
      const sum = this.getSummary(s);
      const amt = Number(amount);
      if (amt > sum.walletBalance) {
        return { ok: false, error: `Insufficient wallet balance (${PW.formatINR(sum.walletBalance)} available).` };
      }
      s.piggyBank.balance = Number(s.piggyBank.balance) + amt;
      s.piggyBank.history.unshift({
        id: uid('pb'),
        type: 'deposit',
        amount: amt,
        note: (note || '').trim() || 'Added to Virtual Piggy Bank',
        date: isoDateOffset(0),
        isSample: false
      });
      save(s);
      return { ok: true, balance: s.piggyBank.balance };
    },

    withdrawPiggy(amount, note) {
      const s = load();
      const amt = Number(amount);
      if (amt > s.piggyBank.balance) {
        return { ok: false, error: `Piggy Bank only has ${PW.formatINR(s.piggyBank.balance)}.` };
      }
      s.piggyBank.balance = Math.max(0, Number(s.piggyBank.balance) - amt);
      s.piggyBank.history.unshift({
        id: uid('pb'),
        type: 'withdraw',
        amount: amt,
        note: (note || '').trim() || 'Withdrawn back to wallet',
        date: isoDateOffset(0),
        isSample: false
      });
      save(s);
      return { ok: true, balance: s.piggyBank.balance };
    },

    updatePiggyTarget(target) {
      const s = load();
      s.piggyBank.target = Math.max(100, Number(target) || 5000);
      save(s);
    },

    toggleChallengeDay(challengeKey, dayNum) {
      const s = load();
      const ch = s.challenges[challengeKey];
      if (!ch) return { ok: false, error: 'Invalid challenge.' };
      const idx = ch.completedDays.indexOf(dayNum);
      if (idx > -1) {
        ch.completedDays.splice(idx, 1);
        ch.sampleDays = (ch.sampleDays || []).filter(d => d !== dayNum);
        save(s);
        return { ok: true, added: false, completedCount: ch.completedDays.length };
      } else {
        const sum = this.getSummary(s);
        if (ch.amountPerDay > sum.walletBalance) {
          return { ok: false, error: `Need ${PW.formatINR(ch.amountPerDay)} in wallet to complete Day ${dayNum}.` };
        }
        ch.completedDays.push(dayNum);
        ch.completedDays.sort((a, b) => a - b);
        ch.sampleDays = (ch.sampleDays || []).filter(d => d !== dayNum);
        save(s);
        return { ok: true, added: true, completedCount: ch.completedDays.length };
      }
    },

    setChallengeAmount(challengeKey, amount) {
      const s = load();
      if (!s.challenges[challengeKey]) return;
      s.challenges[challengeKey].amountPerDay = Math.max(10, Number(amount) || 50);
      save(s);
    },

    recordAvoidedPurchase(name, price, moveToPiggy) {
      const s = load();
      const amt = Number(price);
      if (moveToPiggy) {
        const res = this.depositPiggy(amt, `Avoided want: ${name}`);
        if (!res.ok) return res;
      }
      const updated = load();
      updated.needWantSaved.totalAvoided = Number(updated.needWantSaved.totalAvoided) + amt;
      updated.needWantSaved.items.unshift({
        id: uid('nw'),
        name: name.trim(),
        price: amt,
        necessary: false,
        avoided: true,
        date: isoDateOffset(0),
        isSample: false
      });
      save(updated);
      return { ok: true };
    },

    updateBudgetSettings(monthlyBudget, categoryLimits) {
      const s = load();
      s.settings.monthlyBudget = Math.max(0, Number(monthlyBudget) || 0);
      if (categoryLimits) {
        Object.keys(categoryLimits).forEach(k => {
          s.categoryLimits[k] = Math.max(0, Number(categoryLimits[k]) || 0);
        });
      }
      save(s);
    },

    updateSettings(partial) {
      const s = load();
      s.settings = Object.assign(s.settings, partial);
      save(s);
      return s.settings;
    },

    clearSampleData() {
      const s = load();
      s.transactions = s.transactions.filter(t => !t.isSample);
      s.goals = s.goals.filter(g => !g.isSample);

      const samplePbDelta = s.piggyBank.history
        .filter(h => h.isSample)
        .reduce((acc, h) => acc + (h.type === 'deposit' ? Number(h.amount) : -Number(h.amount)), 0);
      s.piggyBank.history = s.piggyBank.history.filter(h => !h.isSample);
      s.piggyBank.balance = Math.max(0, Number(s.piggyBank.balance) - samplePbDelta);

      ['d7', 'd30'].forEach(k => {
        const samples = new Set(s.challenges[k].sampleDays || []);
        s.challenges[k].completedDays = (s.challenges[k].completedDays || []).filter(d => !samples.has(d));
        s.challenges[k].sampleDays = [];
      });

      const avoidedSample = (s.needWantSaved.items || [])
        .filter(i => i.isSample)
        .reduce((acc, i) => acc + (Number(i.price) || 0), 0);
      s.needWantSaved.items = (s.needWantSaved.items || []).filter(i => !i.isSample);
      s.needWantSaved.totalAvoided = Math.max(0, Number(s.needWantSaved.totalAvoided) - avoidedSample);

      save(s);
    },

    loadSampleData() {
      const current = load();
      const fresh = buildSampleState(current.settings.theme);
      save(fresh);
      return fresh;
    },

    resetAllData() {
      const current = load();
      const clean = buildEmptyState({ theme: current.settings.theme, studentName: 'Student' });
      save(clean);
      return clean;
    },

    exportJSON() {
      return JSON.stringify(load(), null, 2);
    },

    importJSON(jsonText) {
      const parsed = JSON.parse(jsonText);
      const merged = mergeWithDefaults(parsed);
      save(merged);
      return merged;
    }
  };

  // Formatting utilities
  PW.formatINR = function (value) {
    const num = Number(value) || 0;
    const abs = Math.abs(num);
    const formatted = new Intl.NumberFormat('en-IN', {
      maximumFractionDigits: abs % 1 === 0 ? 0 : 2
    }).format(abs);
    return `${num < 0 ? '-' : ''}₹${formatted}`;
  };

  PW.formatDate = function (isoStr) {
    if (!isoStr) return '';
    const parts = isoStr.split('-');
    if (parts.length !== 3) return isoStr;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  PW.escapeHTML = function (str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  PW.getInitials = function (name) {
    const parts = String(name || 'S').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'S';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };
})(window.PocketWise);
