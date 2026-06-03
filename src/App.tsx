import React, { useState, useEffect } from 'react';
import { 
  DollarSign, 
  TrendingUp as SummaryIcon, 
  User as AccountIcon, 
  Plus, 
  Sparkles, 
  Search, 
  Globe, 
  Check, 
  Bell,
  Sparkle
} from 'lucide-react';
import { 
  getTransactions, 
  saveTransactions, 
  getAccounts, 
  saveAccounts, 
  getStreak, 
  saveStreak, 
  getCurrency, 
  saveCurrency, 
  getUsername, 
  saveUsername, 
  getUserEmail, 
  saveUserEmail, 
  getReports, 
  saveReports,
  updateStreakCount
} from './utils/localStorage';
import { Transaction, Account, Streak, Report } from './types';
import { AVAILABLE_CURRENCIES } from './data';

// Components
import HomeDashboard from './components/HomeDashboard';
import SummaryView from './components/SummaryView';
import AccountsView from './components/AccountsView';
import AddTransactionSheet from './components/AddTransactionSheet';
import ReportViewerModal from './components/ReportViewerModal';
import EditTransactionSheet from './components/EditTransactionSheet';

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'summary' | 'accounts'>('home');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [streak, setStreak] = useState<Streak>({ count: 7 });
  const [activeCurrency, setActiveCurrency] = useState<string>('USD');
  const [username, setUsername] = useState<string>('Alex');
  const [userEmail, setUserEmail] = useState<string>('alex@payflow.app');
  const [reports, setReports] = useState<Report[]>([]);
  
  // Modals & Sheets
  const [isAddSheetOpen, setIsAddSheetOpen] = useState<boolean>(false);
  const [viewingReport, setViewingReport] = useState<Report | null>(null);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  // Celebration Toast Notify banner state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Initialize data on mount
  useEffect(() => {
    setTransactions(getTransactions());
    setAccounts(getAccounts());
    setStreak(getStreak());
    setActiveCurrency(getCurrency());
    setUsername(getUsername());
    setUserEmail(getUserEmail());
    setReports(getReports());
  }, []);

  const currencySymbol = AVAILABLE_CURRENCIES.find(c => c.code === activeCurrency)?.symbol || '$';

  // Toggle dynamic toast notification
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Log new transaction & adjust respective wallets balance
  const handleSaveTransaction = (newTxData: Omit<Transaction, 'id' | 'createdAt'>) => {
    const numDate = new Date(newTxData.date).getTime();
    const isUpcoming = numDate > Date.now();
    
    const newTx: Transaction = {
      ...newTxData,
      id: `tx_${Date.now()}`,
      createdAt: new Date().toISOString(),
      completed: isUpcoming ? false : true
    };

    const updatedTxs = [newTx, ...transactions];
    setTransactions(updatedTxs);
    saveTransactions(updatedTxs);

    // Adjust respective account wallet balance model only if completed
    if (newTx.completed) {
      const updatedAccounts = accounts.map(acc => {
        if (acc.id === newTx.accountId) {
          const adjustment = newTx.type === 'income' ? newTx.amount : -newTx.amount;
          return {
            ...acc,
            balance: acc.balance + adjustment
          };
        }
        return acc;
      });
      setAccounts(updatedAccounts);
      saveAccounts(updatedAccounts);
    }

    // Dynamic calculations for consecutive streaks update
    const updatedStreak = updateStreakCount(updatedTxs);
    setStreak(updatedStreak);

    // Show beautiful premium confirmation toast
    if (newTx.completed) {
      if (newTx.type === 'expense') {
        triggerToast(`💸 Logged expense of ${currencySymbol}${newTx.amount} successfully! Streak: ${updatedStreak.count} days!`);
      } else {
        triggerToast(`💚 Credited inflow of ${currencySymbol}${newTx.amount} to your wallet!`);
      }
    } else {
      triggerToast(`📅 Scheduled upcoming transaction of ${currencySymbol}${newTx.amount} as Pending!`);
    }
  };

  // Toggle completed status cleanly
  const handleToggleComplete = (id: string) => {
    const updatedTxs = transactions.map(t => {
      if (t.id === id) {
        const nextCompleted = !t.completed;
        
        // Re-calculate respective account balance based on status toggle
        const adjustment = t.type === 'income' ? t.amount : -t.amount;
        const finalAdjustment = nextCompleted ? adjustment : -adjustment;

        const updatedAccounts = accounts.map(acc => {
          if (acc.id === t.accountId) {
            return {
              ...acc,
              balance: acc.balance + finalAdjustment
            };
          }
          return acc;
        });
        setAccounts(updatedAccounts);
        saveAccounts(updatedAccounts);

        triggerToast(`Status updated: Marked as ${nextCompleted ? 'Completed' : 'Upcoming/Pending'}`);
        return {
          ...t,
          completed: nextCompleted
        };
      }
      return t;
    });

    setTransactions(updatedTxs);
    saveTransactions(updatedTxs);
  };

  // Update/Save modifications to existing transaction
  const handleUpdateTransaction = (id: string, updatedFields: Partial<Transaction>) => {
    const original = transactions.find(t => t.id === id);
    if (!original) return;

    // 1. Revert original balance effect (if original was completed)
    let rebalancedAccounts = [...accounts];
    if (original.completed) {
      rebalancedAccounts = rebalancedAccounts.map(acc => {
        if (acc.id === original.accountId) {
          const originalAdjustment = original.type === 'income' ? -original.amount : original.amount;
          return {
            ...acc,
            balance: acc.balance + originalAdjustment
          };
        }
        return acc;
      });
    }

    // 2. Compute final modern complete/pending values
    const finalTx = {
      ...original,
      ...updatedFields
    } as Transaction;

    // 3. Apply new balance effect (if updated state is completed)
    if (finalTx.completed) {
      rebalancedAccounts = rebalancedAccounts.map(acc => {
        if (acc.id === finalTx.accountId) {
          const newAdjustment = finalTx.type === 'income' ? finalTx.amount : -finalTx.amount;
          return {
            ...acc,
            balance: acc.balance + newAdjustment
          };
        }
        return acc;
      });
    }

    const updatedTxs = transactions.map(t => (t.id === id ? finalTx : t));
    setTransactions(updatedTxs);
    saveTransactions(updatedTxs);

    setAccounts(rebalancedAccounts);
    saveAccounts(rebalancedAccounts);

    const updatedStreak = updateStreakCount(updatedTxs);
    setStreak(updatedStreak);

    triggerToast(`💾 Re-saved changes on: '${finalTx.name}'`);
  };

  // Delete logged transaction
  const handleDeleteTransaction = (id: string) => {
    const target = transactions.find(t => t.id === id);
    if (!target) return;

    const updatedTxs = transactions.filter(t => t.id !== id);
    setTransactions(updatedTxs);
    saveTransactions(updatedTxs);

    // Re-adjust wallet statement ONLY IF transaction was completed
    if (target.completed !== false) {
      const updatedAccounts = accounts.map(acc => {
        if (acc.id === target.accountId) {
          // Reverse calculation
          const adjustment = target.type === 'income' ? -target.amount : target.amount;
          return {
            ...acc,
            balance: acc.balance + adjustment
          };
        }
        return acc;
      });
      setAccounts(updatedAccounts);
      saveAccounts(updatedAccounts);
    }

    const updatedStreak = updateStreakCount(updatedTxs);
    setStreak(updatedStreak);

    triggerToast('🗑️ Adjusted account statements & deleted transaction.');
  };

  // Handle Add Account submissions
  const handleAddAccount = (name: string, type: 'cash' | 'card', initialBalance: number) => {
    const newAcc: Account = {
      id: `acc_${Date.now()}`,
      name,
      type,
      balance: initialBalance,
      currency: activeCurrency,
      lastFour: type === 'card' ? String(Math.floor(1000 + Math.random() * 9000)) : undefined
    };

    const updated = [...accounts, newAcc];
    setAccounts(updated);
    saveAccounts(updated);
    triggerToast(`💳 Configured new standard account: '${name}'!`);
  };

  // Prefs Updates
  const handleCurrencyChange = (code: string) => {
    setActiveCurrency(code);
    saveCurrency(code);
    triggerToast(`🌍 Dynamic display currency swapped to ${code}`);
  };

  const handleUsernameChange = (name: string) => {
    setUsername(name);
    saveUsername(name);
  };

  const handleUserEmailChange = (email: string) => {
    setUserEmail(email);
    saveUserEmail(email);
  };

  // Callback when AI strategist generates feedback
  const handleReportGenerated = (newReport: Report) => {
    const updated = [newReport, ...reports];
    setReports(updated);
    saveReports(updated);
    setViewingReport(newReport);
    triggerToast('🔮 Custom AI spent reports synthesized successfully!');
  };

  return (
    <div className="min-h-screen bg-[#111118] text-[#e4e4e7] flex justify-center selection:bg-[#7931dd]/30">
      
      {/* Maximum content width restriction corresponding to mobile viewport with clean aesthetics */}
      <div className="w-full max-w-md bg-[#111118] min-h-screen flex flex-col relative border-x border-[#2a2a36]/45 shadow-2xl">
        
        {/* Dynamic Static Header Bar */}
        <header className="sticky top-0 z-40 bg-[#111118]/80 backdrop-blur-md border-b border-[#2a2a36]/30 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#7931dd] animate-ping" />
            <span className="font-display text-xl font-extrabold tracking-tight bg-gradient-to-r from-white via-[#e4e4e7] to-[#a1a1aa] bg-clip-text text-transparent">
              PayFlow
            </span>
          </div>
          <div className="flex items-center gap-3 text-[#a1a1aa]">
            <button 
              onClick={() => {
                if (reports.length > 0) {
                  setViewingReport(reports[0]);
                } else {
                  triggerToast('🔮 No AI Advisory statement compiled yet. Tap Analyze on home screen!');
                }
              }}
              className="p-2 rounded-xl bg-[#13131d] border border-[#2a2a36] hover:bg-[#151521] hover:text-white transition-all transition-duration-150"
              title="Recent Advisor Report"
            >
              <Sparkles size={16} />
            </button>
            <span className="text-xs font-mono px-2 py-1 bg-[#13131d] border border-[#2a2a36] rounded text-[#7931dd] font-bold">
              PREMIUM
            </span>
          </div>
        </header>

        {/* Dynamic Scrolling Main Content Area */}
        <main className="flex-1 overflow-y-auto px-5 pt-5 pb-24 scrollbar-none">
          {activeTab === 'home' && (
            <HomeDashboard
              transactions={transactions}
              accounts={accounts}
              streak={streak}
              activeCurrency={activeCurrency}
              currencySymbol={currencySymbol}
              onAddTxClick={() => setIsAddSheetOpen(true)}
              onDeleteTx={handleDeleteTransaction}
              onTransactionClick={(tx) => setEditingTransaction(tx)}
              onToggleComplete={handleToggleComplete}
              onReportGenerated={handleReportGenerated}
              viewReportById={(rep) => setViewingReport(rep)}
            />
          )}

          {activeTab === 'summary' && (
            <SummaryView
              transactions={transactions}
              currencySymbol={currencySymbol}
            />
          )}

          {activeTab === 'accounts' && (
            <AccountsView
              accounts={accounts}
              streak={streak}
              activeCurrency={activeCurrency}
              onCurrencyChange={handleCurrencyChange}
              onAddAccount={handleAddAccount}
              username={username}
              onUsernameChange={handleUsernameChange}
              userEmail={userEmail}
              onUserEmailChange={handleUserEmailChange}
            />
          )}
        </main>

        {/* Floating Action Button (FAB) for speedy tracking logs */}
        {activeTab !== 'accounts' && (
          <button
            onClick={() => setIsAddSheetOpen(true)}
            className="fixed bottom-26 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#7931dd] text-white shadow-cta hover:bg-[#6366f1] active:scale-95 transition-all outline-none border border-[#7931dd]/40"
            style={{
              left: 'calc(50% + 130px)', // Centers beautifully on desktop preview inside width wrapper
            }}
          >
            <Plus size={24} />
          </button>
        )}

        {/* Dynamic Static Bottom Navigation Bar */}
        <nav className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-[calc(448px-2rem)] bg-[#13131d]/60 backdrop-blur-md border border-[#2a2a36]/60 h-16 rounded-2xl flex items-center justify-around px-2 text-xs shadow-2xl">
          <button
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center justify-center gap-0.5 flex-1 max-w-[100px] h-12 rounded-xl transition-all ${
              activeTab === 'home'
                ? 'bg-[#7931dd]/15 text-[#7931dd] font-bold border border-[#7931dd]/25 shadow-[0_0_12px_rgba(121,49,221,0.1)]'
                : 'text-[#71717a] hover:text-[#a1a1aa] hover:bg-[#151521]/40 border border-transparent'
            }`}
          >
            <DollarSign size={22} />
            <span className="text-[10px] tracking-wide">Dashboard</span>
          </button>

          <button
            onClick={() => setActiveTab('summary')}
            className={`flex flex-col items-center justify-center gap-0.5 flex-1 max-w-[100px] h-12 rounded-xl transition-all ${
              activeTab === 'summary'
                ? 'bg-[#7931dd]/15 text-[#7931dd] font-bold border border-[#7931dd]/25 shadow-[0_0_12px_rgba(121,49,221,0.1)]'
                : 'text-[#71717a] hover:text-[#a1a1aa] hover:bg-[#151521]/40 border border-transparent'
            }`}
          >
            <SummaryIcon size={22} />
            <span className="text-[10px] tracking-wide">Summary</span>
          </button>

          <button
            onClick={() => setActiveTab('accounts')}
            className={`flex flex-col items-center justify-center gap-0.5 flex-1 max-w-[100px] h-12 rounded-xl transition-all ${
              activeTab === 'accounts'
                ? 'bg-[#7931dd]/15 text-[#7931dd] font-bold border border-[#7931dd]/25 shadow-[0_0_12px_rgba(121,49,221,0.1)]'
                : 'text-[#71717a] hover:text-[#a1a1aa] hover:bg-[#151521]/40 border border-transparent'
            }`}
          >
            <AccountIcon size={22} />
            <span className="text-[10px] tracking-wide">Account</span>
          </button>
        </nav>

        {/* Success / Info Toast Alert notifier banner */}
        {toastMessage && (
          <div className="fixed top-18 inset-x-0 z-50 flex justify-center px-4">
            <div className="flex items-center gap-2 rounded-xl bg-[#151521]/95 backdrop-blur border border-[#2a2a36] px-4 py-3 shadow-modal text-xs text-[#e4e4e7] animate-slide-down">
              <Check size={14} className="text-[#1fd76d] flex-shrink-0" />
              <span>{toastMessage}</span>
            </div>
          </div>
        )}

        {/* Modular Sheets Representation */}
        <AddTransactionSheet
          isOpen={isAddSheetOpen}
          onClose={() => setIsAddSheetOpen(false)}
          onSave={handleSaveTransaction}
          accounts={accounts}
          activeCurrency={activeCurrency}
        />

        <ReportViewerModal
          report={viewingReport}
          onClose={() => setViewingReport(null)}
        />

        <EditTransactionSheet
          isOpen={editingTransaction !== null}
          onClose={() => setEditingTransaction(null)}
          transaction={editingTransaction}
          onSave={handleUpdateTransaction}
          onDelete={handleDeleteTransaction}
          accounts={accounts}
          activeCurrency={activeCurrency}
        />

      </div>
    </div>
  );
}
