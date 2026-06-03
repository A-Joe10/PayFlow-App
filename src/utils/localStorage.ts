import { Transaction, Account, Streak, Report } from '../types';
import { DEFAULT_ACCOUNTS } from '../data';

const TX_KEY = 'payflow_transactions';
const ACC_KEY = 'payflow_accounts';
const STREAK_KEY = 'payflow_streak';
const CURRENCY_KEY = 'payflow_currency';
const USERNAME_KEY = 'payflow_username';
const USER_EMAIL_KEY = 'payflow_user_email';
const REPORTS_KEY = 'payflow_reports';

export function getTransactions(): Transaction[] {
  const data = localStorage.getItem(TX_KEY);
  if (!data) {
    // Seed default transactions for a premium loaded feel on first launch
    const seed: Transaction[] = [
      {
        id: 'tx_seed_1',
        amount: 2400,
        type: 'income',
        category: 'Income/Salary',
        subCategory: 'Main Job',
        name: 'Bi-Weekly Paycheck',
        date: new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString(), // 4 days ago
        isRecurring: true,
        recurringInterval: 'weekly',
        currency: 'USD',
        accountId: 'acc_card',
        createdAt: new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString(),
        completed: true
      },
      {
        id: 'tx_seed_upcoming_1',
        amount: 45.00,
        type: 'expense',
        category: 'Entertainment',
        subCategory: 'Streaming',
        name: 'Upcoming Spotify Premium Plan (Pending)',
        date: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString(), // 5 days in the future
        isRecurring: false,
        currency: 'USD',
        accountId: 'acc_card',
        createdAt: new Date().toISOString(),
        completed: false
      },
      {
        id: 'tx_seed_2',
        amount: 24.50,
        type: 'expense',
        category: 'Food',
        subCategory: 'Coffee',
        name: 'Blue Bottle Latte & Pastry',
        date: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(), // 2 days ago
        isRecurring: false,
        currency: 'USD',
        accountId: 'acc_cash',
        createdAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
        completed: true
      },
      {
        id: 'tx_seed_3',
        amount: 120.00,
        type: 'expense',
        category: 'Shopping',
        subCategory: 'Clothes',
        name: 'Nike Everyday Socks & Cap',
        date: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString(), // Yesterday
        isRecurring: false,
        currency: 'USD',
        accountId: 'acc_card',
        createdAt: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString(),
        completed: true
      },
      {
        id: 'tx_seed_4',
        amount: 15.99,
        type: 'expense',
        category: 'Entertainment',
        subCategory: 'Streaming',
        name: 'Netflix Premium Plan',
        date: new Date().toISOString(), // Today
        isRecurring: true,
        recurringInterval: 'monthly',
        currency: 'USD',
        accountId: 'acc_card',
        createdAt: new Date().toISOString(),
        completed: true
      },
      {
        id: 'tx_seed_5',
        amount: 45.00,
        type: 'expense',
        category: 'Transport',
        subCategory: 'Uber/Taxi',
        name: 'Ride to downtown office',
        date: new Date().toISOString(), // Today
        isRecurring: false,
        currency: 'USD',
        accountId: 'acc_card',
        createdAt: new Date().toISOString(),
        completed: true
      }
    ];
    localStorage.setItem(TX_KEY, JSON.stringify(seed));
    return seed;
  }
  const parsed = JSON.parse(data) as Transaction[];
  return parsed.map(t => ({
    ...t,
    completed: t.completed === undefined ? true : t.completed
  }));
}

export function saveTransactions(txs: Transaction[]): void {
  localStorage.setItem(TX_KEY, JSON.stringify(txs));
}

export function getAccounts(): Account[] {
  const data = localStorage.getItem(ACC_KEY);
  if (!data) {
    localStorage.setItem(ACC_KEY, JSON.stringify(DEFAULT_ACCOUNTS));
    return DEFAULT_ACCOUNTS;
  }
  return JSON.parse(data);
}

export function saveAccounts(accs: Account[]): void {
  localStorage.setItem(ACC_KEY, JSON.stringify(accs));
}

export function getStreak(): Streak {
  const data = localStorage.getItem(STREAK_KEY);
  if (!data) {
    const defaultStreak = { count: 7 }; // Start users with an elegant active 7-day streak for encouragement
    localStorage.setItem(STREAK_KEY, JSON.stringify(defaultStreak));
    return defaultStreak;
  }
  return JSON.parse(data);
}

export function saveStreak(streak: Streak): void {
  localStorage.setItem(STREAK_KEY, JSON.stringify(streak));
}

export function getCurrency(): string {
  return localStorage.getItem(CURRENCY_KEY) || 'USD';
}

export function saveCurrency(currency: string): void {
  localStorage.setItem(CURRENCY_KEY, currency);
}

export function getUsername(): string {
  return localStorage.getItem(USERNAME_KEY) || 'Alex';
}

export function saveUsername(name: string): void {
  localStorage.setItem(USERNAME_KEY, name);
}

export function getUserEmail(): string {
  return localStorage.getItem(USER_EMAIL_KEY) || 'alex@payflow.app';
}

export function saveUserEmail(email: string): void {
  localStorage.setItem(USER_EMAIL_KEY, email);
}

export function getReports(): Report[] {
  const data = localStorage.getItem(REPORTS_KEY);
  return data ? JSON.parse(data) : [];
}

export function saveReports(reports: Report[]): void {
  localStorage.setItem(REPORTS_KEY, JSON.stringify(reports));
}

// Recalculates streak based on logged transactions dates
export function updateStreakCount(transactions: Transaction[]): Streak {
  const expenses = transactions.filter(t => t.type === 'expense');
  if (expenses.length === 0) return { count: 0 };

  // Parse direct local dates (YYYY-MM-DD)
  const loggedDates = Array.from(
    new Set(
      expenses.map(t => new Date(t.date).toISOString().split('T')[0])
    )
  ).sort((a, b) => new Date(b).getTime() - new Date(a).getTime()); // descending (newest first)

  const todayStr = new Date().toISOString().split('T')[0];
  const yesterdayStr = new Date(Date.now() - 24 * 3600 * 1000).toISOString().split('T')[0];

  const newestDate = loggedDates[0];

  // If they have not logged anything today or yesterday, streak is broken
  if (newestDate !== todayStr && newestDate !== yesterdayStr) {
    const resetStreak = { count: 0 };
    saveStreak(resetStreak);
    return resetStreak;
  }

  // Calculate consecutive days backwards
  let count = 1;
  let currentSecs = new Date(newestDate).getTime();

  for (let i = 1; i < loggedDates.length; i++) {
    const nextSecs = new Date(loggedDates[i]).getTime();
    const diffDays = (currentSecs - nextSecs) / (24 * 3600 * 1000);
    if (diffDays === 1) {
      count++;
      currentSecs = nextSecs;
    } else if (diffDays > 1) {
      // Streak interrupted
      break;
    }
  }

  const updatedStreak = { count, lastLoggedDate: newestDate };
  saveStreak(updatedStreak);
  return updatedStreak;
}
