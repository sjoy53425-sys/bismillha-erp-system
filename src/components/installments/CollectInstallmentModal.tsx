import React, { useState } from 'react';
import { X, DollarSign, Calendar, MessageSquare, CheckCircle2, AlertCircle, CreditCard, Send, Printer } from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { InstallmentSale, InstallmentSchedule, PaymentMethod } from '../../types';
import { printInstallmentReceipt } from '../../utils/printUtility';

interface CollectInstallmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  installmentSale: InstallmentSale;
  schedule: InstallmentSchedule;
}

export const CollectInstallmentModal: React.FC<CollectInstallmentModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  installmentSale,
  schedule
}) => {
  const [amount, setAmount] = useState<number>(schedule.amount - schedule.paidAmount);
  const [penaltyPaid, setPenaltyPaid] = useState<number>(schedule.penalty || 0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [transactionRef, setTransactionRef] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [sendConfirmation, setSendConfirmation] = useState<boolean>(true);

  if (!isOpen) return null;

  const handleCollect = (shouldPrint: boolean) => {
    const res = ERPStore.recordInstallmentPayment(
      installmentSale.id,
      schedule.installmentNo,
      {
        amount,
        paymentMethod,
        transactionRef,
        notes,
        penaltyPaid
      }
    );

    if (res.success) {
      if (sendConfirmation) {
        // Send payment receipt confirmation via SMS / WhatsApp
        const remainingDue = Math.max(0, installmentSale.remainingDue - amount);
        const msg = `Dear ${installmentSale.customerName}, received EMI payment ৳${amount.toLocaleString()} for Agreement #${installmentSale.agreementNo}. Remaining balance: ৳${remainingDue.toLocaleString()}. Thank you!`;
        
        ERPStore.dispatchSmsOrWhatsApp({
          phone: installmentSale.customerPhone,
          customerName: installmentSale.customerName,
          message: msg,
          messageType: 'Payment Receipt',
          channel: 'WhatsApp'
        });
      }

      if (shouldPrint) {
        const settings = ERPStore.getSettings();
        const updatedSchedule: InstallmentSchedule = {
          ...schedule,
          paidAmount: (schedule.paidAmount || 0) + amount,
          paidDate: new Date().toISOString().split('T')[0],
          paymentMethod,
          penalty: penaltyPaid,
          status: 'Paid'
        };
        const updatedSale: InstallmentSale = {
          ...installmentSale,
          remainingDue: Math.max(0, installmentSale.remainingDue - amount),
          totalPaid: installmentSale.totalPaid + amount
        };
        printInstallmentReceipt(updatedSale, updatedSchedule, settings, '80mm');
      }
    }

    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="px-6 py-4 bg-emerald-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Collect EMI Installment</h2>
              <p className="text-xs text-emerald-100">
                Agreement: {installmentSale.agreementNo} | Installment #{schedule.installmentNo}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={(e) => { e.preventDefault(); handleCollect(false); }} className="p-6 space-y-4 text-xs text-slate-700">
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Customer:</span>
              <span className="font-semibold text-slate-800">{installmentSale.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Product:</span>
              <span className="font-medium text-slate-800 truncate max-w-[200px]">{installmentSale.productDetails}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Due Date:</span>
              <span className="font-mono text-slate-700">{schedule.dueDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Scheduled Amount:</span>
              <span className="font-bold text-slate-900">৳{schedule.amount.toLocaleString()}</span>
            </div>
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">Payment Amount (৳)</label>
            <input
              type="number"
              value={amount}
              onChange={e => setAmount(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-bold text-emerald-700 focus:ring-2 focus:ring-emerald-500"
              required
            />
          </div>

          {schedule.penalty > 0 && (
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Late Penalty Collected (৳)</label>
              <input
                type="number"
                value={penaltyPaid}
                onChange={e => setPenaltyPaid(Number(e.target.value))}
                className="w-full px-3 py-2 border border-amber-300 bg-amber-50 rounded-xl text-sm font-semibold text-amber-900"
              />
            </div>
          )}

          <div>
            <label className="block text-slate-700 font-semibold mb-1">Payment Method</label>
            <select
              value={paymentMethod}
              onChange={e => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            >
              <option value="Cash">Cash</option>
              <option value="bKash">bKash Merchant</option>
              <option value="Nagad">Nagad</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Card">POS Card</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">Transaction Ref / Cheque No.</label>
            <input
              type="text"
              placeholder="e.g. TRX-99210 or CHQ-4820"
              value={transactionRef}
              onChange={e => setTransactionRef(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">Collection Notes</label>
            <input
              type="text"
              placeholder="Optional remarks"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
            />
          </div>

          <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
            <input
              type="checkbox"
              id="sendConfirm"
              checked={sendConfirmation}
              onChange={e => setSendConfirmation(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded"
            />
            <label htmlFor="sendConfirm" className="text-xs text-slate-700 font-medium cursor-pointer">
              Send instant WhatsApp / SMS payment confirmation to customer
            </label>
          </div>

          <div className="pt-3 flex gap-2 justify-end flex-wrap">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-xl hover:bg-slate-100 font-medium"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleCollect(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl border border-slate-300 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4 text-slate-600" />
              Collect Only
            </button>
            <button
              type="button"
              onClick={() => handleCollect(true)}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-sm flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              Collect & Print Slip (80mm)
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
