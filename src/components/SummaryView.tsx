import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  TrendingDown, 
  TrendingUp, 
  Layers, 
  ChevronRight, 
  ChevronDown, 
  Tag, 
  ArrowRight,
  TrendingUp as TrendUpIcon,
  HelpCircle,
  Utensils, 
  Bus, 
  Receipt, 
  ShoppingBag, 
  Tv, 
  DollarSign
} from 'lucide-react';
import { Transaction, Category } from '../types';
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

interface SummaryViewProps {
  transactions: Transaction[];
  currencySymbol: string;
}

export default function SummaryView({ transactions, currencySymbol }: SummaryViewProps) {
  // Toggle: Expense (outflow) summary and Income (inflow) summary
  const [activeType, setActiveType] = useState<'expense' | 'income'>('expense');
  const [selectedCategoryName, setSelectedCategoryName] = useState<string | null>(null);

  // Month-Year quick slider state matching HomeDashboard months
  const today = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(today.getMonth());
  const [selectedYear, setSelectedYear] = useState<number>(today.getFullYear());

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

  // Load custom categories from localCache if available to fetch matching Colors & Icons
  const customCategories = useMemo(() => {
    const local = localStorage.getItem('payflow_custom_categories');
    return local ? JSON.parse(local) : DEFAULT_CATEGORIES;
  }, []);

  // Filter transactions based on selection
  const filteredTxs = useMemo(() => {
    return transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
    });
  }, [transactions, selectedMonth, selectedYear]);

  // Aggregate stats by categories
  const stats = useMemo(() => {
    const matchedTxs = filteredTxs.filter(t => t.type === activeType);
    const totalsByCategory: Record<string, { amount: number; logs: Transaction[]; subStats: Record<string, number> }> = {};

    let totalSum = 0;

    matchedTxs.forEach(t => {
      totalSum += t.amount;
      if (!totalsByCategory[t.category]) {
        totalsByCategory[t.category] = { amount: 0, logs: [], subStats: {} };
      }
      totalsByCategory[t.category].amount += t.amount;
      totalsByCategory[t.category].logs.push(t);

      if (t.subCategory) {
        totalsByCategory[t.category].subStats[t.subCategory] = (totalsByCategory[t.category].subStats[t.subCategory] || 0) + t.amount;
      }
    });

    const categoryList = Object.entries(totalsByCategory).map(([catName, data]) => {
      // Find category config
      const config = customCategories.find((c: Category) => c.name.toLowerCase() === catName.toLowerCase());
      const color = config?.color || (activeType === 'income' ? '#10b981' : '#f87171');
      const icon = config?.icon || 'HelpCircle';

      return {
        name: catName,
        amount: data.amount,
        percentage: totalSum > 0 ? (data.amount / totalSum) * 100 : 0,
        color,
        icon,
        logs: data.logs,
        subStats: Object.entries(data.subStats).map(([subName, subAmt]) => ({
          name: subName,
          amount: subAmt,
          percentage: data.amount > 0 ? (subAmt / data.amount) * 100 : 0
        })).sort((a, b) => b.amount - a.amount)
      };
    }).sort((a, b) => b.amount - a.amount);

    return {
      total: totalSum,
      categories: categoryList
    };
  }, [filteredTxs, activeType, customCategories]);

  // Generate radial svg paths values for absolute visual donut representation
  const donutSegments = useMemo(() => {
    let accumulatedAngle = 0;
    const radius = 50;
    const strokeWidth = 10;
    const circumference = 2 * Math.PI * radius;

    return stats.categories.map(cat => {
      const angle = (cat.percentage / 100) * 360;
      const strokeDasharray = `${(cat.percentage / 100) * circumference} ${circumference}`;
      const strokeDashoffset = -((accumulatedAngle / 360) * circumference);
      accumulatedAngle += angle;

      return {
        ...cat,
        strokeDasharray,
        strokeDashoffset
      };
    });
  }, [stats]);

  const activeCategoryDetail = stats.categories.find(c => c.name === selectedCategoryName);

  return (
    <div className="space-y-6">
      {/* Dynamic Type Toggle (Expense vs Income flow indicators) */}
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#13131d] p-1 border border-[#2a2a36]">
        <button
          type="button"
          onClick={() => {
            setActiveType('expense');
            setSelectedCategoryName(null);
          }}
          className={`flex items-center justify-center gap-2 rounded-lg py-3 font-display text-sm font-semibold transition-all ${
            activeType === 'expense'
              ? 'bg-[#1e1e28] text-[#f87171] border border-[#2a2a36]'
              : 'text-[#a1a1aa] hover:text-white'
          }`}
        >
          <TrendingDown size={16} />
          Expense
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveType('income');
            setSelectedCategoryName(null);
          }}
          className={`flex items-center justify-center gap-2 rounded-lg py-3 font-display text-sm font-semibold transition-all ${
            activeType === 'income'
              ? 'bg-[#1e1e28] text-[#1fd76d] border border-[#2a2a36]'
              : 'text-[#a1a1aa] hover:text-white'
          }`}
        >
          <TrendingUp size={16} />
          Income
        </button>
      </div>

      {/* Horizontal Month Scrollable Swiper */}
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
                  setSelectedCategoryName(null);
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

      {/* Core Flow Chart Graphics: Custom Donut representation */}
      <div className="rounded-2xl border border-[#2a2a36] bg-[#13131d] p-6 flex flex-col items-center justify-center relative overflow-hidden shadow-lg">
        {/* Subtle dynamic ambient behind glow matches type */}
        <div 
          className="absolute h-36 w-36 rounded-full blur-[80px] -z-10 pointer-events-none opacity-20"
          style={{ backgroundColor: activeType === 'income' ? '#1fd76d' : '#f87171' }}
        />

        {stats.total === 0 ? (
          <div className="py-8 text-center">
            <Layers className="mx-auto mb-2 text-[#71717a]" size={36} />
            <p className="font-sans text-xs text-[#a1a1aa]">No outflow or inflow logged during this cycle.</p>
          </div>
        ) : (
          <div className="flex flex-col items-center w-full">
            {/* SVG Donut circle */}
            <div className="relative w-44 h-44 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                {/* Background Track circle */}
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="transparent"
                  stroke="#1c1c28"
                  strokeWidth="8"
                />
                
                {donutSegments.map((seg, idx) => (
                  <motion.circle
                    key={`${seg.name}-${idx}`}
                    cx="60"
                    cy="60"
                    r="50"
                    fill="transparent"
                    stroke={seg.color}
                    strokeWidth="10"
                    strokeDasharray={seg.strokeDasharray}
                    strokeDashoffset={seg.strokeDashoffset}
                    strokeLinecap="round"
                    initial={{ strokeDashoffset: 0 }}
                    animate={{ strokeDashoffset: seg.strokeDashoffset }}
                    transition={{ duration: 0.85, ease: 'easeOut' }}
                    className="cursor-pointer transition-all hover:stroke-[12px] origin-center"
                    onClick={() => setSelectedCategoryName(selectedCategoryName === seg.name ? null : seg.name)}
                  />
                ))}
              </svg>

              {/* Inside center absolute label totals */}
              <div className="absolute flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="font-sans text-[10px] font-semibold text-[#a1a1aa] uppercase tracking-wider">
                  Total {activeType === 'expense' ? 'Spend' : 'Inflow'}
                </span>
                <span className="font-display text-lg font-extrabold text-white mt-0.5">
                  {currencySymbol}{stats.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="font-sans text-[10px] text-[#7931dd] font-semibold tracking-wide">
                  {stats.categories.length} Accounts
                </span>
              </div>
            </div>

            {/* Micro visual legends */}
            <div className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-2 max-w-xs">
              {stats.categories.slice(0, 4).map(cat => (
                <div 
                  key={cat.name} 
                  className="flex items-center gap-1.5 cursor-pointer hover:opacity-80"
                  onClick={() => setSelectedCategoryName(selectedCategoryName === cat.name ? null : cat.name)}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }} />
                  <span className="font-sans text-[10px] font-medium text-[#e4e4e7]">
                    {cat.name} ({cat.percentage.toFixed(0)}%)
                  </span>
                </div>
              ))}
              {stats.categories.length > 4 && (
                <span className="font-sans text-[10px] text-[#71717a] font-medium self-center">
                  +{stats.categories.length - 4} more
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Categories Horizontal Flow Progress bars */}
      <div className="space-y-3">
        <h3 className="font-display text-sm font-bold text-white tracking-wide">Category Breakdown</h3>

        {stats.categories.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#2a2a36] py-10 text-center bg-[#13131d]/20">
            <p className="font-sans text-xs text-[#71717a]">Select another month or log events to analyze records.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {stats.categories.map(cat => {
              const IconComponent = CATEGORY_ICON_MAP[cat.icon] || HelpCircle;
              const isSelected = selectedCategoryName === cat.name;

              return (
                <div 
                  key={cat.name}
                  className="rounded-xl border border-[#2a2a36] bg-[#13131d] p-3.5 transition-all hover:border-[#3a3a48]"
                >
                  <div 
                    className="flex items-center justify-between cursor-pointer"
                    onClick={() => setSelectedCategoryName(isSelected ? null : cat.name)}
                  >
                    <div className="flex items-center gap-3">
                      <div 
                        className="flex h-9 w-9 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: `${cat.color}1a`,
                          color: cat.color
                        }}
                      >
                        <IconComponent size={16} />
                      </div>
                      <div>
                        <h4 className="font-sans text-xs font-bold text-[#e4e4e7]">{cat.name}</h4>
                        <span className="font-sans text-[10px] text-[#a1a1aa]" style={{ color: cat.color }}>
                          {cat.percentage.toFixed(1)}% of total
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-display text-xs font-bold text-white">
                        {currencySymbol}{cat.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                      {isSelected ? (
                        <ChevronDown size={14} className="text-[#a1a1aa]" />
                      ) : (
                        <ChevronRight size={14} className="text-[#a1a1aa]" />
                      )}
                    </div>
                  </div>

                  {/* Horizontal visual colored progress track */}
                  <div className="mt-3.5 h-1.5 w-full rounded-full bg-[#1e1e28] overflow-hidden">
                    <motion.div 
                      className="h-full rounded-full"
                      style={{ backgroundColor: cat.color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${cat.percentage}%` }}
                      transition={{ duration: 0.6, ease: 'easeOut' }}
                    />
                  </div>

                  {/* Collaborative Expandable nested sub-categories and logs detailed info */}
                  <AnimatePresence>
                    {isSelected && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden mt-3 pt-3 border-t border-[#2a2a36]/50 space-y-3"
                      >
                        {/* Subcategories list */}
                        {cat.subStats.length > 0 && (
                          <div className="space-y-1.5">
                            <span className="font-sans text-[9px] font-bold text-[#a1a1aa] uppercase tracking-widest block">
                              Subcategories Index
                            </span>
                            <div className="grid grid-cols-2 gap-2">
                              {cat.subStats.map(sub => (
                                <div key={sub.name} className="bg-[#151521] rounded-lg p-2 border border-[#2a2a36] flex items-center justify-between">
                                  <span className="font-sans text-[11px] text-[#e4e4e7] truncate">{sub.name}</span>
                                  <span className="font-display text-[11px] font-bold text-white">
                                    {currencySymbol}{sub.amount.toFixed(2)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Recent Transactions in this category */}
                        <div className="space-y-1.5">
                          <span className="font-sans text-[9px] font-bold text-[#a1a1aa] uppercase tracking-widest block">
                            Recent transactions logs
                          </span>
                          <div className="space-y-1.5">
                            {cat.logs.slice(0, 3).map(log => {
                              const itemDate = new Date(log.date).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric'
                              });
                              return (
                                <div key={log.id} className="flex items-center justify-between text-xs py-1 text-[#a1a1aa]">
                                  <div className="truncate max-w-[150px]">
                                    <p className="font-sans font-medium text-white truncate">{log.name}</p>
                                    <span className="text-[10px] text-[#71717a]">{itemDate} {log.subCategory ? `• ${log.subCategory}` : ''}</span>
                                  </div>
                                  <span className="font-display font-semibold text-white">
                                    {currencySymbol}{log.amount.toFixed(2)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Financial health advisory block info matching high contrast aesthetics */}
      <div className="rounded-xl border border-[#2a2a36] bg-[#1c1c28]/40 p-4 flex gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#7931dd]/10 text-[#7931dd]">
          <TrendUpIcon size={14} />
        </div>
        <div>
          <h4 className="font-sans text-xs font-bold text-white">Distribution Summary</h4>
          <p className="font-sans text-xs text-[#a1a1aa] mt-0.5 leading-relaxed">
            {stats.categories.length > 0 ? (
              <>Your highest contribution is on <span className="text-white font-semibold">{stats.categories[0].name}</span>, representing <span className="font-bold underline" style={{ color: stats.categories[0].color }}>{stats.categories[0].percentage.toFixed(0)}%</span> of total {activeType === 'expense' ? 'outflow' : 'income'} logged.</>
            ) : (
              'Document inflows and outflows each week to populate custom visual ratios.'
            )}
          </p>
        </div>
      </div>

    </div>
  );
}
