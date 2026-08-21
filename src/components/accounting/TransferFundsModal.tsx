import React, { useState } from 'react';
import { X, ArrowRightLeft, DollarSign } from 'lucide-react';
import { ERPStore } from '../../db/dataStore';

interface TransferFundsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTransferComplete: () => void;
}

export const TransferFundsModal: React.FC<TransferFundsModalProps> = ({
  isOpen,
  onClose,
  onTransferComplete
}) => {
  const settings = ERPStore.getSettings();
  const accounts = ERPStore.getAccounts();

  const [fromAccountId, setFromAccountId] = useState(accounts[0]?.id || '');
  const [toAccountId, setToAccountId] = useState(accounts[1]?.id || accounts[0]?.id || '');
  const [amount, setAmount] = useState<number>(0);
  const [reference, setReference] = useState('');
  const [description, setDescription] = useState('');

  if (!isOpen) return null;

  const fromAcc = accounts.find(a => a.id === fromAccountId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (fromAccountId === toAccountId) {
      alert('Source and destination accounts must be different.');
      return;
    }

    if (amount <= 0) {
      alert('Please enter a valid transfer amount.');
      return;
    }

    if (fromAcc && fromAcc.balance < amount) {
      if (!confirm(`Warning: Selected source account balance (৳${fromAcc.balance.toLocaleString()}) is less than transfer amount (৳${amount.toLocaleString()}). Proceed anyway?`)) {
        return;
      }
    }

    const success = ERPStore.transferFunds({
      fromAccountId,
      toAccountId,
      amount,
      reference,
      description
    });

    if (success) {
      onTransferComplete();
      onClose();
    } else {
      alert('Failed to execute transfer. Please check account details.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <h3 className="font-bold text-base flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5 text-sky-400" />
            Internal Account Fund Transfer
          </h3>
          <button onClick={onClose} className="p-1 text-slate-300 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Transfer From Account *</label>
            <select
              value={fromAccountId}
              onChange={e => setFromAccountId(e.target.value)}
              className="w-full p-2.5 border border-slate-300 rounded-xl font-semibold bg-slate-50"
              required
            >
              {accounts.map(a => (
                <option key={a.id} value={a.id}>
                  {a.name} — Balance: {settings.currencySymbol} {a.balance.toLocaleString()}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Transfer To Account *</label>
            <select
              value={toAccountId}
              onChange={e => setToAccountId(e.target.value)}
              className="w-full p-2.5 border border-slate-300 rounded-xl font-semibold bg-slate-50"
              required
            >
              {accounts.map(a => (
                <option key={a.id} value={a.id}>
                  {a.name} — Balance: {settings.currencySymbol} {a.balance.toLocaleString()}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Transfer Amount ({settings.currencySymbol}) *</label>
              <input
                type="number"
                value={amount || ''}
                placeholder="0.00"
                onChange={e => setAmount(parseFloat(e.target.value) || 0)}
                className="w-full p-2.5 border border-slate-300 rounded-xl font-extrabold text-blue-900 text-sm"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Ref / Slip #</label>
              <input
                type="text"
                placeholder="TRF-001 / Deposit Slip"
                value={reference}
                onChange={e => setReference(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-xl font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Notes / Description</label>
            <input
              type="text"
              placeholder="e.g. Cash deposited into DBBL Bank Account"
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full p-2.5 border border-slate-300 rounded-xl font-medium"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-xl font-bold shadow-md shadow-blue-500/20 flex items-center gap-1.5"
            >
              <ArrowRightLeft className="w-4 h-4" /> Transfer Funds
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
