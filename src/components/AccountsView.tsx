import React, { useState } from 'react';
import { 
  CloudLightning, 
  Check, 
  Wallet, 
  CreditCard, 
  Settings, 
  User, 
  ChevronRight, 
  Save, 
  Globe,
  Sliders
} from 'lucide-react';
import { Account, Streak } from '../types';
import { AVAILABLE_CURRENCIES } from '../data';

interface AccountsViewProps {
  accounts: Account[];
  streak: Streak;
  activeCurrency: string;
  onCurrencyChange: (code: string) => void;
  onAddAccount: (name: string, type: 'cash' | 'card', initialBalance: number) => void;
  username: string;
  onUsernameChange: (name: string) => void;
  userEmail: string;
  onUserEmailChange: (email: string) => void;
}

export default function AccountsView({
  accounts,
  streak,
  activeCurrency,
  onCurrencyChange,
  onAddAccount,
  username,
  onUsernameChange,
  userEmail,
  onUserEmailChange
}: AccountsViewProps) {
  const [tempName, setTempName] = useState<string>(username);
  const [tempEmail, setTempEmail] = useState<string>(userEmail);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isSynced, setIsSynced] = useState<boolean>(false);
  const [showAddAcc, setShowAddAcc] = useState<boolean>(false);

  // Form states for new accounts
  const [newAccName, setNewAccName] = useState<string>('');
  const [newAccType, setNewAccType] = useState<'cash' | 'card'>('cash');
  const [newAccBalance, setNewAccBalance] = useState<string>('');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempName.trim()) {
      alert('Name cannot be empty.');
      return;
    }
    onUsernameChange(tempName.trim());
    onUserEmailChange(tempEmail.trim());
    alert('Profile successfully updated!');
  };

  const handleSyncCloud = async () => {
    setIsSyncing(true);
    try {
      // Mock server sync call representing high-fidelity cloud sync Proxy
      const response = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userData: { email: userEmail, name: username },
          accounts,
          streak: streak.count
        })
      });

      if (response.ok) {
        setIsSynced(true);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleAddAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const balNum = parseFloat(newAccBalance);
    if (!newAccName.trim() || isNaN(balNum)) {
      alert('Please fill out all fields correctly.');
      return;
    }
    onAddAccount(newAccName.trim(), newAccType, balNum);
    setNewAccName('');
    setNewAccBalance('');
    setShowAddAcc(false);
  };

  return (
    <div className="space-y-6">
      {/* Profile Header Card */}
      <div className="rounded-2xl border border-[#2a2a36] bg-[#13131d] p-5 flex items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-tr from-[#7931dd] to-[#fb7185] text-white text-xl font-bold font-display shadow-lg">
          {username.substring(0, 1).toUpperCase()}
        </div>
        <div className="flex-1">
          <h3 className="font-display text-base font-bold text-white">{username}</h3>
          <p className="text-sans text-xs text-[#a1a1aa] mt-0.5">{userEmail}</p>
        </div>
        <div className="text-right">
          <span className="text-[10px] font-bold text-[#fb7185] bg-[#fb7185]/10 px-2 py-1 rounded">
            🔥 LEVEL {streak.count >= 10 ? '2' : '1'}
          </span>
        </div>
      </div>

      {/* Syncups UPSell banner */}
      <div className="rounded-2xl border border-[#2a2a36] bg-[#7931dd]/10 p-5 relative overflow-hidden">
        <div className="flex gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7931dd]/15 text-[#7931dd] flex-shrink-0">
            <CloudLightning size={20} className={isSyncing ? 'animate-bounce' : ''} />
          </div>
          <div className="space-y-1">
            <h4 className="font-display text-sm font-bold text-white">Secure cloud backup</h4>
            <p className="font-sans text-xs text-[#a1a1aa]">
              Ensure your logged transaction states are securely written to database pools for dynamic cross-device persistence.
            </p>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          {isSynced ? (
            <div className="w-full text-center py-2.5 rounded-xl bg-[#1fd76d]/15 border border-[#1fd76d]/20 text-xs font-bold text-[#1fd76d] flex items-center justify-center gap-1.5">
              <Check size={14} /> Synced Successfully to Cloud
            </div>
          ) : (
            <button
              onClick={handleSyncCloud}
              disabled={isSyncing}
              className="w-full rounded-xl bg-[#7931dd] py-2.5 text-center font-display text-xs font-bold text-white shadow-cta hover:bg-[#6366f1] transition-all disabled:opacity-50"
            >
              {isSyncing ? 'Syncing securely...' : 'Sync Cloud Backup'}
            </button>
          )}
        </div>
      </div>

      {/* Account balance items list */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-white">Your Accounts ({accounts.length})</h3>
          <button
            onClick={() => setShowAddAcc(!showAddAcc)}
            className="text-xs font-bold text-[#7931dd] hover:text-[#6366f1]"
          >
            {showAddAcc ? 'Cancel' : '+ Add Account'}
          </button>
        </div>

        {/* Add Account Modal embedded Form */}
        {showAddAcc && (
          <form onSubmit={handleAddAccountSubmit} className="rounded-xl border border-[#2a2a36] bg-[#151521] p-4 space-y-3">
            <div className="text-xs font-bold text-[#e4e4e7] border-b border-[#2a2a36] pb-1.5">Configure Account</div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-[#a1a1aa] uppercase tracking-wider mb-1">Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chase Bank"
                  value={newAccName}
                  onChange={(e) => setNewAccName(e.target.value)}
                  className="w-full rounded-lg bg-[#13131d] border border-[#2a2a36] p-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#a1a1aa] uppercase tracking-wider mb-1">Type</label>
                <select
                  value={newAccType}
                  onChange={(e) => setNewAccType(e.target.value as 'cash' | 'card')}
                  className="w-full rounded-lg bg-[#13131d] border border-[#2a2a36] p-2 text-xs text-white"
                >
                  <option value="cash">Cash pocket</option>
                  <option value="card">Bank Card</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-[10px] text-[#a1a1aa] uppercase tracking-wider mb-1">Initial Balance ({activeCurrency})</label>
              <input
                type="number"
                step="0.01"
                required
                placeholder="250.00"
                value={newAccBalance}
                onChange={(e) => setNewAccBalance(e.target.value)}
                className="w-full rounded-lg bg-[#13131d] border border-[#2a2a36] p-2 text-xs text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#7931dd] py-2 text-center font-display text-xs font-bold text-white hover:bg-[#6366f1]"
            >
              Add Account
            </button>
          </form>
        )}

        <div className="space-y-2">
          {accounts.map(acc => (
            <div
              key={acc.id}
              className="flex items-center justify-between rounded-xl border border-[#2a2a36] bg-[#13131d] p-3.5"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#151521] text-[#a1a1aa]">
                  {acc.type === 'cash' ? <Wallet size={18} /> : <CreditCard size={18} />}
                </div>
                <div>
                  <h4 className="font-sans text-sm font-semibold text-white">{acc.name}</h4>
                  <span className="text-[10px] font-sans text-[#a1a1aa]">
                    {acc.type === 'card' ? `Bank Account • ***${acc.lastFour || '0000'}` : 'Cash Vault'}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="font-display text-sm font-bold text-white">
                  {acc.balance < 0 ? '-' : ''}{AVAILABLE_CURRENCIES.find(c => c.code === activeCurrency)?.symbol || '$'}
                  {Math.abs(acc.balance).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Core Preferences Setup form */}
      <div className="space-y-4">
        <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
          <Settings size={16} /> Preference Controls
        </h3>

        {/* Global Currency selector */}
        <div className="rounded-xl border border-[#2a2a36] bg-[#13131d] p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <Globe size={14} className="text-[#7931dd]" />
            Exchange Currency symbol
          </div>
          <p className="font-sans text-xs text-[#a1a1aa] leading-normal">
            Update pay flow symbols, totals, inflows, and balance accounts using a selected global currency index:
          </p>
          <div className="grid grid-cols-2 gap-2">
            {AVAILABLE_CURRENCIES.map(curr => {
              const isSelected = activeCurrency === curr.code;
              return (
                <button
                  key={curr.code}
                  type="button"
                  onClick={() => onCurrencyChange(curr.code)}
                  className={`flex items-center justify-between rounded-lg p-3 text-xs font-semibold border transition-all ${
                    isSelected
                      ? 'bg-[#151521] border-[#7931dd] text-white'
                      : 'bg-[#151521] border-transparent text-[#a1a1aa] hover:border-[#2a2a36]'
                  }`}
                >
                  <span>{curr.label}</span>
                  <span className="font-bold">{curr.symbol.trim()}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Edit profile credentials name */}
        <div className="rounded-xl border border-[#2a2a36] bg-[#13131d] p-4">
          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-white mb-2">
              <User size={14} className="text-[#7931dd]" />
              Modify Profile Credentials
            </div>
            <div>
              <label className="block text-[10px] text-[#a1a1aa] uppercase tracking-wider mb-1">Friendly Name</label>
              <input
                type="text"
                required
                value={tempName}
                onChange={(e) => setTempName(e.target.value)}
                className="w-full rounded-lg bg-[#151521] border border-[#2a2a36] p-2.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[#a1a1aa] uppercase tracking-wider mb-1">E-mail address</label>
              <input
                type="email"
                required
                value={tempEmail}
                onChange={(e) => setTempEmail(e.target.value)}
                className="w-full rounded-lg bg-[#151521] border border-[#2a2a36] p-2.5 text-xs text-white"
              />
            </div>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1e1e28] border border-[#2a2a36] py-3 text-center font-display text-xs font-bold text-white hover:bg-[#2a2a36]"
            >
              <Save size={14} />
              Save Settings
            </button>
          </form>
        </div>
      </div>

      {/* Footer Version identifier */}
      <div className="text-center pt-4">
        <span className="font-mono text-xs text-[#71717a]">PayFlow Premium Dark v1.0.0</span>
      </div>
    </div>
  );
}
