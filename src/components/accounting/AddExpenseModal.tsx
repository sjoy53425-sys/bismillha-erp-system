import React, { useState } from 'react';
import { X, DollarSign } from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { PaymentMethod } from '../../types';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExpenseAdded: () => void;
}

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({
  isOpen,
  onClose,
  onExpenseAdded
}) => {
  const accounts = ERPStore.getAccounts();
  const settings = ERPStore.getSettings();

  const [category, setCategory] = useState('Showroom Rent');
  const [accountId, setAccountId] = useState(accounts[0]?.id || '');
  const [amount, setAmount] = useState<number>(0);
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [payee, setPayee] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) {
      alert('Please enter a valid expense amount.');
      return;
    }

    ERPStore.addExpense({
      category,
      accountId,
      amount,
      description,
      paymentMethod,
      payee
    });

    onExpenseAdded();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-slate-800 text-white flex items-center justify-between">
          <h3 className="font-bold text-base flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-amber-400" />
            Add New Expense
          </h3>
          <button onClick={onClose} className="p-1 text-slate-300 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Expense Category *</label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="Showroom Rent">Showroom Rent</option>
              <option value="Electricity & Utilities">Electricity & Utilities</option>
              <option value="Staff Salary">Staff Salary</option>
              <option value="Entertainment & Refreshments">Entertainment & Refreshments</option>
              <option value="Marketing & Facebook Ads">Marketing & Facebook Ads</option>
              <option value="Transport & Freight">Transport & Freight</option>
              <option value="Office Maintenance">Office Maintenance</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Paid From Account *</label>
            <select
              value={accountId}
              onChange={e => setAccountId(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-medium"
            >
              {accounts.map(a => (
                <option key={a.id} value={a.id}>
                  {a.name} (Bal: {settings.currencySymbol} {a.balance.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Amount ({settings.currencySymbol}) *</label>
            <input
              type="number"
              min="1"
              value={amount}
              onChange={e => setAmount(parseFloat(e.target.value) || 0)}
              className="w-full p-2 border border-slate-300 rounded-lg font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 text-sm"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Payee / Vendor Name</label>
            <input
              type="text"
              placeholder="e.g. DESCO Ltd / Market Owner"
              value={payee}
              onChange={e => setPayee(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Description / Notes</label>
            <textarea
              rows={2}
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-lg"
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
              className="px-5 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg font-bold shadow-md shadow-blue-500/20"
            >
              Save Expense Entry
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
