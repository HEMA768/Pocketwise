# PocketWise – Student Saving Wallet

A modern, responsive digital wallet web application built specifically for college students to manage pocket money, track daily expenses, control budgets, and hit savings goals — using **Indian Rupees (`₹`)** and persistent **Local Storage** (zero backend or banking integration required).

---

## ✨ Key Features

- **Home Dashboard (`index.html`)**: Available wallet balance, total income, total expenses, total savings, remaining monthly budget, virtual wallet card, monthly spending breakdown chart, budget progress bar, smart alerts, recent transactions, and savings goals overview.
- **My Wallet (`wallet.html`)**: Digital student card, net worth & funds breakdown, **Need or Want Checker** (pause before impulse buys, calculate yearly savings, and optionally move avoided money into your Piggy Bank), and full Smart Alerts panel.
- **Add Income (`add-income.html`)**: Enter amount (with quick amount chips & one-click Pocket Money pre-fill), choose income source (Pocket Money, Scholarship, Freelance, Part-Time Job, Gift, Refund), automatic wallet balance update, and full income history.
- **Expense Tracker (`expenses.html`)**: Add daily expenses with categories (Food, Travel, Shopping, Recharge, Education, Entertainment, Health, Other), date, and description. Includes search, category/month filters, sorting, **Edit & Delete** modals, and **Export to CSV**.
- **Smart Budget Planner (`budget.html`)**: Set overall monthly budget and category-wise spending limits, auto-calculated safe **daily spending allowance**, real-time progress bars, and overspending warnings.
- **Savings Goals (`goals.html`)**: Preset & custom goals (Laptop, Mobile Phone, Bike, Headphones, Trip, Course), animated progress bars, remaining target calculation, contribute funds modal, and completion notifications.
- **Virtual Piggy Bank (`piggy-bank.html`)**: Interactive SVG piggy bank with dynamic fill level, animated coin drop, deposit/withdraw controls, editable target, 6 unlockable achievements, and activity log.
- **Savings Challenges (`challenges.html`)**: Interactive **7-Day Sprint** and **30-Day Habit** trackers, configurable daily save amount, longest streak counter, progress bar, and achievement badges.
- **Reports & Analytics (`analytics.html`)**: Powered by **Chart.js** (with graceful offline canvas fallback): interactive category pie chart (This Month / All Time), 6-month income vs expenses bar chart, 7-day weekly spending report, highest spending category, savings rate, and monthly savings summary table.
- **Settings (`settings.html`)**: Student name, monthly pocket money, monthly budget cap, low balance alert threshold, **Dark / Light Mode** toggle, JSON **Export & Import backup**, **Clear Sample Data**, **Load Sample Data**, and **Reset All Data** with confirmation modal.

---

## 📁 Project Structure

```text
pocketwise/
├── index.html            # Home Dashboard
├── wallet.html           # My Wallet & Need or Want Checker
├── add-income.html       # Add Money / Income
├── expenses.html         # Expense Tracker
├── budget.html           # Smart Budget Planner
├── goals.html            # Savings Goals
├── piggy-bank.html       # Virtual Piggy Bank
├── challenges.html       # 7-Day & 30-Day Savings Challenges
├── analytics.html        # Reports & Analytics (Chart.js)
├── settings.html         # Settings, Theme & Data Management
├── css/
│   ├── variables.css     # Purple/Blue/Green palette, Light & Dark theme tokens
│   ├── layout.css        # Sidebar, topbar, responsive grids & mobile drawer
│   ├── components.css    # Cards, KPI, virtual card, forms, tables, modals, widgets
│   └── animations.css    # Smooth animations, coin drop, shimmer, hover transitions
├── js/
│   ├── icons.js          # Inline SVG icon library + category/source metadata
│   ├── store.js          # Local Storage state, sample data, math & Smart Alerts
│   ├── layout.js         # Shared navigation chrome, alerts drawer, toasts & modals
│   ├── dashboard.js      # Home Dashboard logic
│   ├── wallet.js         # My Wallet & Need or Want Checker logic
│   ├── income.js         # Add Income logic
│   ├── expenses.js       # Expense Tracker CRUD & CSV export
│   ├── budget.js         # Smart Budget Planner logic
│   ├── goals.js          # Savings Goals logic
│   ├── piggy-bank.js     # Virtual Piggy Bank logic
│   ├── challenges.js     # Savings Challenges logic
│   ├── analytics.js      # Chart.js analytics + offline fallback renderers
│   └── settings.js       # Profile, theme, backup & reset logic
└── README.md
```

---

## 💻 How to Run on Your Laptop

PocketWise uses pure **HTML, CSS, and JavaScript** with **no build tools required**.

### Option 1: Easiest (Double-Click)
1. Open the `PocketWise` folder in File Explorer:
   `C:\Users\USER\Desktop\PocketWise`
2. Double-click **`index.html`**.
3. It will open directly in Chrome, Edge, or any modern browser — and all data saves automatically in your browser's Local Storage.

### Option 2: VS Code Live Server (Recommended for Development)
1. Open the `pocketwise` folder in **Visual Studio Code**.
2. Install the **Live Server** extension (by Ritwick Dey) if you don't have it.
3. Right-click `index.html` → **Open with Live Server**.
4. Your app opens at `http://127.0.0.1:5500/index.html`.

> **Note:** An internet connection lets Google Fonts (`Plus Jakarta Sans`) and `Chart.js` load from CDN for interactive hover tooltips. If you are offline, PocketWise automatically uses clean system fonts and built-in HTML5 Canvas fallback charts so everything still works smoothly.

---

## 🔢 How Balance Math Works
- **Total Income** = Sum of all income entries (Pocket Money, Scholarship, Freelance, etc.).
- **Total Expenses** = Sum of all expense entries.
- **Total Savings** = Savings Goals + Virtual Piggy Bank + Savings Challenges.
- **Available Wallet Balance** = `Total Income − Total Expenses − Total Savings`.

> PocketWise is a personal budgeting/education demo app and does **not** connect to real bank accounts, UPI, or payment gateways.
