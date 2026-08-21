import React, { useState } from 'react';
import { X, BookOpen, Plus } from 'lucide-react';
import { ERPStore } from '../../db/dataStore';

interface CreateJournalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJournalCreated: () => void;
}

export const CreateJournalModal: React.FC<CreateJournalModalProps> = ({
  isOpen,
  onClose,
  onJournalCreated
}) => {
  const settings = ERPStore.getSettings();
  const accounts = ERPStore.getAccounts();

  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [accountId, setAccountId] = useState(accounts[0]?.id || '');
  const [type, setType] = useState<'Income' | 'Expense' | 'Deposit' | 'Withdrawal' | 'Transfer'>('Deposit');
  const [amount, setAmount] = useState<number>(0);
  const [payeeOrPayer, setPayeeOrPayer] = useState('');
  const [category, setCategory] = useState('Manual Ledger');
  const [reference, setReference] = useState('');
  const [description, setDescription] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (amount <= 0) {
      alert('Please enter a valid amount.');
      return;
    }

    const account = accounts.find(a => a.id === accountId);

    ERPStore.addTransaction({
      date,
      accountId: accountId || accounts[0]?.id || 'acc-1',
      accountName: account ? account.name : 'General Account',
      type,
      amount,
      payeeOrPayer: payeeOrPayer || 'Direct Entry',
      category: category || 'General Ledger',
      reference: reference || 'JV-MANUAL',
      description: description || `Manual ${type} entry`,
      paymentMethod: 'Cash'
    });

    onJournalCreated();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <h3 className="font-bold text-base flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-400" />
            New Manual Journal Voucher
          </h3>
          <button onClick={onClose} className="p-1 text-slate-300 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Voucher Date *</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg font-medium"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Entry Type *</label>
              <select
                value={type}
                onChange={e => setType(e.target.value as any)}
                className="w-full p-2 border border-slate-300 rounded-lg font-semibold bg-slate-50"
              >
                <option value="Deposit">Deposit (Debit Cash/Bank)</option>
                <option value="Withdrawal">Withdrawal (Credit Cash/Bank)</option>
                <option value="Income">Income (Direct Credit)</option>
                <option value="Expense">Expense (Direct Debit)</option>
                <option value="Transfer">Transfer</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Target Account *</label>
            <select
              value={accountId}
              onChange={e => setAccountId(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-lg font-semibold bg-slate-50"
              required
            >
              {accounts.map(a => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.type}) — Bal: {settings.currencySymbol} {a.balance.toLocaleString()}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Amount ({settings.currencySymbol}) *</label>
              <input
                type="number"
                placeholder="0.00"
                value={amount || ''}
                onChange={e => setAmount(parseFloat(e.target.value) || 0)}
                className="w-full p-2 border border-slate-300 rounded-lg font-extrabold text-blue-900 text-sm"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Ref / Voucher #</label>
              <input
                type="text"
                placeholder="e.g. REF-9901"
                value={reference}
                onChange={e => setReference(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Payee / Payer</label>
              <input
                type="text"
                placeholder="Person / Company Name"
                value={payeeOrPayer}
                onChange={e => setPayeeOrPayer(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg font-medium"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Category / Head</label>
              <input
                type="text"
                placeholder="e.g. Capital Investment / Loan"
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Journal Description / Particulars *</label>
            <textarea
              rows={2}
              placeholder="Detailed explanation of the double-entry transaction"
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-lg font-medium"
              required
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
              className="px-5 py-2 bg-amber-600 text-white hover:bg-amber-700 rounded-lg font-bold shadow-md shadow-amber-500/20 flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Post Journal Entry
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
