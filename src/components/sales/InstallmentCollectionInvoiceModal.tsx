import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  X,
  Printer,
  Save,
  User,
  ShoppingBag,
  CreditCard,
  Search,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Receipt,
  DollarSign,
  FileText,
  Clock,
  Send
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { InstallmentSale, InstallmentSchedule, PaymentMethod } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { printCustomerPaymentReceipt } from '../../utils/printUtility';

interface InstallmentCollectionInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPaymentRecorded?: (receiptNumber: string) => void;
  onSwitchToCashSale?: () => void;
  onSwitchToDueSale?: () => void;
}

export const InstallmentCollectionInvoiceModal: React.FC<InstallmentCollectionInvoiceModalProps> = ({
  isOpen,
  onClose,
  onPaymentRecorded,
  onSwitchToCashSale,
  onSwitchToDueSale
}) => {
  const { language } = useLanguage();
  const { toast } = useToast();
  const isBN = language === 'BN';

  const [installmentSales, setInstallmentSales] = useState<InstallmentSale[]>([]);
  const [selectedSaleId, setSelectedSaleId] = useState<string>('');
  const [selectedSale, setSelectedSale] = useState<InstallmentSale | null>(null);

  const [accounts, setAccounts] = useState(ERPStore.getAccounts());
  const settings = ERPStore.getSettings();
  const sym = settings.currencySymbol || '৳';

  // Search query
  const [searchQuery, setSearchQuery] = useState('');

  // Payment form state
  const [selectedInstallmentNo, setSelectedInstallmentNo] = useState<number>(1);
  const [collectionAmount, setCollectionAmount] = useState<number>(0);
  const [lateFee, setLateFee] = useState<number>(0);
  const [discountWaiver, setDiscountWaiver] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [accountId, setAccountId] = useState<string>('acc-1');
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [sendSmsNotification, setSendSmsNotification] = useState<boolean>(true);

  useEffect(() => {
    if (isOpen) {
      const sales = ERPStore.getInstallmentSales().filter(s => s.status === 'Active' || s.remainingDue > 0);
      setInstallmentSales(sales);
      setAccounts(ERPStore.getAccounts());

      if (sales.length > 0) {
        handleSelectSale(sales[0]);
      }
    }
  }, [isOpen]);

  const handleSelectSale = (sale: InstallmentSale) => {
    setSelectedSaleId(sale.id);
    setSelectedSale(sale);

    // Find next pending or overdue installment schedule
    const nextPending = sale.schedules.find(s => s.status !== 'Paid');
    if (nextPending) {
      setSelectedInstallmentNo(nextPending.installmentNo);
      setCollectionAmount(nextPending.amount);
    } else {
      setSelectedInstallmentNo(1);
      const monthlyEmi = sale.schedules[0]?.amount || Math.round((sale.totalPayable - sale.downPayment) / Math.max(1, sale.installmentCount));
      setCollectionAmount(monthlyEmi);
    }
  };

  const handleInstallmentScheduleClick = (sch: InstallmentSchedule) => {
    setSelectedInstallmentNo(sch.installmentNo);
    setCollectionAmount(sch.amount);
  };

  // Filtered sales
  const filteredSales = installmentSales.filter(s => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      s.agreementNo.toLowerCase().includes(q) ||
      s.customerName.toLowerCase().includes(q) ||
      s.customerPhone.includes(q) ||
      s.productDetails.toLowerCase().includes(q)
    );
  });

  const netCollection = Math.max(0, (collectionAmount || 0) + (lateFee || 0) - (discountWaiver || 0));

  const handleSaveCollection = async (andPrint = false) => {
    if (!selectedSale) {
      toast.error(isBN ? 'ত্রুটি' : 'Error', isBN ? 'অনুগ্রহ করে কিস্তি চুক্তি নির্বাচন করুন' : 'Please select an installment agreement');
      return;
    }

    if (netCollection <= 0) {
      toast.error(isBN ? 'ত্রুটি' : 'Error', isBN ? 'আদায়ের পরিমাণ আবশ্যক' : 'Valid collection amount required');
      return;
    }

    try {
      // 1. Record installment payment in dataStore
      ERPStore.recordInstallmentPayment(
        selectedSale.id,
        selectedInstallmentNo,
        {
          amount: netCollection,
          paymentMethod,
          transactionRef: referenceNumber.trim(),
          notes: notes.trim()
        }
      );

      // 2. Also record in Customer Payments / General Ledger
      const recPayment = await ERPStore.recordCustomerPayment({
        customerId: selectedSale.customerId,
        invoiceId: selectedSale.invoiceId,
        paymentType: 'Installment',
        amount: netCollection,
        paymentMethod,
        accountId: accountId || 'acc-1',
        installmentMonthIndex: selectedInstallmentNo,
        referenceNumber: referenceNumber.trim(),
        notes: `Installment #${selectedInstallmentNo} collected for agreement ${selectedSale.agreementNo}. ${notes.trim()}`
      });

      // Optional SMS dispatch
      if (sendSmsNotification && selectedSale.customerPhone) {
        ERPStore.dispatchSmsOrWhatsApp({
          channel: 'SMS',
          phone: selectedSale.customerPhone,
          customerName: selectedSale.customerName,
          messageType: 'Installment Reminder',
          message: `Dear ${selectedSale.customerName}, payment of Tk ${netCollection.toLocaleString()} received for Installment #${selectedInstallmentNo} (${selectedSale.agreementNo}). Remaining Due: Tk ${(Math.max(0, selectedSale.remainingDue - netCollection)).toLocaleString()}. - ${settings.companyName}`
        });
      }

      toast.success(
        isBN ? 'সফল হয়েছে' : 'Success',
        isBN
          ? `কিস্তি #${selectedInstallmentNo} এর ৳${netCollection.toLocaleString()} সফলভাবে আদায় হয়েছে!`
          : `Installment #${selectedInstallmentNo} collection of ৳${netCollection.toLocaleString()} recorded successfully!`
      );

      if (andPrint) {
        const cust = ERPStore.getCustomerById(selectedSale.customerId);
        const inv = selectedSale.invoiceId ? ERPStore.getSaleInvoices().find(i => i.id === selectedSale.invoiceId || i.invoiceNumber === selectedSale.invoiceId) : undefined;
        printCustomerPaymentReceipt(recPayment, settings, cust, inv);
      }

      if (onPaymentRecorded) {
        onPaymentRecorded(recPayment.receiptNumber);
      }

      onClose();
    } catch (err: any) {
      console.error('Failed to record installment collection:', err);
      toast.error(isBN ? 'ত্রুটি' : 'Error', err.message || 'Error recording collection');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh]"
      >
        {/* Header with Distinct Purple Theme for Collection */}
        <div className="bg-gradient-to-r from-purple-700 via-indigo-700 to-purple-800 text-white px-5 py-4 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center backdrop-blur-xs shadow-inner">
              <Receipt className="w-6 h-6 text-purple-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black tracking-tight">
                  {isBN ? 'কিস্তির টাকা আদায় রশিদ (Installment Collection)' : 'Installment Collection Voucher'}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-purple-500/30 text-purple-100 text-[10px] font-bold uppercase tracking-wider border border-purple-400/30">
                  Money Receipt
                </span>
              </div>
              <p className="text-xs text-purple-100/80">
                {isBN
                  ? 'গ্রাহকের কিস্তি গ্রহণ করুন, বকেয়া সমন্বয় করুন এবং মানি রিসিট প্রিন্ট করুন'
                  : 'Collect EMI installment payments, update schedules, and generate official money receipts'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onSwitchToCashSale && (
              <button
                type="button"
                onClick={onSwitchToCashSale}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/20 transition-all cursor-pointer"
                title="Switch to Cash Sale"
              >
                <DollarSign className="w-3.5 h-3.5 text-emerald-200" />
                <span>{isBN ? 'নগদ বিক্রয়' : 'Cash Sale'}</span>
              </button>
            )}

            {onSwitchToDueSale && (
              <button
                type="button"
                onClick={onSwitchToDueSale}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/20 transition-all cursor-pointer"
                title="Switch to Due / Installment Sale"
              >
                <FileText className="w-3.5 h-3.5 text-blue-200" />
                <span>{isBN ? 'কিস্তি বিক্রয়' : 'New Installment Sale'}</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/50">
          {/* Section 1: Customer / Agreement Selector */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-purple-600" />
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  {isBN ? '১. কিস্তি চুক্তি বা গ্রাহক খুঁজুন' : '1. Select Active Installment Agreement'}
                </h3>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isBN ? 'চুক্তি নং বা গ্রাহকের নাম লিখুন...' : 'Search agreement no or customer...'}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Agreements Horizontal Cards Selector */}
            {filteredSales.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                {isBN ? 'কোনো বকেয়া কিস্তি চুক্তি পাওয়া যায়নি' : 'No active installment agreements found.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-48 overflow-y-auto p-1">
                {filteredSales.map((sale) => {
                  const isSelected = selectedSaleId === sale.id;
                  const nextDue = sale.schedules.find(s => s.status !== 'Paid');
                  return (
                    <button
                      key={sale.id}
                      type="button"
                      onClick={() => handleSelectSale(sale)}
                      className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-purple-50/80 border-purple-500 ring-2 ring-purple-400/30 shadow-xs'
                          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <span className="font-mono font-black text-xs text-purple-700">
                          {sale.agreementNo}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                          Due: {sym}{sale.remainingDue.toLocaleString()}
                        </span>
                      </div>
                      <div className="font-bold text-xs text-slate-900 mt-1">
                        {sale.customerName}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {sale.productDetails}
                      </div>
                      <div className="mt-2 pt-1 border-t border-slate-100 flex justify-between text-[10px] text-slate-400 font-mono">
                        <span>EMI: {sym}{sale.schedules[0]?.amount || Math.round((sale.totalPayable - sale.downPayment) / Math.max(1, sale.installmentCount))}/M</span>
                        <span>Next: {nextDue?.dueDate || 'Cleared'}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section 2: Selected Agreement Live Details & Installment Schedule Breakdown */}
          {selectedSale && (
            <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-purple-600" />
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                    {isBN ? '২. কিস্তি সিডিউল ও বকেয়া স্ট্যাটাস' : '2. Installment Schedule & Outstanding Status'}
                  </h3>
                </div>
                <div className="text-xs font-mono font-bold text-slate-700">
                  {selectedSale.customerName} • {selectedSale.customerPhone}
                </div>
              </div>

              {/* Progress Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-400">মোট পণ্যের মূল্য</div>
                  <div className="text-sm font-mono font-black text-slate-800">
                    {sym}{selectedSale.totalProductPrice.toLocaleString()}
                  </div>
                </div>
                <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
                  <div className="text-[10px] font-bold uppercase text-emerald-600">মোট আদায় হয়েছে</div>
                  <div className="text-sm font-mono font-black text-emerald-700">
                    {sym}{(selectedSale.downPayment + selectedSale.totalPaid).toLocaleString()}
                  </div>
                </div>
                <div className="p-2.5 bg-rose-50 rounded-xl border border-rose-200">
                  <div className="text-[10px] font-bold uppercase text-rose-600">বর্তমান বকেয়া (Due)</div>
                  <div className="text-sm font-mono font-black text-rose-700">
                    {sym}{selectedSale.remainingDue.toLocaleString()}
                  </div>
                </div>
                <div className="p-2.5 bg-purple-50 rounded-xl border border-purple-200">
                  <div className="text-[10px] font-bold uppercase text-purple-600">মাসিক কিস্তি হার</div>
                  <div className="text-sm font-mono font-black text-purple-800">
                    {sym}{(selectedSale.schedules[0]?.amount || Math.round((selectedSale.totalPayable - selectedSale.downPayment) / Math.max(1, selectedSale.installmentCount))).toLocaleString()} /মাস
                  </div>
                </div>
              </div>

              {/* Interactive Schedules Grid */}
              <div>
                <div className="text-[11px] font-bold text-slate-700 mb-2">
                  {isBN ? 'কোন কিস্তির টাকা গ্রহণ করতে চান? (ক্লিক করুন)' : 'Select Installment To Collect:'}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                  {selectedSale.schedules.map((sch) => {
                    const isSelected = selectedInstallmentNo === sch.installmentNo;
                    const isPaid = sch.status === 'Paid';
                    const isPastDue = new Date() > new Date(sch.dueDate) && !isPaid;

                    let bgStyle = 'bg-slate-50 border-slate-200';
                    if (isPaid) bgStyle = 'bg-emerald-50 border-emerald-300 text-emerald-800';
                    else if (isPastDue) bgStyle = 'bg-rose-50 border-rose-300 text-rose-800';
                    else if (isSelected) bgStyle = 'bg-purple-100 border-purple-500 ring-2 ring-purple-400';

                    return (
                      <button
                        key={sch.installmentNo}
                        type="button"
                        onClick={() => handleInstallmentScheduleClick(sch)}
                        className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${bgStyle}`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-bold">
                          <span>#{sch.installmentNo}</span>
                          <span className={`px-1 rounded text-[9px] ${isPaid ? 'bg-emerald-200 text-emerald-900 font-bold' : isPastDue ? 'bg-rose-200 text-rose-900 font-bold' : 'bg-slate-200 text-slate-700'}`}>
                            {sch.status}
                          </span>
                        </div>
                        <div className="text-xs font-mono font-black mt-1">
                          {sym}{sch.amount.toLocaleString()}
                        </div>
                        <div className="text-[9px] font-mono text-slate-400 mt-0.5">
                          {sch.dueDate}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Section 3: Collection Voucher Details & Settlement */}
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <CreditCard className="w-4 h-4 text-purple-600" />
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                {isBN ? '৩. টাকা গ্রহণ ও রশিদ তৈরি (Payment Particulars)' : '3. Payment & Money Receipt'}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? 'আদায়ের কিস্তি নং' : 'Installment No'}
                </label>
                <select
                  value={selectedInstallmentNo}
                  onChange={(e) => setSelectedInstallmentNo(parseInt(e.target.value) || 1)}
                  className="w-full text-xs font-bold text-purple-700 px-3 py-2 bg-purple-50/50 border border-purple-200 rounded-lg"
                >
                  {selectedSale?.schedules.map(s => (
                    <option key={s.installmentNo} value={s.installmentNo}>
                      Installment #{s.installmentNo} ({sym}{s.amount}) - {s.status}
                    </option>
                  ))}
                  {!selectedSale && <option value="1">Installment #1</option>}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? 'আদায়কৃত কিস্তির মূল টাকা' : 'Collection Amount *'}
                </label>
                <div className="relative">
                  <span className="absolute left-2.5 top-2 text-xs font-mono font-bold text-slate-400">{sym}</span>
                  <input
                    type="number"
                    value={collectionAmount}
                    onChange={(e) => setCollectionAmount(parseFloat(e.target.value) || 0)}
                    className="w-full pl-6 pr-3 py-1.5 text-sm font-mono font-black text-purple-900 bg-purple-50/50 border border-purple-300 rounded-lg focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? 'বিলম্ব ফি / জরিমানা (+)' : 'Late Fee / Penalty (+)'}
                </label>
                <input
                  type="number"
                  value={lateFee}
                  onChange={(e) => setLateFee(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs font-mono px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? 'ছাড় / মওকুফ (-)' : 'Waiver / Discount (-)'}
                </label>
                <input
                  type="number"
                  value={discountWaiver}
                  onChange={(e) => setDiscountWaiver(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs font-mono px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? 'পরিশোধ মাধ্যম' : 'Payment Mode'}
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full text-xs font-semibold px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="Cash">Cash in Hand</option>
                  <option value="bKash">bKash Merchant</option>
                  <option value="Nagad">Nagad</option>
                  <option value="Bank Transfer">Bank Deposit</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? 'জমার ব্যাংক/ক্যাশ অ্যাকাউন্ট' : 'Deposit Account'}
                </label>
                <select
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="w-full text-xs font-semibold px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg"
                >
                  {accounts.map(acc => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} (Bal: {sym}{acc.balance.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBN ? 'চেক/ট্রানজেকশন রেফারেন্স' : 'Trx ID / Reference'}
                </label>
                <input
                  type="text"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder="e.g. bKash TrxID or Slip #"
                  className="w-full text-xs px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            {/* Total Net Collection Highlight */}
            <div className="bg-gradient-to-r from-purple-900 to-indigo-950 text-white rounded-xl p-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-purple-200 font-bold uppercase">
                  {isBN ? 'মোট প্রাপ্ত অর্থ (Net Collected Amount)' : 'Net Received for Money Receipt'}
                </div>
                <div className="text-2xl font-mono font-black text-purple-300 mt-0.5">
                  {sym}{netCollection.toLocaleString()}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="smsAlert"
                  checked={sendSmsNotification}
                  onChange={(e) => setSendSmsNotification(e.target.checked)}
                  className="w-4 h-4 text-purple-600 rounded"
                />
                <label htmlFor="smsAlert" className="text-xs text-purple-100 cursor-pointer flex items-center gap-1">
                  <Send className="w-3 h-3 text-purple-300" />
                  <span>{isBN ? 'গ্রাহককে SMS নিশ্চিতকরণ পাঠান' : 'Send SMS Confirmation'}</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="bg-slate-100 border-t border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-300 transition-all cursor-pointer"
          >
            {isBN ? 'বাতিল' : 'Cancel'}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSaveCollection(false)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl shadow-xs transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{isBN ? 'রশিদ সংরক্ষণ' : 'Save Voucher'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveCollection(true)}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-md shadow-purple-600/20 transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{isBN ? 'সংরক্ষণ ও মানি রিসিট প্রিন্ট' : 'Save & Print Receipt'}</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
