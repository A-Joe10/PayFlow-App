export type TransactionType = 'income' | 'expense';

export type RecurringInterval = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface Transaction {
  id: string;
  amount: number;
  type: TransactionType;
  category: string;
  subCategory?: string;
  name: string;
  date: string; // ISO string
  isRecurring: boolean;
  recurringInterval?: RecurringInterval;
  recurringEndType?: 'never' | 'date' | 'count';
  recurringEndDate?: string;
  recurringEndCount?: number;
  note?: string;
  currency: string;
  accountId: string;
  createdAt: string; // ISO string
  completed?: boolean;
}

export interface Account {
  id: string;
  name: string;
  type: 'cash' | 'card';
  lastFour?: string;
  balance: number;
  currency: string;
}

export interface Category {
  id: string;
  name: string;
  subCategories: string[];
  icon: string; // Lucide icon name
  color: string;
  type: 'expense' | 'income' | 'both';
}

export interface Report {
  id: string;
  title: string;
  generatedAt: string;
  reportMarkdown: string;
}

export interface Streak {
  count: number;
  lastLoggedDate?: string; // YYYY-MM-DD
}
