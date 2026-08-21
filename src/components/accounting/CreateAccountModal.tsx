import React, { useState } from 'react';
import { X, CreditCard } from 'lucide-react';
import { ERPStore } from '../../db/dataStore';

interface CreateAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAccountCreated: () => void;
}

export const CreateAccountModal: React.FC<CreateAccountModalProps> = ({
  isOpen,
  onClose,
  onAccountCreated
}) => {
  const settings = ERPStore.getSettings();

  const [name, setName] = useState('');
  const [accountType, setAccountType] = useState<'Cash' | 'Bank' | 'Mobile Banking'>('Bank');
  const [accountNumber, setAccountNumber] = useState('');
  const [bankName, setBankName] = useState('City Bank Ltd');
  const [balance, setBalance] = useState<number>(0);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Account title is required.');
      return;
    }

    ERPStore.addAccount({
      name,
      type: 'Asset',
      subType: accountType as any,
      accountNumber,
      accountDetails: accountType === 'Cash' ? undefined : bankName,
      balance
    });

    onAccountCreated();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-slate-800 text-white flex items-center justify-between">
          <h3 className="font-bold text-base flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-emerald-400" />
            Create Cash or Bank Account
          </h3>
          <button onClick={onClose} className="p-1 text-slate-300 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Account Name *</label>
            <input
              type="text"
              placeholder="e.g. City Bank - Dhanmondi Branch / bKash Merchant"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-lg font-medium"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Account Type</label>
              <select
                value={accountType}
                onChange={e => setAccountType(e.target.value as any)}
                className="w-full p-2 border border-slate-300 rounded-lg font-medium"
              >
                <option value="Bank">Bank Account</option>
                <option value="Mobile Banking">Mobile Banking (bKash/Nagad)</option>
                <option value="Cash">Cash Account</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Account / Phone Number</label>
              <input
                type="text"
                placeholder="110-2394-20394"
                value={accountNumber}
                onChange={e => setAccountNumber(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg font-mono"
              />
            </div>
          </div>

          {accountType !== 'Cash' && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Bank / Provider Name</label>
              <input
                type="text"
                placeholder="e.g. Dutch Bangla Bank Ltd"
                value={bankName}
                onChange={e => setBankName(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg"
              />
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Opening Balance ({settings.currencySymbol})</label>
            <input
              type="number"
              value={balance}
              onChange={e => setBalance(parseFloat(e.target.value) || 0)}
              className="w-full p-2 border border-slate-300 rounded-lg font-bold text-slate-900"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-lg font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg font-bold shadow-md shadow-emerald-500/20"
            >
              Save Account
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
