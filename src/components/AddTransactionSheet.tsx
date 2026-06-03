import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Utensils, 
  Bus, 
  Receipt, 
  ShoppingBag, 
  Tv, 
  DollarSign, 
  Heart, 
  HelpCircle,
  Clock, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownLeft,
  Calendar,
  Sparkles,
  ChevronLeft
} from 'lucide-react';
import { Transaction, Account, TransactionType, RecurringInterval, Category } from '../types';
import { DEFAULT_CATEGORIES } from '../data';

interface AddTransactionSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  accounts: Account[];
  activeCurrency: string;
}

const CATEGORY_ICON_MAP: Record<string, React.ComponentType<any>> = {
  Utensils: Utensils,
  Bus: Bus,
  Receipt: Receipt,
  ShoppingBag: ShoppingBag,
  Tv: Tv,
  DollarSign: DollarSign,
  HelpCircle: HelpCircle
};

const PALETTE_COLORS = [
  '#f97316', // Orange
  '#3b82f6', // Blue
  '#ec4899', // Pink
  '#eab308', // Yellow
  '#a855f7', // Purple
  '#10b981', // Green
  '#fb7185', // Coral
  '#d946ef'  // Magenta
];

export default function AddTransactionSheet({
  isOpen,
  onClose,
  onSave,
  accounts,
  activeCurrency
}: AddTransactionSheetProps) {
  // Category state (loaded from cache so dynamic Categories persist)
  const [customCategories, setCustomCategories] = useState<Category[]>(() => {
    const local = localStorage.getItem('payflow_custom_categories');
    return local ? JSON.parse(local) : DEFAULT_CATEGORIES;
  });

  // Save to cache on change
  useEffect(() => {
    localStorage.setItem('payflow_custom_categories', JSON.stringify(customCategories));
  }, [customCategories]);

  // Main Form fields states
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState<string>('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('cat_food');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [accountId, setAccountId] = useState<string>(accounts[0]?.id || 'acc_card');
  const [isRecurring, setIsRecurring] = useState<boolean>(false);
  const [recurringInterval, setRecurringInterval] = useState<RecurringInterval>('monthly');
  const [note, setNote] = useState<string>('');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);

  // Recurring end conditions
  const [recurringEndType, setRecurringEndType] = useState<'never' | 'date' | 'count'>('never');
  const [recurringEndDate, setRecurringEndDate] = useState<string>('');
  const [recurringEndCount, setRecurringEndCount] = useState<string>('12');

  // "Others" inline page states
  const [isCreatingCustomCat, setIsCreatingCustomCat] = useState<boolean>(false);
  const [newCatName, setNewCatName] = useState<string>('');
  const [newCatColor, setNewCatColor] = useState<string>('#f97316');
  const [newCatSub, setNewCatSub] = useState<string>('');
  const [newCatType, setNewCatType] = useState<'expense' | 'income'>('expense');

  // Inline custom sub-category states and handler
  const [isAddingCustomSub, setIsAddingCustomSub] = useState<boolean>(false);
  const [newSubValue, setNewSubValue] = useState<string>('');

  // Keep selected category ID synced when we swap Transaction Type, so we don't end up matching a filtered-out category
  useEffect(() => {
    const matched = customCategories.filter(cat => cat.type === type || cat.type === 'both');
    if (matched.length > 0 && !matched.some(c => c.id === selectedCategoryId)) {
      setSelectedCategoryId(matched[0].id);
      setSelectedSubCategory('');
    }
  }, [type, customCategories, selectedCategoryId]);

  const selectedCategory = customCategories.find(c => c.id === selectedCategoryId);

  const handleAddNewSubCategory = () => {
    if (!newSubValue.trim() || !selectedCategory) return;
    const trimmed = newSubValue.trim();
    
    // Append to subCategories if it doesn't already exist
    if (!selectedCategory.subCategories.includes(trimmed)) {
      const updatedCategories = customCategories.map(cat => {
        if (cat.id === selectedCategoryId) {
          return {
            ...cat,
            subCategories: [...cat.subCategories, trimmed]
          };
        }
        return cat;
      });
      setCustomCategories(updatedCategories);
    }
    
    setSelectedSubCategory(trimmed);
    setNewSubValue('');
    setIsAddingCustomSub(false);
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val === '' || /^\d*\.?\d{0,2}$/.test(val)) {
      setAmount(val);
    }
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) {
      alert('Please fill out custom category name.');
      return;
    }

    const uniqueId = `cat_custom_${Date.now()}`;
    const newCategory: Category = {
      id: uniqueId,
      name: newCatName.trim(),
      icon: 'HelpCircle',
      subCategories: newCatSub.trim() ? [newCatSub.trim()] : [],
      color: newCatColor,
      type: newCatType
    };

    const updatedList = [...customCategories, newCategory];
    setCustomCategories(updatedList);
    
    // Automatically select the new category and go back
    setSelectedCategoryId(uniqueId);
    setSelectedSubCategory(newCatSub.trim() || '');
    
    // Reset category fields
    setNewCatName('');
    setNewCatSub('');
    setIsCreatingCustomCat(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      alert('Please enter a valid amount.');
      return;
    }
    if (!name.trim()) {
      alert('Please enter a transaction description name.');
      return;
    }

    onSave({
      amount: parsedAmount,
      type,
      category: selectedCategory?.name || 'Other',
      subCategory: selectedSubCategory || undefined,
      name: name.trim(),
      date: new Date(date).toISOString(),
      isRecurring,
      recurringInterval: isRecurring ? recurringInterval : undefined,
      recurringEndType: isRecurring ? recurringEndType : undefined,
      recurringEndDate: (isRecurring && recurringEndType === 'date') ? new Date(recurringEndDate).toISOString() : undefined,
      recurringEndCount: (isRecurring && recurringEndType === 'count') ? parseInt(recurringEndCount) : undefined,
      note: note.trim() || undefined,
      currency: activeCurrency,
      accountId
    });

    // Reset Form
    setAmount('');
    setName('');
    setSelectedSubCategory('');
    setNote('');
    setIsRecurring(false);
    setRecurringEndType('never');
    onClose();
  };

  // Separating: show expense vs income categories
  const filteredCategories = customCategories.filter(cat => cat.type === type || cat.type === 'both');

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop Blur Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-[#111118]/60 backdrop-blur-md"
          />

          {/* Slide-up Container Frame */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 22, stiffness: 180 }}
            className="fixed inset-x-0 bottom-0 z-50 max-h-[92vh] overflow-y-auto rounded-t-3xl border-t border-[#2a2a36] bg-[#151521] p-6 shadow-modal md:mx-auto md:max-w-md"
          >
            {/* Grab Handle accent bar */}
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[#2a2a36]" />

            <AnimatePresence mode="wait">
              {isCreatingCustomCat ? (
                /* INLINE PAGE: CREATE NEW CATEGORY */
                <motion.div
                  key="create-cat-page"
                  initial={{ x: 50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: -50, opacity: 0 }}
                  className="space-y-5"
                >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setIsCreatingCustomCat(false)}
                      className="flex items-center gap-1 text-xs font-bold text-[#7931dd] hover:text-[#6366f1]"
                    >
                      <ChevronLeft size={16} />
                      Back
                    </button>
                    <h2 className="font-display text-base font-bold text-white">Create Category</h2>
                    <span className="w-12" />
                  </div>

                  <form onSubmit={handleCreateCategory} className="space-y-4">
                    {/* Category Name */}
                    <div>
                      <label className="mb-1.5 block font-sans text-xs font-semibold uppercase tracking-wider text-[#a1a1aa]">
                        Category Name
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Gym membership, Subscriptions..."
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        className="w-full rounded-xl bg-[#13131d] border border-[#2a2a36] p-3 text-sm text-[#e4e4e7] placeholder-[#71717a] outline-none focus:border-[#7931dd]"
                      />
                    </div>

                    {/* Category Type */}
                    <div>
                      <label className="mb-1.5 block font-sans text-xs font-semibold uppercase tracking-wider text-[#a1a1aa]">
                        Apply to type
                      </label>
                      <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#13131d] p-1 border border-[#2a2a36]">
                        <button
                          type="button"
                          onClick={() => setNewCatType('expense')}
                          className={`rounded-lg py-2 font-display text-xs font-semibold transition-all ${
                            newCatType === 'expense'
                              ? 'bg-[#1e1e28] text-[#f87171] border border-[#2a2a36]'
                              : 'text-[#a1a1aa] hover:text-white'
                          }`}
                        >
                          Expense Category
                        </button>
                        <button
                          type="button"
                          onClick={() => setNewCatType('income')}
                          className={`rounded-lg py-2 font-display text-xs font-semibold transition-all ${
                            newCatType === 'income'
                              ? 'bg-[#1e1e28] text-[#1fd76d] border border-[#2a2a36]'
                              : 'text-[#a1a1aa] hover:text-white'
                          }`}
                        >
                          Income Category
                        </button>
                      </div>
                    </div>

                    {/* Category Colors circular chips selection */}
                    <div>
                      <label className="mb-2 block font-sans text-xs font-semibold uppercase tracking-wider text-[#a1a1aa]">
                        Select Category Color
                      </label>
                      <div className="flex flex-wrap gap-2.5">
                        {PALETTE_COLORS.map(colorCode => {
                          const isSelected = newCatColor === colorCode;
                          return (
                            <button
                              key={colorCode}
                              type="button"
                              onClick={() => setNewCatColor(colorCode)}
                              className="h-8 w-8 rounded-full border-2 transition-all flex items-center justify-center relative hover:scale-105"
                              style={{ 
                                backgroundColor: colorCode,
                                borderColor: isSelected ? '#ffffff' : 'transparent',
                                boxShadow: isSelected ? `0 0 12px ${colorCode}` : 'none'
                              }}
                            />
                          );
                        })}
                      </div>
                    </div>

                    {/* Optional Primary Sub-Category */}
                    <div>
                      <label className="mb-1.5 block font-sans text-xs font-semibold uppercase tracking-wider text-[#a1a1aa]">
                        Initial Sub-Category (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Card, Cache, Membership..."
                        value={newCatSub}
                        onChange={(e) => setNewCatSub(e.target.value)}
                        className="w-full rounded-xl bg-[#13131d] border border-[#2a2a36] p-3 text-sm text-[#e4e4e7] placeholder-[#71717a] outline-none focus:border-[#7931dd]"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full rounded-xl bg-[#7931dd] py-3.5 text-center font-display text-sm font-bold text-white shadow-cta hover:bg-[#6366f1]"
                    >
                      Create Category
                    </button>
                  </form>
                </motion.div>
              ) : (
                /* INLINE PAGE: CORE TRANSACTION FORM */
                <motion.div
                  key="transaction-log-page"
                  initial={{ x: -50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: 50, opacity: 0 }}
                >
                  <div className="mb-6 flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold tracking-tight text-white">New Transaction</h2>
                    <button
                      type="button"
                      onClick={onClose}
                      className="rounded-full bg-[#13131d] p-2 text-[#a1a1aa] hover:bg-[#1e1e28] hover:text-white"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Type toggle switch (Income vs Expense) */}
                    <div>
                      <label className="mb-2 block font-sans text-xs font-semibold uppercase tracking-wider text-[#a1a1aa]">
                        Type
                      </label>
                      <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#13131d] p-1 border border-[#2a2a36]">
                        <button
                          type="button"
                          onClick={() => setType('expense')}
                          className={`flex items-center justify-center gap-2 rounded-lg py-3 font-display text-sm font-semibold transition-all ${
                            type === 'expense'
                              ? 'bg-[#1e1e28] text-[#f87171] border border-[#2a2a36]'
                              : 'text-[#a1a1aa] hover:text-white'
                          }`}
                        >
                          <ArrowDownLeft size={16} />
                          Expense
                        </button>
                        <button
                          type="button"
                          onClick={() => setType('income')}
                          className={`flex items-center justify-center gap-2 rounded-lg py-3 font-display text-sm font-semibold transition-all ${
                            type === 'income'
                              ? 'bg-[#1e1e28] text-[#1fd76d] border border-[#2a2a36]'
                              : 'text-[#a1a1aa] hover:text-white'
                          }`}
                        >
                          <ArrowUpRight size={16} />
                          Income
                        </button>
                      </div>
                    </div>

                    {/* Amount Display prefix */}
                    <div>
                      <label className="mb-1 block font-sans text-xs font-semibold uppercase tracking-wider text-[#a1a1aa]">
                        Amount ({activeCurrency})
                      </label>
                      <div className="relative flex items-center">
                        <span className="absolute left-4 font-display text-2xl font-bold text-white">
                          {activeCurrency}
                        </span>
                        <input
                          type="text"
                          required
                          value={amount}
                          onChange={handleAmountChange}
                          placeholder="0.00"
                          className="w-full rounded-xl bg-[#13131d] border border-[#2a2a36] py-4 pl-16 pr-4 text-left font-display text-3xl font-bold text-white placeholder-[#71717a] outline-none focus:border-[#7931dd] focus:ring-3 focus:ring-[#7931dd]/15 animate-fade-in"
                        />
                      </div>
                    </div>

                    {/* Name Input Text */}
                    <div>
                      <label className="mb-2 block font-sans text-xs font-semibold uppercase tracking-wider text-[#a1a1aa]">
                        Name
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Target grocery, Starbuck latté..."
                        className="w-full rounded-xl bg-[#13131d] border border-[#2a2a36] p-3 text-sm text-[#e4e4e7] placeholder-[#71717a] outline-none focus:border-[#7931dd] focus:ring-3 focus:ring-[#7931dd]/15"
                      />
                    </div>

                    {/* Account selection list matches DESIGN SYSTEM */}
                    <div>
                      <label className="mb-2 block font-sans text-xs font-semibold uppercase tracking-wider text-[#a1a1aa]">
                        Payment Account
                      </label>
                      <div className="relative">
                        <select
                          value={accountId}
                          onChange={(e) => setAccountId(e.target.value)}
                          className="w-full rounded-xl bg-[#13131d] border border-[#2a2a36] p-3 text-sm text-[#e4e4e7] outline-none focus:border-[#7931dd] focus:ring-3 focus:ring-[#7931dd]/15 appearance-none cursor-pointer"
                        >
                          {accounts.map(acc => (
                            <option 
                              key={acc.id} 
                              value={acc.id} 
                              className="bg-[#151521] text-[#e4e4e7] py-2.5"
                            >
                              {acc.name} ({activeCurrency})
                            </option>
                          ))}
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-[#a1a1aa]">
                          <ArrowDownLeft size={14} className="rotate-45" />
                        </div>
                      </div>
                    </div>

                    {/* General Category Chip selections with INDIVIDUAL COLORS (3) */}
                    <div>
                      <label className="mb-3 block font-sans text-xs font-semibold uppercase tracking-wider text-[#a1a1aa]">
                        Category
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {/* Selected separated Category list */}
                        {filteredCategories.map(cat => {
                          const IconComponent = CATEGORY_ICON_MAP[cat.icon] || HelpCircle;
                          const isSelected = selectedCategoryId === cat.id;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => {
                                setSelectedCategoryId(cat.id);
                                setSelectedSubCategory(''); // Reset sub on main change
                              }}
                              className="flex flex-col items-center justify-center rounded-xl p-3 border transition-all"
                              style={isSelected ? {
                                backgroundColor: `${cat.color}1e`, // Tint back color with 12% opacity (0x1e is ~12%)
                                borderColor: cat.color,
                                color: cat.color
                              } : {
                                backgroundColor: '#13131d',
                                borderColor: '#2a2a36',
                                color: '#a1a1aa'
                              }}
                            >
                              <IconComponent size={18} className="mb-1.5" />
                              <span className="font-sans text-[11px] font-medium leading-none truncate w-full text-center">
                                {cat.name}
                              </span>
                            </button>
                          );
                        })}

                        {/* "Others" Category Switch Chip option (b) */}
                        <button
                          type="button"
                          onClick={() => {
                            setNewCatType(type);
                            setIsCreatingCustomCat(true);
                          }}
                          className="flex flex-col items-center justify-center rounded-xl p-3 border border-dashed border-[#2a2a36] bg-[#111118] text-[#a1a1aa] hover:border-[#7931dd] hover:text-[#7931dd] transition-all"
                        >
                          <Sparkles size={18} className="mb-1.5" />
                          <span className="font-sans text-[11px] font-medium leading-none truncate">
                            Others
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Nested Subcategories Pills Row */}
                    {selectedCategory && (
                      <div>
                        <label className="mb-2 block font-sans text-xs font-semibold uppercase tracking-wider text-[#a1a1aa]">
                          Sub-category (Optional)
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {selectedCategory.subCategories.map(subName => {
                            const isSelected = selectedSubCategory === subName;
                            return (
                              <button
                                key={subName}
                                type="button"
                                onClick={() => setSelectedSubCategory(isSelected ? '' : subName)}
                                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all border ${
                                  isSelected
                                    ? 'bg-[#7931dd] border-[#7931dd] text-white'
                                    : 'bg-[#13131d] border-[#2a2a36] text-[#a1a1aa] hover:border-[#3a3a48]'
                                }`}
                              >
                                {subName}
                              </button>
                            );
                          })}

                          {/* Dynamic Custom Subcategory Button */}
                          {!isAddingCustomSub && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsAddingCustomSub(true);
                                setNewSubValue('');
                              }}
                              className="rounded-full px-3 py-1.5 text-xs font-medium border border-dashed border-[#2a2a36] bg-[#111118] text-[#a1a1aa] hover:border-[#7931dd] hover:text-[#7931dd] transition-all"
                            >
                              + Others
                            </button>
                          )}
                        </div>

                        {/* Inline Custom Subcategory Input form */}
                        {isAddingCustomSub && (
                          <div className="mt-3 flex items-center gap-2 animate-fade-in">
                            <input
                              type="text"
                              required
                              value={newSubValue}
                              onChange={(e) => setNewSubValue(e.target.value)}
                              placeholder="e.g. Snack, Train, Internet..."
                              className="flex-1 rounded-xl bg-[#13131d] border border-[#2a2a36] p-2.5 text-xs text-[#e4e4e7] placeholder-[#71717a] outline-none focus:border-[#7931dd]"
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddNewSubCategory();
                                }
                              }}
                            />
                            <button
                              type="button"
                              onClick={handleAddNewSubCategory}
                              className="rounded-lg bg-[#7931dd] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#6366f1] transition-all"
                            >
                              Add
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIsAddingCustomSub(false);
                                setNewSubValue('');
                              }}
                              className="rounded-lg bg-[#2a2a36] px-3.5 py-2 text-xs font-semibold text-[#a1a1aa] hover:text-white transition-all"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Transaction date customized matching Design System (6) */}
                    <div>
                      <label className="mb-2 block font-sans text-xs font-semibold uppercase tracking-wider text-[#a1a1aa]">
                        Date
                      </label>
                      <div className="relative">
                        <Calendar className="absolute left-3.5 top-3.5 text-white pointer-events-none" size={16} />
                        <input
                          type="date"
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className="w-full rounded-xl bg-[#13131d] border border-[#2a2a36] py-3.5 pl-11 pr-4 text-sm text-[white] outline-none focus:border-[#7931dd] focus:ring-3 focus:ring-[#7931dd]/15"
                        />
                      </div>
                    </div>

                    {/* Recurring Switch options & Recurring Ends section (7) */}
                    <div className="rounded-xl border border-[#2a2a36] bg-[#13131d] p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                          <span className="font-sans text-sm font-semibold text-white">Recurring billing & income</span>
                          <span className="font-sans text-xs text-[#a1a1aa]">Automatically repeat transaction</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsRecurring(!isRecurring)}
                          className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out whitespace-nowrap ${
                            isRecurring ? 'bg-[#7931dd]' : 'bg-[#2a2a36]'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              isRecurring ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      {isRecurring && (
                        <div className="border-t border-[#2a2a36] pt-4 space-y-4">
                          {/* Repeat interval */}
                          <div>
                            <label className="mb-2 block font-sans text-xs font-semibold uppercase tracking-wider text-[#a1a1aa]">
                              Repeat Interval
                            </label>
                            <div className="grid grid-cols-4 gap-1.5 rounded-lg bg-[#151521] p-1 border border-[#2a2a36]">
                              {(['daily', 'weekly', 'monthly', 'yearly'] as RecurringInterval[]).map(val => (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() => setRecurringInterval(val)}
                                  className={`rounded-md py-1.5 font-display text-xs font-semibold capitalize transition-all ${
                                    recurringInterval === val
                                      ? 'bg-[#1e1e28] text-[#7931dd] border border-[#2a2a36]'
                                      : 'text-[#a1a1aa] hover:text-white'
                                  }`}
                                >
                                  {val}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* RECURRING END CONDITIONS */}
                          <div className="space-y-2">
                            <label className="block font-sans text-xs font-semibold uppercase tracking-wider text-[#a1a1aa]">
                              Ends Conditions
                            </label>
                            <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#151521] p-1 border border-[#2a2a36]">
                              <button
                                type="button"
                                onClick={() => setRecurringEndType('never')}
                                className={`rounded-md py-1.5 font-sans text-xs font-bold transition-all ${
                                  recurringEndType === 'never'
                                    ? 'bg-[#1e1e28] text-[#7931dd] border border-[#2a2a36]'
                                    : 'text-[#a1a1aa] hover:text-white'
                                }`}
                              >
                                No End
                              </button>
                              <button
                                type="button"
                                onClick={() => setRecurringEndType('date')}
                                className={`rounded-md py-1.5 font-sans text-xs font-bold transition-all ${
                                  recurringEndType === 'date'
                                    ? 'bg-[#1e1e28] text-[#7931dd] border border-[#2a2a36]'
                                    : 'text-[#a1a1aa] hover:text-white'
                                }`}
                              >
                                On Date
                              </button>
                              <button
                                type="button"
                                onClick={() => setRecurringEndType('count')}
                                className={`rounded-md py-1.5 font-sans text-xs font-bold transition-all ${
                                  recurringEndType === 'count'
                                    ? 'bg-[#1e1e28] text-[#7931dd] border border-[#2a2a36]'
                                    : 'text-[#a1a1aa] hover:text-white'
                                }`}
                              >
                                After cycles
                              </button>
                            </div>

                            {/* Conditional end-inputs */}
                            {recurringEndType === 'date' && (
                              <div className="relative mt-2">
                                <Calendar className="absolute left-3 top-3.5 text-white" size={14} />
                                <input
                                  type="date"
                                  required
                                  value={recurringEndDate}
                                  onChange={(e) => setRecurringEndDate(e.target.value)}
                                  className="w-full rounded-lg bg-[#151521] border border-[#2a2a36] py-2.5 pl-10 pr-4 text-xs text-white outline-none focus:border-[#7931dd]"
                                />
                              </div>
                            )}

                            {recurringEndType === 'count' && (
                              <div className="mt-2 flex items-center gap-2">
                                <input
                                  type="number"
                                  min="1"
                                  required
                                  value={recurringEndCount}
                                  onChange={(e) => setRecurringEndCount(e.target.value)}
                                  className="w-20 rounded-lg bg-[#151521] border border-[#2a2a36] p-2.5 text-xs text-white outline-none focus:border-[#7931dd] text-center font-mono"
                                />
                                <span className="text-xs text-[#a1a1aa]">Total recursive occurrences (cycles)</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Optional Notes */}
                    <div>
                      <label className="mb-2 block font-sans text-xs font-semibold uppercase tracking-wider text-[#a1a1aa]">
                        Note (Optional)
                      </label>
                      <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Reference details, vendor receipts info..."
                        rows={2}
                        className="w-full rounded-xl bg-[#13131d] border border-[#2a2a36] p-3 text-sm text-[#e4e4e7] placeholder-[#71717a] outline-none focus:border-[#7931dd] focus:ring-3 focus:ring-[#7931dd]/15 resize-none"
                      />
                    </div>

                    {/* Submit CTA button */}
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-[#7931dd] py-4 text-center font-display text-base font-bold text-white transition-all shadow-cta hover:bg-[#6366f1] active:scale-[0.98]"
                    >
                      Save Transaction
                    </button>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
