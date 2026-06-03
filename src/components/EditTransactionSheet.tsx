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
  HelpCircle,
  Clock, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownLeft,
  Calendar,
  Sparkles,
  Trash2,
  CheckCircle,
  Circle
} from 'lucide-react';
import { Transaction, Account, TransactionType, RecurringInterval, Category } from '../types';
import { DEFAULT_CATEGORIES } from '../data';

interface EditTransactionSheetProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: Transaction | null;
  onSave: (id: string, updatedTx: Partial<Transaction>) => void;
  onDelete: (id: string) => void;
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

export default function EditTransactionSheet({
  isOpen,
  onClose,
  transaction,
  onSave,
  onDelete,
  accounts,
  activeCurrency
}: EditTransactionSheetProps) {
  // Category state (loaded from cache so dynamic Categories persist)
  const [customCategories, setCustomCategories] = useState<Category[]>(() => {
    const local = localStorage.getItem('payflow_custom_categories');
    return local ? JSON.parse(local) : DEFAULT_CATEGORIES;
  });

  // Base Form States
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState<string>('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('cat_food');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [accountId, setAccountId] = useState<string>('');
  const [isRecurring, setIsRecurring] = useState<boolean>(false);
  const [recurringInterval, setRecurringInterval] = useState<RecurringInterval>('monthly');
  const [note, setNote] = useState<string>('');
  const [date, setDate] = useState<string>('');
  const [completed, setCompleted] = useState<boolean>(true);

  // Recurring end conditions
  const [recurringEndType, setRecurringEndType] = useState<'never' | 'date' | 'count'>('never');
  const [recurringEndDate, setRecurringEndDate] = useState<string>('');
  const [recurringEndCount, setRecurringEndCount] = useState<string>('12');

  // "Others" inline category creator states
  const [isCreatingCustomCat, setIsCreatingCustomCat] = useState<boolean>(false);
  const [newCatName, setNewCatName] = useState<string>('');
  const [newCatColor, setNewCatColor] = useState<string>('#f97316');
  const [newCatSub, setNewCatSub] = useState<string>('');
  const [newCatType, setNewCatType] = useState<'expense' | 'income'>('expense');

  // "Others" inline sub-category state
  const [isAddingCustomSub, setIsAddingCustomSub] = useState<boolean>(false);
  const [newSubValue, setNewSubValue] = useState<string>('');

  // Hydrate fields when transaction is selected
  useEffect(() => {
    if (transaction) {
      setType(transaction.type);
      setAmount(String(transaction.amount));
      setName(transaction.name);
      setAccountId(transaction.accountId || (accounts[0]?.id || 'acc_card'));
      setIsRecurring(transaction.isRecurring || false);
      setRecurringInterval(transaction.recurringInterval || 'monthly');
      setNote(transaction.note || '');
      setDate(transaction.date ? transaction.date.split('T')[0] : new Date().toISOString().split('T')[0]);
      setCompleted(transaction.completed !== false); // default to true if undefined

      // Map category name back to id
      const normName = transaction.category.toLowerCase().trim();
      const matched = customCategories.find(c => c.name.toLowerCase().trim() === normName);
      if (matched) {
        setSelectedCategoryId(matched.id);
        setSelectedSubCategory(transaction.subCategory || '');
      } else {
        // Fallback or create category
        setSelectedCategoryId(customCategories[0]?.id || 'cat_food');
        setSelectedSubCategory('');
      }

      setRecurringEndType(transaction.recurringEndType || 'never');
      setRecurringEndDate(transaction.recurringEndDate || '');
      setRecurringEndCount(transaction.recurringEndCount ? String(transaction.recurringEndCount) : '12');

      setIsCreatingCustomCat(false);
      setIsAddingCustomSub(false);
    }
  }, [transaction, customCategories, accounts]);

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
      localStorage.setItem('payflow_custom_categories', JSON.stringify(updatedCategories));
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

  const handleCreateCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    const formattedSubs = newCatSub
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    const newCat: Category = {
      id: `cat_${Date.now()}`,
      name: newCatName.trim(),
      subCategories: formattedSubs,
      icon: 'HelpCircle',
      color: newCatColor,
      type: newCatType
    };

    const updated = [...customCategories, newCat];
    setCustomCategories(updated);
    localStorage.setItem('payflow_custom_categories', JSON.stringify(updated));

    setSelectedCategoryId(newCat.id);
    setSelectedSubCategory(formattedSubs[0] || '');
    
    // Reset inputs
    setNewCatName('');
    setNewCatSub('');
    setIsCreatingCustomCat(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transaction) return;

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return;

    const finalCategory = customCategories.find(c => c.id === selectedCategoryId)?.name || 'Other';

    onSave(transaction.id, {
      name: name.trim() || 'Untitled Transaction',
      amount: numAmount,
      type,
      category: finalCategory,
      subCategory: selectedSubCategory || undefined,
      accountId: accountId || accounts[0]?.id || 'acc_card',
      isRecurring,
      recurringInterval: isRecurring ? recurringInterval : undefined,
      recurringEndType: isRecurring ? recurringEndType : undefined,
      recurringEndDate: isRecurring && recurringEndType === 'date' ? recurringEndDate : undefined,
      recurringEndCount: isRecurring && recurringEndType === 'count' ? parseInt(recurringEndCount) : undefined,
      note: note.trim() || undefined,
      date: new Date(date).toISOString(),
      completed
    });

    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && transaction && (
        <>
          {/* Dark backdrop blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.7 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Elevated sheet viewport */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="fixed bottom-0 left-1/2 z-50 w-full max-w-md -translate-x-1/2 rounded-t-[2.5rem] border-t border-[#2a2a36] bg-[#0c0c12] p-6 shadow-2xl h-[88vh] overflow-y-auto scrollbar-none flex flex-col"
          >
            {/* Header top handle */}
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[#2a2a36]" onClick={onClose} />

            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-lg font-black text-white">Edit Transaction</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onDelete(transaction.id);
                    onClose();
                  }}
                  className="rounded-xl bg-red-500/10 border border-red-500/20 p-2.5 text-red-400 hover:bg-red-500/20 transition-all"
                  title="Delete Transaction"
                >
                  <Trash2 size={16} />
                </button>
                <button
                  onClick={onClose}
                  className="rounded-xl bg-[#13131d] border border-[#2a2a36] p-2.5 text-[#a1a1aa] hover:text-white transition-all"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {isCreatingCustomCat ? (
                /* CREATE CATEGORY SUB-FORM */
                <motion.div
                  key="create-category-tab"
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  className="space-y-4"
                >
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCreatingCustomCat(false)}
                      className="text-xs font-bold text-[#7931dd] hover:underline flex items-center gap-1"
                    >
                      Return to Editor
                    </button>
                  </div>

                  <form onSubmit={handleCreateCategorySubmit} className="space-y-4 pt-1">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-[#a1a1aa] uppercase tracking-wider">
                        Category Classification
                      </label>
                      <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#151521] p-1 border border-[#2a2a36]">
                        <button
                          type="button"
                          onClick={() => setNewCatType('expense')}
                          className={`rounded-md py-1.5 text-xs font-bold transition-all ${
                            newCatType === 'expense'
                              ? 'bg-[#1e1e28] text-[#f87171] border border-[#2a2a36]'
                              : 'text-[#a1a1aa] hover:text-white'
                          }`}
                        >
                          Outflow Class
                        </button>
                        <button
                          type="button"
                          onClick={() => setNewCatType('income')}
                          className={`rounded-md py-1.5 text-xs font-bold transition-all ${
                            newCatType === 'income'
                              ? 'bg-[#1e1e28] text-[#1fd76d] border border-[#2a2a36]'
                              : 'text-[#a1a1aa] hover:text-white'
                          }`}
                        >
                          Inflow Class
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-[#a1a1aa] uppercase tracking-wider">
                        Category Name
                      </label>
                      <input
                        type="text"
                        required
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        placeholder="e.g. Subscriptions, Gifts, Rent..."
                        className="w-full rounded-xl bg-[#13131d] border border-[#2a2a36] p-3 text-sm text-white placeholder-[#71717a] outline-none focus:border-[#7931dd]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-[#a1a1aa] uppercase tracking-wider">
                        Color Theme
                      </label>
                      <div className="grid grid-cols-8 gap-2">
                        {PALETTE_COLORS.map(c => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setNewCatColor(c)}
                            className="h-7 w-7 rounded-lg transition-transform hover:scale-110 relative flex items-center justify-center"
                            style={{ backgroundColor: c }}
                          >
                            {newCatColor === c && (
                              <span className="h-2 w-2 rounded-full bg-white shadow" />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-[#a1a1aa] uppercase tracking-wider">
                        Initial Subcategories (Comma splitted)
                      </label>
                      <input
                        type="text"
                        value={newCatSub}
                        onChange={(e) => setNewCatSub(e.target.value)}
                        placeholder="e.g. Netflix, Disney+, Spotify"
                        className="w-full rounded-xl bg-[#13131d] border border-[#2a2a36] p-3 text-sm text-white placeholder-[#71717a] outline-none focus:border-[#7931dd]"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full rounded-xl bg-[#7931dd] py-3.5 font-display text-sm font-bold text-white transition-all hover:bg-[#6366f1]"
                    >
                      Provision Category
                    </button>
                  </form>
                </motion.div>
              ) : (
                /* MAIN EDIT TRANSACTION FORM */
                <motion.div
                  key="edit-form-tab"
                  initial={{ opacity: 0, x: -50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 50 }}
                  className="flex-1"
                >
                  <form onSubmit={handleSubmit} className="space-y-5">
                    {/* FLOW TYPE ACTION */}
                    <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#13131d] p-1 border border-[#2a2a36]">
                      <button
                        type="button"
                        onClick={() => setType('expense')}
                        className={`rounded-lg py-3 text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                          type === 'expense'
                            ? 'bg-[#1e1e28] text-[#f87171] border border-[#2a2a36]/80 shadow-md'
                            : 'text-[#a1a1aa] hover:text-white'
                        }`}
                      >
                        <ArrowUpRight size={14} />
                        Outflow
                      </button>
                      <button
                        type="button"
                        onClick={() => setType('income')}
                        className={`rounded-lg py-3 text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                          type === 'income'
                            ? 'bg-[#1e1e28] text-[#1fd76d] border border-[#2a2a36]/80 shadow-md'
                            : 'text-[#a1a1aa] hover:text-white'
                        }`}
                      >
                        <ArrowDownLeft size={14} />
                        Inflow
                      </button>
                    </div>

                    {/* AMOUNT INPUT ROW */}
                    <div className="text-center py-2 space-y-1">
                      <span className="text-[10px] font-bold text-[#a1a1aa] uppercase tracking-widest block">
                        Adjust Amount ({activeCurrency})
                      </span>
                      <div className="flex items-center justify-center gap-1 text-[#e4e4e7]">
                        <span className="font-display text-3xl font-black text-[#a1a1aa]">
                          {type === 'income' ? '+' : '-'}{activeCurrency === 'USD' ? '$' : activeCurrency}
                        </span>
                        <input
                          type="text"
                          required
                          value={amount}
                          onChange={handleAmountChange}
                          placeholder="0.00"
                          className="w-48 bg-transparent text-center font-display text-4xl font-black text-white outline-none placeholder-[#2a2a36] border-b border-[#2a2a36] focus:border-[#7931dd] transition-all"
                        />
                      </div>
                    </div>

                    {/* COMPLETION PROGRESS CHECKBOX */}
                    <div className="rounded-xl border border-[#2a2a36] bg-[#13131d] p-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#e4e4e7]">Payment / Transaction Made</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCompleted(!completed)}
                        className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold border transition-all ${
                          completed 
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                            : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                        }`}
                      >
                        {completed ? (
                          <>
                            <CheckCircle size={14} /> Completed
                          </>
                        ) : (
                          <>
                            <Circle size={14} /> Uncompleted / Upcoming
                          </>
                        )}
                      </button>
                    </div>

                    {/* PAYER NAME INPUT */}
                    <div>
                      <label className="mb-2 block text-xs font-bold text-[#a1a1aa] uppercase tracking-wider">
                        Reference Name
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Office Lunch, Starbucks Coffee, Rent Invoice..."
                        className="w-full rounded-xl bg-[#13131d] border border-[#2a2a36] p-3 text-xs text-white placeholder-[#71717a] outline-none focus:border-[#7931dd]"
                      />
                    </div>

                    {/* DATE SELECTOR */}
                    <div>
                      <label className="mb-2 block text-xs font-bold text-[#a1a1aa] uppercase tracking-wider">
                        Posting Date Time
                      </label>
                      <div className="relative">
                        <Calendar className="absolute left-3.5 top-3.5 text-[#71717a]" size={14} />
                        <input
                          type="date"
                          required
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className="w-full rounded-xl bg-[#13131d] border border-[#2a2a36] py-3 pl-10 pr-4 text-xs text-white outline-none focus:border-[#7931dd]"
                        />
                      </div>
                    </div>

                    {/* WALLET / BANK ACCOUNTS DROPDOWN */}
                    <div>
                      <label className="mb-2 block text-xs font-bold text-[#a1a1aa] uppercase tracking-wider">
                        Account Source
                      </label>
                      <select
                        value={accountId}
                        onChange={(e) => setAccountId(e.target.value)}
                        className="w-full rounded-xl bg-[#13131d] border border-[#2a2a36] p-3 text-xs text-white outline-none focus:border-[#7931dd]"
                      >
                        {accounts.map(acc => (
                          <option key={acc.id} value={acc.id}>
                            {acc.name} ({acc.type === 'card' ? `💳 Card ****${acc.lastFour || '1234'}` : '💰 Cash'})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* CATEGORY SELECTOR CONTAINER */}
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <label className="text-xs font-bold text-[#a1a1aa] uppercase tracking-wider">
                          Categories Type
                        </label>
                        <button
                          type="button"
                          onClick={() => setIsCreatingCustomCat(true)}
                          className="text-xs font-bold text-[#7931dd] hover:underline"
                        >
                          + New Class
                        </button>
                      </div>

                      <div className="grid grid-cols-4 gap-2">
                        {customCategories
                          .filter(c => c.type === type || c.type === 'both')
                          .map(cat => {
                            const isSelected = selectedCategoryId === cat.id;
                            const IconComp = CATEGORY_ICON_MAP[cat.icon] || HelpCircle;

                            return (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => {
                                  setSelectedCategoryId(cat.id);
                                  setSelectedSubCategory('');
                                }}
                                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-[11px] font-semibold transition-all ${
                                  isSelected
                                    ? 'bg-[#151521] border-[#7931dd] text-white shadow-md'
                                    : 'bg-[#13131d]/40 border-[#2a2a36] text-[#a1a1aa] hover:border-[#3a3a48]'
                                }`}
                              >
                                <span 
                                  className="h-6 w-6 rounded-lg flex items-center justify-center mb-1 bg-[#20202e]"
                                  style={{ color: cat.color }}
                                >
                                  <IconComp size={14} />
                                </span>
                                <span className="truncate w-full text-center">{cat.name}</span>
                              </button>
                            );
                          })}
                      </div>

                      {/* Nested Subcategories Pills Row */}
                      {selectedCategory && (
                        <div className="mt-4">
                          <label className="mb-2 block text-xs font-bold text-[#a1a1aa] uppercase tracking-wider">
                            Sub-category (Optional)
                          </label>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {selectedCategory.subCategories.map(sub => {
                              const isSubSelected = selectedSubCategory === sub;
                              return (
                                <button
                                  key={sub}
                                  type="button"
                                  onClick={() => setSelectedSubCategory(isSubSelected ? '' : sub)}
                                  className={`rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all border ${
                                    isSubSelected
                                      ? 'bg-[#20202e] border-[#7931dd] text-white'
                                      : 'bg-[#13131d] border-[#2a2a36] text-[#a1a1aa] hover:border-[#333]'
                                  }`}
                                >
                                  {sub}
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
                            <div className="mt-3 flex items-center gap-2">
                              <input
                                type="text"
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
                    </div>

                    {/* RECURRING EXPENSE TOGGLE */}
                    <div className="rounded-2xl border border-[#2a2a36] bg-[#13131d] p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-sans text-xs font-bold text-white">Repeatable Transaction</h4>
                          <span className="text-[10px] text-[#a1a1aa]">Log recurring weekly or monthly indices</span>
                        </div>
                        <label className="relative inline-flex cursor-pointer items-center">
                          <input
                            type="checkbox"
                            checked={isRecurring}
                            onChange={(e) => setIsRecurring(e.target.checked)}
                            className="peer sr-only"
                          />
                          <div className="peer h-6 w-11 rounded-full bg-[#1e1e28] border border-[#2a2a36] after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-[#7931dd] peer-checked:after:translate-x-full peer-checked:after:border-white" />
                        </label>
                      </div>

                      {isRecurring && (
                        <div className="space-y-4 pt-2 border-t border-[#2a2a36]/50 animate-fade-in">
                          {/* RECURRING INTERVAL SELECTOR */}
                          <div className="space-y-2">
                            <label className="block font-sans text-xs font-semibold uppercase tracking-wider text-[#a1a1aa]">
                              Payment Schedule Interval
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
