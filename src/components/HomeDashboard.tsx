import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Sparkles, 
  ArrowUpRight, 
  ArrowDownLeft, 
  TrendingUp, 
  Coffee,
  Calendar,
  Layers,
  FileText,
  Clock,
  User,
  AlertCircle,
  Utensils, 
  Bus, 
  Receipt, 
  ShoppingBag, 
  Tv, 
  DollarSign, 
  HelpCircle,
  CheckCircle,
  Circle
} from 'lucide-react';
import { Transaction, Account, Streak, Report } from '../types';
import { DEFAULT_CATEGORIES } from '../data';

const CATEGORY_ICON_MAP: Record<string, React.ComponentType<any>> = {
  Utensils: Utensils,
  Bus: Bus,
  Receipt: Receipt,
  ShoppingBag: ShoppingBag,
  Tv: Tv,
  DollarSign: DollarSign,
  HelpCircle: HelpCircle
};

interface HomeDashboardProps {
  transactions: Transaction[];
  accounts: Account[];
  streak: Streak;
  activeCurrency: string;
  currencySymbol: string;
  onAddTxClick: () => void;
  onDeleteTx: (id: string) => void;
  onTransactionClick: (tx: Transaction) => void;
  onToggleComplete: (id: string) => void;
  onReportGenerated: (report: Report) => void;
  viewReportById: (report: Report) => void;
}

export default function HomeDashboard({
  transactions,
  accounts,
  streak,
  activeCurrency,
  currencySymbol,
  onAddTxClick,
  onDeleteTx,
  onTransactionClick,
  onToggleComplete,
  onReportGenerated,
  viewReportById
}: HomeDashboardProps) {
  // Month Selection state - default to current month/year
  const today = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(today.getMonth());
  const [selectedYear, setSelectedYear] = useState<number>(today.getFullYear());
  const [isGeneratingReport, setIsGeneratingReport] = useState<boolean>(false);
  const [reportError, setReportError] = useState<string | null>(null);

  // Generate simple horizontal list of months (last 3, current, and next 2)
  const getMonthsList = () => {
    const months = [];
    for (let i = -3; i <= 2; i++) {
      const d = new Date();
      d.setMonth(today.getMonth() + i);
      months.push({
        num: d.getMonth(),
        year: d.getFullYear(),
        label: d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()
      });
    }
    return months;
  };

  const monthsList = getMonthsList();

  // Filter transactions based on selection and calculate totals
  const filteredTransactions = transactions.filter(t => {
    const d = new Date(t.date);
    return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
  });

  const totalIncome = filteredTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = filteredTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const netBalance = totalIncome - totalExpense;

  const handleGenerateAiReport = async () => {
    setIsGeneratingReport(true);
    setReportError(null);
    try {
      const response = await fetch('/api/reports/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactions: transactions, // Pass overall transactions for comprehensive habits
          activeCurrency: currencySymbol,
          username: localStorage.getItem('payflow_username') || 'Alex'
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Server returned an error.');
      }

      onReportGenerated(data);
    } catch (err: any) {
      console.error(err);
      setReportError(err.message || 'Unable to contact our AI Advisor. Make sure GEMINI_API_KEY is configured.');
    } finally {
      setIsGeneratingReport(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Mini App Info Bar / Streak Banner */}
      <div className="flex items-center justify-between">
        <div>
          <span className="font-display text-xs font-semibold uppercase tracking-widest text-[#fb7185] bg-[#fb7185]/10 px-3 py-1 rounded-full border border-[#fb7185]/15">
            🔥 {streak.count} DAY STREAK
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-[#a1a1aa]">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Offline Sync Ready
        </div>
      </div>

      {/* Hero Balanced view */}
      <div className="rounded-2xl border border-[#2a2a36] bg-[#13131d] p-6 text-center shadow-lg relative overflow-hidden">
        {/* Decorative backdrop mesh */}
        <div className="absolute inset-0 bg-gradient-to-tr from-[#7931dd]/5 to-transparent pointer-events-none" />

        <span className="font-sans text-xs font-medium uppercase tracking-widest text-[#a1a1aa]">
          {new Date(selectedYear, selectedMonth).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })} Balance
        </span>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-white md:text-5xl">
          {netBalance < 0 ? '-' : ''}{currencySymbol}{Math.abs(netBalance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </h1>

        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#2a2a36] pt-6">
          <div className="flex flex-col items-center">
            <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-[#1fd76d]/10 text-[#1fd76d]">
              <ArrowDownLeft size={16} />
            </div>
            <span className="text-xs text-[#a1a1aa]">Inflow</span>
            <span className="font-display text-base font-bold text-[#1fd76d] mt-1">
              +{currencySymbol}{totalIncome.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          <div className="flex flex-col items-center">
            <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-[#f87171]/10 text-[#f87171]">
              <ArrowUpRight size={16} />
            </div>
            <span className="text-xs text-[#a1a1aa]">Outflow</span>
            <span className="font-display text-base font-bold text-[#f87171] mt-1">
              -{currencySymbol}{totalExpense.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>

      {/* Horizontal Month Scrollable Switchers */}
      <div className="overflow-x-auto pb-1 -mx-4 px-4 scrollbar-none">
        <div className="flex gap-2">
          {monthsList.map((m, i) => {
            const isSelected = m.num === selectedMonth && m.year === selectedYear;
            return (
              <button
                key={`${m.num}-${m.year}-${i}`}
                type="button"
                onClick={() => {
                  setSelectedMonth(m.num);
                  setSelectedYear(m.year);
                }}
                className={`rounded-full px-5 py-2 text-xs font-bold font-display whitespace-nowrap transition-all border ${
                  isSelected
                    ? 'bg-[#7931dd]/15 border-[#7931dd] text-[#7931dd]'
                    : 'bg-[#13131d] border-[#2a2a36] text-[#a1a1aa] hover:border-[#3a3a48]'
                }`}
              >
                {m.label} '{String(m.year).substring(2)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Transaction timeline header */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-white">Recent Transactions</h2>
          <span className="text-xs font-medium text-[#a1a1aa]">
            {filteredTransactions.length} logs
          </span>
        </div>

        {/* List items representation */}
        {filteredTransactions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#2a2a36] py-12 text-center bg-[#13131d]/30">
            <Layers className="mx-auto mb-3 text-[#71717a]" size={36} />
            <p className="font-sans text-sm text-[#e4e4e7] font-semibold">Clean slate this month</p>
            <p className="font-sans text-xs text-[#71717a] mt-1 px-4">There are no documented inflow or outflow events logged yet.</p>
            <button
              onClick={onAddTxClick}
              className="mt-4 rounded-xl bg-[#1e1e28] border border-[#2a2a36] px-5 py-2 font-display text-xs font-semibold text-white hover:border-[#3a3a48]"
            >
              Add First Transaction
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredTransactions.map(t => {
              const dateStr = new Date(t.date).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric'
              });

              // Find matching category icon and color from stored custom categories or falls back to defaults
              const localCategoriesStr = localStorage.getItem('payflow_custom_categories');
              const categoriesToSearch = localCategoriesStr ? JSON.parse(localCategoriesStr) : DEFAULT_CATEGORIES;

              const matchedCat = categoriesToSearch.find(
                (c: any) => c.name.toLowerCase() === t.category.toLowerCase() || t.category.toLowerCase().includes(c.name.toLowerCase())
              );
              const iconName = matchedCat ? matchedCat.icon : 'HelpCircle';
              const iconColor = matchedCat ? matchedCat.color : (t.type === 'income' ? '#1fd76d' : '#f87171');
              const IconComponent = CATEGORY_ICON_MAP[iconName] || HelpCircle;

              return (
                <div
                  key={t.id}
                  onClick={() => onTransactionClick(t)}
                  className="flex items-center justify-between rounded-xl border border-[#2a2a36] bg-[#13131d] p-3.5 hover:border-[#3a3a48] transition-all cursor-pointer active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3">
                    <div 
                      className="flex h-10 w-10 items-center justify-center rounded-xl font-display text-xs font-bold leading-none animate-fade-in"
                      style={{
                        backgroundColor: `${iconColor}1a`, // 10% opacity tint
                        color: iconColor
                      }}
                    >
                      <IconComponent size={18} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-sans text-sm font-semibold text-[#e4e4e7] trim-text max-w-[150px] md:max-w-[200px]">
                          {t.name}
                        </h4>
                        {!t.completed && (
                          <span className="text-[9px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/15 rounded px-1.5 py-0.5">
                            Pending
                          </span>
                        )}
                      </div>
                      <p className="text-sans text-xs text-[#a1a1aa] mt-0.5">
                        {t.category} • {dateStr}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className={`font-display text-sm font-bold ${
                        t.type === 'income' ? 'text-[#1fd76d]' : 'text-white'
                      } ${!t.completed ? 'opacity-70 line-through decoration-amber-500/30' : ''}`}>
                        {t.type === 'income' ? '+' : '-'}{currencySymbol}{t.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                      {t.isRecurring && (
                        <p className="text-sans text-[10px] text-[#7931dd] font-medium uppercase tracking-wider mt-0.5">
                          {t.recurringInterval}
                        </p>
                      )}
                    </div>
                    <div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation(); // Prevent opening editing screen
                          onToggleComplete(t.id);
                        }}
                        className={`rounded-lg p-2 transition-all ${
                          t.completed 
                            ? 'text-emerald-500 hover:text-emerald-400' 
                            : 'text-[#71717a] hover:text-amber-500'
                        }`}
                        title={t.completed ? 'Mark uncompleted' : 'Mark completed'}
                      >
                        {t.completed ? (
                          <CheckCircle size={18} className="fill-emerald-500/10" />
                        ) : (
                          <Circle size={18} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
