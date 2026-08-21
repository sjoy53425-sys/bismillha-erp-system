import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  CreditCard,
  DollarSign,
  User,
  Calendar,
  Building,
  CheckCircle2,
  FileText,
  Clock,
  Sparkles,
  Printer,
  ChevronRight,
  ChevronDown,
  Search,
  Check,
  Filter,
  UserCheck,
  AlertCircle
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { PaymentMethod, Customer, SaleInvoice, Account } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { printCustomerPaymentReceipt, printInvoice, printInstallmentSchedule } from '../../utils/printUtility';

interface ReceiveCustomerPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess?: () => void;
  preSelectedCustomerId?: string;
  preSelectedInvoiceId?: string;
}

export const ReceiveCustomerPaymentModal: React.FC<ReceiveCustomerPaymentModalProps> = ({
  isOpen,
  onClose,
  onPaymentSuccess,
  preSelectedCustomerId,
  preSelectedInvoiceId
}) => {
  const { language } = useLanguage();
  const isBN = language === 'BN';

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [invoices, setInvoices] = useState<SaleInvoice[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const settings = ERPStore.getSettings();
  const symbol = settings.currencySymbol || '৳';

  const [customerId, setCustomerId] = useState<string>('');
  const [invoiceId, setInvoiceId] = useState<string>('');
  const [paymentType, setPaymentType] = useState<'Installment' | 'Due Collection' | 'Advance' | 'Full Settlement'>('Installment');
  const [amount, setAmount] = useState<number | ''>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bKash');
  const [accountId, setAccountId] = useState<string>('');
  const [installmentMonthIndex, setInstallmentMonthIndex] = useState<number>(1);
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState<string>('');
  const [isSuccessReceiptOpen, setIsSuccessReceiptOpen] = useState(false);
  const [lastReceipt, setLastReceipt] = useState<any>(null);

  // Customer search & dropdown state
  const [customerSearch, setCustomerSearch] = useState<string>('');
  const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState<boolean>(false);
  const [customerFilterTab, setCustomerFilterTab] = useState<'ALL' | 'DUE_ONLY'>('ALL');
  const customerDropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      const allCusts = ERPStore.getCustomers();
      const allInvs = ERPStore.getSaleInvoices();
      const allAccs = ERPStore.getAccounts();
      setCustomers(allCusts);
      setInvoices(allInvs);
      setAccounts(allAccs);
      setCustomerSearch('');
      setIsCustomerDropdownOpen(false);

      // Set initial account
      if (allAccs.length > 0 && !accountId) {
        const defaultAcc = allAccs.find(a => a.name.toLowerCase().includes('cash')) || allAccs[0];
        setAccountId(defaultAcc.id);
      }

      // Handle pre-selection
      const targetCustId = preSelectedCustomerId || (allCusts[0]?.id || '');
      setCustomerId(targetCustId);

      if (preSelectedInvoiceId) {
        setInvoiceId(preSelectedInvoiceId);
        const inv = allInvs.find(i => i.id === preSelectedInvoiceId || i.invoiceNumber === preSelectedInvoiceId);
        if (inv) {
          if (inv.installmentMonths && inv.monthlyInstallment) {
            setPaymentType('Installment');
            setAmount(inv.monthlyInstallment);
          } else {
            setPaymentType('Due Collection');
            setAmount(inv.dueAmount);
          }
        }
      } else if (targetCustId) {
        const custInvs = allInvs.filter(i => (i.customerId === targetCustId) && i.dueAmount > 0);
        if (custInvs.length > 0) {
          const firstDue = custInvs[0];
          setInvoiceId(firstDue.id);
          if (firstDue.installmentMonths && firstDue.monthlyInstallment) {
            setPaymentType('Installment');
            setAmount(firstDue.monthlyInstallment);
          } else {
            setPaymentType('Due Collection');
            setAmount(firstDue.dueAmount);
          }
        } else {
          setInvoiceId('');
          setAmount('');
        }
      }
    }
  }, [isOpen, preSelectedCustomerId, preSelectedInvoiceId]);

  // Click outside to close customer search dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (customerDropdownRef.current && !customerDropdownRef.current.contains(event.target as Node)) {
        setIsCustomerDropdownOpen(false);
      }
    };
    if (isCustomerDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isCustomerDropdownOpen]);

  if (!isOpen) return null;

  const selectedCustomer = customers.find(c => c.id === customerId || c.customerId === customerId);
  const customerDueInvoices = invoices.filter(
    i => (i.customerId === customerId || i.customerName === selectedCustomer?.name) && i.dueAmount > 0
  );
  const selectedInvoice = invoices.find(i => i.id === invoiceId);

  // Filtered customer list for search dropdown
  const filteredCustomers = customers.filter(c => {
    const q = customerSearch.trim().toLowerCase();
    const matchesSearch = !q ||
      c.name.toLowerCase().includes(q) ||
      (c.phone && c.phone.toLowerCase().includes(q)) ||
      (c.customerId && c.customerId.toLowerCase().includes(q)) ||
      (c.email && c.email.toLowerCase().includes(q));

    if (!matchesSearch) return false;
    if (customerFilterTab === 'DUE_ONLY') {
      return (c.totalDue || 0) > 0;
    }
    return true;
  });

  const handleCustomerChange = (newCustId: string) => {
    setCustomerId(newCustId);
    setIsCustomerDropdownOpen(false);
    setCustomerSearch('');

    const cust = customers.find(c => c.id === newCustId || c.customerId === newCustId);
    const custInvs = invoices.filter(i => (i.customerId === newCustId || i.customerName === cust?.name) && i.dueAmount > 0);
    if (custInvs.length > 0) {
      const inv = custInvs[0];
      setInvoiceId(inv.id);
      if (inv.installmentMonths && inv.monthlyInstallment) {
        setPaymentType('Installment');
        setAmount(inv.monthlyInstallment);
      } else {
        setPaymentType('Due Collection');
        setAmount(inv.dueAmount);
      }
    } else {
      setInvoiceId('');
      setAmount('');
    }
  };

  const handleInvoiceChange = (newInvId: string) => {
    setInvoiceId(newInvId);
    const inv = invoices.find(i => i.id === newInvId);
    if (inv) {
      if (inv.installmentMonths && inv.monthlyInstallment) {
        setPaymentType('Installment');
        setAmount(inv.monthlyInstallment);
      } else {
        setPaymentType('Due Collection');
        setAmount(inv.dueAmount);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!customerId) {
      alert(isBN ? 'অনুগ্রহ করে গ্রাহক নির্বাচন করুন।' : 'Please select a customer.');
      return;
    }
    if (!numAmount || numAmount <= 0) {
      alert(isBN ? 'সঠিক টাকার পরিমাণ লিখুন।' : 'Please enter a valid positive payment amount.');
      return;
    }
    if (!accountId) {
      alert(isBN ? 'জমা হওয়ার ব্যাংক/ক্যাশ অ্যাকাউন্ট নির্বাচন করুন।' : 'Please select an account for deposit.');
      return;
    }

    const recorded = ERPStore.recordCustomerPayment({
      customerId,
      invoiceId: invoiceId || undefined,
      paymentType,
      amount: numAmount,
      paymentMethod,
      accountId,
      installmentMonthIndex: paymentType === 'Installment' ? installmentMonthIndex : undefined,
      referenceNumber: referenceNumber || undefined,
      notes: notes || undefined,
      date
    });

    setLastReceipt(recorded);
    setIsSuccessReceiptOpen(true);

    if (onPaymentSuccess) {
      onPaymentSuccess();
    }
  };

  const handleCloseAll = () => {
    setIsSuccessReceiptOpen(false);
    setLastReceipt(null);
    onClose();
  };

  const handlePrintReceipt = () => {
    if (lastReceipt) {
      const cust = customers.find(c => c.id === lastReceipt.customerId || c.customerId === lastReceipt.customerId);
      const inv = invoices.find(i => i.id === lastReceipt.invoiceId || i.invoiceNumber === lastReceipt.invoiceNumber);
      printCustomerPaymentReceipt(lastReceipt, settings, cust, inv);
    }
  };

  const handlePrintUpdatedInvoice = () => {
    const inv = invoices.find(i => i.id === invoiceId || i.invoiceNumber === lastReceipt?.invoiceNumber);
    if (inv) {
      printInvoice(inv, settings);
    }
  };

  const handlePrintInstallmentLedger = () => {
    const inv = invoices.find(i => i.id === invoiceId || i.invoiceNumber === lastReceipt?.invoiceNumber);
    if (inv) {
      const allPayments = ERPStore.getCustomerPayments();
      const cust = customers.find(c => c.id === inv.customerId || c.customerId === inv.customerId);
      printInstallmentSchedule(inv, allPayments, settings, cust);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-visible my-6 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-900 text-white flex items-center justify-between rounded-t-2xl">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/10 rounded-xl">
              <DollarSign className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="font-extrabold text-base tracking-wide">
                {isBN ? 'গ্রাহক কিস্তি ও বকেয়া আদায় (পেমেন্ট গ্রহণ)' : 'Receive Customer Installment / Due Payment'}
              </h3>
              <p className="text-xs text-blue-200">
                {isBN ? 'গ্রাহক খুঁজে কিস্তি বা বকেয়া আদায় করে ক্যাশ/ব্যাংক এবং লেজারে যুক্ত করুন' : 'Search customer to collect monthly EMI or due payment into bank/cash accounts'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isSuccessReceiptOpen ? (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
            {/* Step 1: Customer Selection & Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Searchable Customer Dropdown */}
              <div className="relative" ref={customerDropdownRef}>
                <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-blue-600" />
                    {isBN ? 'গ্রাহক নির্বাচন করুন *' : 'Select Customer *'}
                  </span>
                  {selectedCustomer && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomerDropdownOpen(true);
                        setTimeout(() => searchInputRef.current?.focus(), 50);
                      }}
                      className="text-[11px] text-blue-600 hover:text-blue-800 font-bold hover:underline cursor-pointer flex items-center gap-0.5"
                    >
                      <Search className="w-3 h-3" />
                      <span>{isBN ? 'গ্রাহক খুঁজুন' : 'Search / Change'}</span>
                    </button>
                  )}
                </label>

                {/* Selected Customer Trigger Box */}
                <div
                  onClick={() => {
                    setIsCustomerDropdownOpen(!isCustomerDropdownOpen);
                    if (!isCustomerDropdownOpen) {
                      setTimeout(() => searchInputRef.current?.focus(), 50);
                    }
                  }}
                  className={`w-full p-2.5 border rounded-xl bg-slate-50 hover:bg-white transition-all cursor-pointer flex items-center justify-between gap-2 shadow-2xs ${
                    isCustomerDropdownOpen
                      ? 'border-blue-500 ring-2 ring-blue-500/20 bg-white'
                      : 'border-slate-300 hover:border-slate-400'
                  }`}
                >
                  {selectedCustomer ? (
                    <div className="flex items-center gap-2 overflow-hidden">
                      <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 font-black flex items-center justify-center text-xs shrink-0">
                        {selectedCustomer.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="overflow-hidden leading-tight">
                        <div className="font-bold text-slate-900 truncate flex items-center gap-1.5">
                          <span>{selectedCustomer.name}</span>
                          {selectedCustomer.customerId && (
                            <span className="text-[10px] font-mono px-1.5 py-0.2 bg-slate-200 text-slate-700 rounded font-semibold">
                              {selectedCustomer.customerId}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 font-medium truncate flex items-center gap-1">
                          <span>{selectedCustomer.phone}</span>
                          {selectedCustomer.totalDue > 0 ? (
                            <span className="text-rose-600 font-bold">• Due: {symbol}{selectedCustomer.totalDue.toLocaleString()}</span>
                          ) : (
                            <span className="text-emerald-600 font-semibold">• No Due</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <span className="text-slate-400 font-medium">
                      {isBN ? 'নাম বা ফোন নম্বর দিয়ে গ্রাহক খুঁজুন...' : 'Search customer by name or phone...'}
                    </span>
                  )}
                  <div className="flex items-center gap-1 shrink-0 text-slate-400">
                    <ChevronDown className={`w-4 h-4 transition-transform duration-150 ${isCustomerDropdownOpen ? 'rotate-180 text-blue-600' : ''}`} />
                  </div>
                </div>

                {/* Dropdown Floating Search Popover */}
                {isCustomerDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-white rounded-xl shadow-xl border border-slate-200 p-2 space-y-2 animate-in fade-in zoom-in-95 duration-100">
                    {/* Search Input Box */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={customerSearch}
                        onChange={e => setCustomerSearch(e.target.value)}
                        placeholder={isBN ? 'গ্রাহকের নাম, মোবাইল বা আইডি লিখুন...' : 'Search name, phone, or customer ID...'}
                        className="w-full pl-8 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        onClick={e => e.stopPropagation()}
                      />
                      {customerSearch && (
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setCustomerSearch('');
                            searchInputRef.current?.focus();
                          }}
                          className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 p-0.5 rounded-md hover:bg-slate-100"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {/* Filter Tabs */}
                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100 px-1 text-slate-500">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setCustomerFilterTab('ALL');
                          }}
                          className={`px-2 py-0.5 rounded font-bold transition-colors cursor-pointer ${
                            customerFilterTab === 'ALL'
                              ? 'bg-blue-50 text-blue-700'
                              : 'text-slate-500 hover:bg-slate-100'
                          }`}
                        >
                          {isBN ? 'সকল (' : 'All ('}{customers.length})
                        </button>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setCustomerFilterTab('DUE_ONLY');
                          }}
                          className={`px-2 py-0.5 rounded font-bold transition-colors cursor-pointer ${
                            customerFilterTab === 'DUE_ONLY'
                              ? 'bg-rose-50 text-rose-700'
                              : 'text-slate-500 hover:bg-slate-100'
                          }`}
                        >
                          {isBN ? 'শুধুমাত্র বাকি (' : 'With Dues ('}{customers.filter(c => c.totalDue > 0).length})
                        </button>
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {filteredCustomers.length} {isBN ? 'জন' : 'found'}
                      </span>
                    </div>

                    {/* Customer Results List */}
                    <div className="max-h-56 overflow-y-auto space-y-1 divide-y divide-slate-50">
                      {filteredCustomers.length === 0 ? (
                        <div className="py-6 text-center text-slate-400 text-xs">
                          <p className="font-semibold">{isBN ? 'কোনো গ্রাহক পাওয়া যায়নি' : 'No customers matched'}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {isBN ? `"${customerSearch}" এর জন্য কোনো ফলাফল নেই` : `No records for "${customerSearch}"`}
                          </p>
                        </div>
                      ) : (
                        filteredCustomers.map(cust => {
                          const isSelected = cust.id === customerId;
                          const hasDue = (cust.totalDue || 0) > 0;
                          return (
                            <div
                              key={cust.id}
                              onClick={e => {
                                e.stopPropagation();
                                handleCustomerChange(cust.id);
                              }}
                              className={`p-2 rounded-lg cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                                isSelected
                                  ? 'bg-blue-50/90 border border-blue-200'
                                  : 'hover:bg-slate-100/80'
                              }`}
                            >
                              <div className="flex items-center gap-2 overflow-hidden">
                                <div
                                  className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                                    isSelected
                                      ? 'bg-blue-600 text-white'
                                      : hasDue
                                      ? 'bg-rose-100 text-rose-700'
                                      : 'bg-slate-200 text-slate-700'
                                  }`}
                                >
                                  {cust.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="truncate">
                                  <div className="font-bold text-slate-900 truncate flex items-center gap-1.5">
                                    <span>{cust.name}</span>
                                    {cust.customerId && (
                                      <span className="text-[10px] font-mono px-1 py-0.2 bg-slate-100 text-slate-600 rounded">
                                        {cust.customerId}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-500 font-mono">
                                    {cust.phone}
                                  </div>
                                </div>
                              </div>

                              <div className="text-right shrink-0 flex items-center gap-1.5">
                                <div>
                                  {hasDue ? (
                                    <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-black block">
                                      {symbol}{cust.totalDue.toLocaleString()}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400 text-[10px] font-bold block">
                                      {isBN ? 'বাকি নেই' : 'Settled'}
                                    </span>
                                  )}
                                </div>
                                {isSelected && (
                                  <Check className="w-4 h-4 text-blue-600 shrink-0" />
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Date Field */}
              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-blue-600" />
                  {isBN ? 'আদায়ের তারিখ *' : 'Collection Date *'}
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl font-medium bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  required
                />
              </div>
            </div>

            {/* Customer Due Status Banner */}
            {selectedCustomer && (
              <div className="p-3.5 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 rounded-xl flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-blue-900 font-bold block">
                      {selectedCustomer.name}
                    </span>
                    {selectedCustomer.customerId && (
                      <span className="text-[10px] font-mono bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-bold">
                        {selectedCustomer.customerId}
                      </span>
                    )}
                    <span className="text-[11px] text-slate-600 font-medium">
                      • {selectedCustomer.phone}
                    </span>
                  </div>
                  <span className="text-xs text-slate-600 font-medium">
                    {isBN ? 'মোট ক্রয়:' : 'Total Purchases:'} {symbol} {selectedCustomer.totalSales.toLocaleString()} | {isBN ? 'পরিশোধিত:' : 'Paid:'} {symbol} {selectedCustomer.totalPaid.toLocaleString()}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">
                    {isBN ? 'বর্তমান মোট বকেয়া' : 'Current Due Balance'}
                  </span>
                  <span className="text-base font-black text-rose-600">
                    {symbol} {selectedCustomer.totalDue.toLocaleString()}
                  </span>
                </div>
              </div>
            )}

            {/* Step 2: Linked Invoice & Payment Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  {isBN ? 'নির্দিষ্ট ইনভয়েস (যদি থাকে)' : 'Link Invoice / EMI Plan'}
                </label>
                <select
                  value={invoiceId}
                  onChange={e => handleInvoiceChange(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl font-medium bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="">{isBN ? 'সকল বকেয়া হিসাবের সমন্বয়' : 'General Customer Due Balance'}</option>
                  {customerDueInvoices.map(inv => (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoiceNumber} (Due: {symbol}{inv.dueAmount.toLocaleString()}) {inv.installmentMonths ? `• ${inv.installmentMonths}M EMI` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {isBN ? 'পেমেন্টের ধরন *' : 'Payment Type *'}
                </label>
                <select
                  value={paymentType}
                  onChange={e => setPaymentType(e.target.value as any)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl font-bold bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="Installment">{isBN ? 'মাসিক কিস্তি (Monthly Installment / EMI)' : 'Monthly Installment (EMI)'}</option>
                  <option value="Due Collection">{isBN ? 'বকেয়া আদায় (Due Collection)' : 'Due Collection'}</option>
                  <option value="Full Settlement">{isBN ? 'পূর্ণাঙ্গ বকেয়া পরিশোধ (Full Settlement)' : 'Full Settlement'}</option>
                  <option value="Advance">{isBN ? 'অগ্রিম গ্রহণ (Advance Deposit)' : 'Advance Deposit'}</option>
                </select>
              </div>
            </div>

            {/* Quick Installment Helper if linked invoice has EMI */}
            {selectedInvoice && selectedInvoice.installmentMonths && selectedInvoice.monthlyInstallment && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  <div>
                    <span className="font-bold text-emerald-900 block">
                      {isBN ? 'মাসিক কিস্তি স্কিম সক্রিয়:' : 'Active Monthly Installment Plan:'}
                    </span>
                    <span className="text-emerald-700">
                      {selectedInvoice.installmentMonths} {isBN ? 'মাসিক কিস্তি' : 'Months'} @ {symbol} {selectedInvoice.monthlyInstallment.toLocaleString()} / {isBN ? 'মাস' : 'month'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAmount(selectedInvoice.monthlyInstallment || 0);
                    setPaymentType('Installment');
                  }}
                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow-xs cursor-pointer text-[11px]"
                >
                  {isBN ? '১ কিস্তির টাকা বসান' : 'Apply 1 Installment'}
                </button>
              </div>
            )}

            {/* Step 3: Amount & Month Index */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-blue-600" />
                    {isBN ? 'আদায়কৃত টাকা *' : 'Received Amount *'}
                  </label>
                  {selectedInvoice && selectedInvoice.dueAmount > 0 && (
                    <button
                      type="button"
                      onClick={() => setAmount(selectedInvoice.dueAmount)}
                      className="text-[11px] text-blue-600 font-bold hover:underline cursor-pointer"
                    >
                      {isBN ? 'সম্পূর্ণ বকেয়া বসান' : 'Full Due'} ({symbol}{selectedInvoice.dueAmount.toLocaleString()})
                    </button>
                  )}
                </div>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 font-bold text-slate-400 text-sm">
                    {symbol}
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={amount}
                    onChange={e => setAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="0.00"
                    className="w-full pl-8 pr-3 py-2.5 border border-slate-300 rounded-xl font-extrabold text-base text-slate-900 bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              {paymentType === 'Installment' ? (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {isBN ? 'কিস্তি নম্বর (কয় নম্বর কিস্তি?)' : 'Installment Number (e.g. 1st, 2nd)'}
                  </label>
                  <select
                    value={installmentMonthIndex}
                    onChange={e => setInstallmentMonthIndex(Number(e.target.value))}
                    className="w-full p-2.5 border border-slate-300 rounded-xl font-bold bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 18, 24].map(num => (
                      <option key={num} value={num}>
                        {isBN ? `${num} নং কিস্তি` : `Installment #${num}`}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {isBN ? 'ট্রানজেকশন / রেফারেন্স নম্বর' : 'Reference / Trx ID / Slip #'}
                  </label>
                  <input
                    type="text"
                    value={referenceNumber}
                    onChange={e => setReferenceNumber(e.target.value)}
                    placeholder="e.g. TRX-BK9988 or Cheque #1234"
                    className="w-full p-2.5 border border-slate-300 rounded-xl font-medium bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* Step 4: Deposit Account & Payment Method */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                  <Building className="w-3.5 h-3.5 text-blue-600" />
                  {isBN ? 'জমা হওয়ার অ্যাকাউন্ট (ক্যাশ/ব্যাংক) *' : 'Deposit Into Account *'}
                </label>
                <select
                  value={accountId}
                  onChange={e => setAccountId(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl font-bold bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  required
                >
                  {accounts.map(acc => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} — Balance: {symbol} {acc.balance.toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5 text-blue-600" />
                  {isBN ? 'পেমেন্ট মেথড *' : 'Payment Method *'}
                </label>
                <select
                  value={paymentMethod}
                  onChange={e => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl font-bold bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="Cash">Cash (নগদ)</option>
                  <option value="bKash">bKash (বিকাশ)</option>
                  <option value="Nagad">Nagad (নগদ ওয়ালেট)</option>
                  <option value="Rocket">Rocket (রকেট)</option>
                  <option value="Bank Transfer">Bank Transfer (ব্যাংক ট্রান্সফার)</option>
                  <option value="Card">POS Card (ডেবিট/ক্রেডিট কার্ড)</option>
                </select>
              </div>
            </div>

            {/* Step 5: Remarks / Notes */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {isBN ? 'মন্তব্য বা অতিরিক্ত নোট' : 'Remarks / Payment Notes'}
              </label>
              <input
                type="text"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder={isBN ? 'যেমন: নগদ কালেকশন অথবা রসিদ মন্তব্য...' : 'e.g. Collected at showroom or bank deposit slip'}
                className="w-full p-2.5 border border-slate-300 rounded-xl font-medium bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            {/* Modal Actions Footer */}
            <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-slate-600 hover:text-slate-900 font-bold text-xs rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                {isBN ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isBN ? 'টাকা গ্রহণ করুন ও রসিদ তৈরি করুন' : 'Confirm & Issue Money Receipt'}</span>
              </button>
            </div>
          </form>
        ) : (
          /* Success Receipt View */
          <div className="p-6 space-y-5 text-center">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h4 className="text-lg font-black text-slate-900">
                {isBN ? 'পেমেন্ট সফলভাবে গ্রহণ করা হয়েছে!' : 'Payment Successfully Collected!'}
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                {isBN ? 'মানি রসিদ তৈরি হয়েছে এবং হিসাব খতিয়ানে জমা হয়েছে' : 'Money receipt issued & ledger updated immediately'}
              </p>
            </div>

            {/* Printable Receipt Card */}
            {lastReceipt && (
              <div id="customer-payment-receipt" className="bg-slate-50 p-5 rounded-2xl border border-slate-200 text-left space-y-3 text-xs max-w-md mx-auto">
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <span className="font-bold text-slate-500">{isBN ? 'মানি রসিদ নম্বর' : 'Receipt Number'}</span>
                  <span className="font-mono font-black text-blue-700">{lastReceipt.receiptNumber}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">{isBN ? 'তারিখ' : 'Date'}</span>
                  <span className="font-medium text-slate-800">{lastReceipt.date}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">{isBN ? 'গ্রাহকের নাম' : 'Customer'}</span>
                  <span className="font-bold text-slate-900">{lastReceipt.customerName}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">{isBN ? 'পেমেন্টের ধরন' : 'Type'}</span>
                  <span className="font-bold text-indigo-700">
                    {lastReceipt.paymentType} {lastReceipt.installmentMonthIndex ? `(#${lastReceipt.installmentMonthIndex})` : ''}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">{isBN ? 'পেমেন্ট মেথড' : 'Method'}</span>
                  <span className="font-medium text-slate-800">{lastReceipt.paymentMethod}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">{isBN ? 'জমা অ্যাকাউন্ট' : 'Deposit Account'}</span>
                  <span className="font-medium text-slate-800">{lastReceipt.accountName}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                  <span className="font-extrabold text-slate-900 text-sm">{isBN ? 'মোট আদায়কৃত টাকা' : 'Total Amount'}</span>
                  <span className="font-black text-emerald-600 text-lg">
                    {symbol} {lastReceipt.amount.toLocaleString()}
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={handlePrintReceipt}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span>{isBN ? 'মানি রসিদ প্রিন্ট করুন' : 'Print Money Receipt'}</span>
              </button>

              {(invoiceId || lastReceipt?.invoiceNumber) && (
                <>
                  <button
                    type="button"
                    onClick={handlePrintUpdatedInvoice}
                    className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-blue-700 font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                  >
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span>{isBN ? 'আপডেটেড ইনভয়েস প্রিন্ট' : 'Print Updated Invoice'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePrintInstallmentLedger}
                    className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-indigo-700 font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                  >
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <span>{isBN ? 'কিস্তি শিডিউল প্রিন্ট' : 'Print EMI Schedule'}</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={handleCloseAll}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl text-xs cursor-pointer shadow-xs transition-colors"
              >
                {isBN ? 'সম্পন্ন করুন' : 'Done / Close'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
