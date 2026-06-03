import { Category, Account } from './types';

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: 'cat_food',
    name: 'Food',
    icon: 'Utensils',
    subCategories: ['Grocery', 'Restaurants', 'Coffee', 'Delivery'],
    color: '#f97316',
    type: 'expense'
  },
  {
    id: 'cat_transport',
    name: 'Transport',
    icon: 'Bus',
    subCategories: ['Uber/Taxi', 'Metro/Train', 'Fuel', 'Parking'],
    color: '#3b82f6',
    type: 'expense'
  },
  {
    id: 'cat_bills',
    name: 'Bills',
    icon: 'Receipt',
    subCategories: ['Electricity', 'Telecom/Internet', 'Water', 'Rent'],
    color: '#ec4899',
    type: 'expense'
  },
  {
    id: 'cat_shopping',
    name: 'Shopping',
    icon: 'ShoppingBag',
    subCategories: ['Clothes', 'Electronics', 'Home Decor', 'Gifts'],
    color: '#eab308',
    type: 'expense'
  },
  {
    id: 'cat_entertainment',
    name: 'Entertainment',
    icon: 'Tv',
    subCategories: ['Movies', 'Streaming', 'Gaming', 'Music/Concerts'],
    color: '#a855f7',
    type: 'expense'
  },
  {
    id: 'cat_salary',
    name: 'Income/Salary',
    icon: 'DollarSign',
    subCategories: ['Main Job', 'Freelance', 'Investments', 'Cash gift'],
    color: '#10b981',
    type: 'income'
  }
];

export const DEFAULT_ACCOUNTS: Account[] = [
  {
    id: 'acc_cash',
    name: 'Cash Pocket',
    type: 'cash',
    balance: 500,
    currency: 'USD'
  },
  {
    id: 'acc_card',
    name: 'Bank Card',
    type: 'card',
    lastFour: '4291',
    balance: 2347.32,
    currency: 'USD'
  }
];

export const AVAILABLE_CURRENCIES = [
  { code: 'USD', symbol: '$', label: 'US Dollar ($)' },
  { code: 'EGP', symbol: 'EGP ', label: 'Egyptian Pound (EGP)' },
  { code: 'EUR', symbol: '€', label: 'Euro (€)' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£)' },
  { code: 'JPY', symbol: '¥', label: 'Japanese Yen (¥)' }
];
