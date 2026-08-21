import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  DollarSign,
  Building,
  CreditCard,
  Calendar,
  CheckCircle2,
  FileText,
  Printer,
  Truck,
  Search,
  ChevronDown,
  Check
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { PaymentMethod, Supplier, PurchaseInvoice, Account } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { printSupplierPaymentVoucher } from '../../utils/printUtility';

interface PaySupplierModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPaymentRecorded?: () => void;
  preSelectedSupplierId?: string;
  preSelectedPurchaseId?: string;
}

export const PaySupplierModal: React.FC<PaySupplierModalProps> = ({
  isOpen,
  onClose,
  onPaymentRecorded,
  preSelectedSupplierId,
  preSelectedPurchaseId
}) => {
  const { language } = useLanguage();
  const isBN = language === 'BN';

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchaseBills, setPurchaseBills] = useState<PurchaseInvoice[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const settings = ERPStore.getSettings();
  const symbol = settings.currencySymbol || '৳';

  const [supplierId, setSupplierId] = useState<string>('');
  const [purchaseInvoiceId, setPurchaseInvoiceId] = useState<string>('');
  const [paymentType, setPaymentType] = useState<'Bill Payment' | 'Due Clearance' | 'Advance' | 'Partial Payment'>('Bill Payment');
  const [amount, setAmount] = useState<number | ''>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [accountId, setAccountId] = useState<string>('');
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState<string>('');
  const [isSuccessVoucherOpen, setIsSuccessVoucherOpen] = useState(false);
  const [lastVoucher, setLastVoucher] = useState<any>(null);

  // Supplier search state
  const [supplierSearch, setSupplierSearch] = useState<string>('');
  const [isSupplierDropdownOpen, setIsSupplierDropdownOpen] = useState<boolean>(false);
  const [supplierFilterTab, setSupplierFilterTab] = useState<'ALL' | 'DUE_ONLY'>('ALL');
  const supplierDropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      const allSups = ERPStore.getSuppliers();
      const allPurchases = ERPStore.getPurchaseInvoices();
      const allAccs = ERPStore.getAccounts();

      setSuppliers(allSups);
      setPurchaseBills(allPurchases);
      setAccounts(allAccs);
      setSupplierSearch('');
      setIsSupplierDropdownOpen(false);

      // Account default
      if (allAccs.length > 0 && !accountId) {
        const defaultAcc = allAccs.find(a => a.name.toLowerCase().includes('bank')) || allAccs[0];
        setAccountId(defaultAcc.id);
      }

      // Preselection
      const targetSupId = preSelectedSupplierId || (allSups[0]?.id || '');
      setSupplierId(targetSupId);

      if (preSelectedPurchaseId) {
        setPurchaseInvoiceId(preSelectedPurchaseId);
        const pur = allPurchases.find(p => p.id === preSelectedPurchaseId || p.purchaseNumber === preSelectedPurchaseId);
        if (pur) {
          setAmount(pur.dueAmount);
          setPaymentType('Bill Payment');
        }
      } else if (targetSupId) {
        const supBills = allPurchases.filter(p => (p.supplierId === targetSupId) && p.dueAmount > 0);
        if (supBills.length > 0) {
          setPurchaseInvoiceId(supBills[0].id);
          setAmount(supBills[0].dueAmount);
        } else {
          const sup = allSups.find(s => s.id === targetSupId);
          if (sup && sup.totalDue > 0) {
            setAmount(sup.totalDue);
            setPaymentType('Due Clearance');
          } else {
            setAmount('');
          }
          setPurchaseInvoiceId('');
        }
      }
    }
  }, [isOpen, preSelectedSupplierId, preSelectedPurchaseId]);

  // Click outside to close supplier dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (supplierDropdownRef.current && !supplierDropdownRef.current.contains(event.target as Node)) {
        setIsSupplierDropdownOpen(false);
      }
    };
    if (isSupplierDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isSupplierDropdownOpen]);

  if (!isOpen) return null;

  const selectedSupplier = suppliers.find(s => s.id === supplierId || s.supplierId === supplierId);
  const supplierDueBills = purchaseBills.filter(
    p => (p.supplierId === supplierId || p.supplierName === selectedSupplier?.name) && p.dueAmount > 0
  );
  const selectedPurchase = purchaseBills.find(p => p.id === purchaseInvoiceId);
  const selectedAccount = accounts.find(a => a.id === accountId);

  // Filtered suppliers
  const filteredSuppliers = suppliers.filter(s => {
    const q = supplierSearch.trim().toLowerCase();
    const matchesSearch = !q ||
      s.name.toLowerCase().includes(q) ||
      (s.company && s.company.toLowerCase().includes(q)) ||
      (s.phone && s.phone.toLowerCase().includes(q)) ||
      (s.supplierId && s.supplierId.toLowerCase().includes(q));

    if (!matchesSearch) return false;
    if (supplierFilterTab === 'DUE_ONLY') {
      return (s.totalDue || 0) > 0;
    }
    return true;
  });

  const handleSupplierChange = (newSupId: string) => {
    setSupplierId(newSupId);
    setIsSupplierDropdownOpen(false);
    setSupplierSearch('');

    const sup = suppliers.find(s => s.id === newSupId || s.supplierId === newSupId);
    const bills = purchaseBills.filter(p => (p.supplierId === newSupId || p.supplierName === sup?.name) && p.dueAmount > 0);
    if (bills.length > 0) {
      setPurchaseInvoiceId(bills[0].id);
      setAmount(bills[0].dueAmount);
      setPaymentType('Bill Payment');
    } else if (sup && sup.totalDue > 0) {
      setPurchaseInvoiceId('');
      setAmount(sup.totalDue);
      setPaymentType('Due Clearance');
    } else {
      setPurchaseInvoiceId('');
      setAmount('');
    }
  };

  const handleBillChange = (newBillId: string) => {
    setPurchaseInvoiceId(newBillId);
    const bill = purchaseBills.find(p => p.id === newBillId);
    if (bill) {
      setAmount(bill.dueAmount);
      setPaymentType('Bill Payment');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!supplierId) {
      alert(isBN ? 'অনুগ্রহ করে সরবরাহকারী নির্বাচন করুন।' : 'Please select a supplier.');
      return;
    }
    if (!numAmount || numAmount <= 0) {
      alert(isBN ? 'সঠিক টাকার পরিমাণ লিখুন।' : 'Please enter a valid positive payment amount.');
      return;
    }
    if (!accountId) {
      alert(isBN ? 'পরিশোধের ব্যাংক/ক্যাশ অ্যাকাউন্ট নির্বাচন করুন।' : 'Please select an account to pay from.');
      return;
    }

    if (selectedAccount && selectedAccount.balance < numAmount) {
      const proceed = confirm(
        isBN
          ? `সতর্কতা: নির্বাচিত অ্যাকাউন্টে ব্যালেন্স রয়েছে ${symbol}${selectedAccount.balance.toLocaleString()}, তবে পরিশোধ করতে যাচ্ছেন ${symbol}${numAmount.toLocaleString()}। আপনি কি চালিয়ে যেতে চান?`
          : `Warning: Selected account balance is ${symbol}${selectedAccount.balance.toLocaleString()}, but paying ${symbol}${numAmount.toLocaleString()}. Proceed anyway?`
      );
      if (!proceed) return;
    }

    const recorded = ERPStore.recordSupplierPayment({
      supplierId,
      purchaseInvoiceId: purchaseInvoiceId || undefined,
      paymentType,
      amount: numAmount,
      paymentMethod,
      accountId,
      referenceNumber: referenceNumber || undefined,
      notes: notes || undefined,
      date
    });

    setLastVoucher(recorded);
    setIsSuccessVoucherOpen(true);

    if (onPaymentRecorded) {
      onPaymentRecorded();
    }
  };

  const handleCloseAll = () => {
    setIsSuccessVoucherOpen(false);
    setLastVoucher(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-500/20 rounded-xl border border-emerald-400/30">
              <Truck className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-extrabold text-base tracking-wide">
                {isBN ? 'সাপ্লায়ার / ভেন্ডর দেনা পরিশোধ (পেমেন্ট ভাউচার)' : 'Disburse Supplier / Vendor Payment'}
              </h3>
              <p className="text-xs text-slate-300">
                {isBN ? 'সরবরাহকারী বা ভেন্ডরের বকেয়া বিল পরিশোধ করে ক্যাশ/ব্যাংক থেকে ছাড় দিন' : 'Disburse payments against vendor purchase bills to update accounts payable ledger'}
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

        {!isSuccessVoucherOpen ? (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
            {/* Step 1: Supplier & Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Searchable Supplier Dropdown */}
              <div className="relative" ref={supplierDropdownRef}>
                <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <Building className="w-3.5 h-3.5 text-indigo-600" />
                    {isBN ? 'সাপ্লায়ার / ভেন্ডর নির্বাচন করুন *' : 'Select Supplier / Vendor *'}
                  </span>
                  {selectedSupplier && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsSupplierDropdownOpen(true);
                        setTimeout(() => searchInputRef.current?.focus(), 50);
                      }}
                      className="text-[11px] text-indigo-600 hover:text-indigo-800 font-bold hover:underline cursor-pointer flex items-center gap-0.5"
                    >
                      <Search className="w-3 h-3" />
                      <span>{isBN ? 'খুঁজুন' : 'Search / Change'}</span>
                    </button>
                  )}
                </label>

                {/* Selected Supplier Trigger */}
                <div
                  onClick={() => {
                    setIsSupplierDropdownOpen(!isSupplierDropdownOpen);
                    if (!isSupplierDropdownOpen) {
                      setTimeout(() => searchInputRef.current?.focus(), 50);
                    }
                  }}
                  className={`w-full p-2.5 border rounded-xl bg-slate-50 hover:bg-white transition-all cursor-pointer flex items-center justify-between gap-2 shadow-2xs ${
                    isSupplierDropdownOpen
                      ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-white'
                      : 'border-slate-300 hover:border-slate-400'
                  }`}
                >
                  {selectedSupplier ? (
                    <div className="flex items-center gap-2 overflow-hidden">
                      <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 font-black flex items-center justify-center text-xs shrink-0">
                        {selectedSupplier.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="overflow-hidden leading-tight">
                        <div className="font-bold text-slate-900 truncate flex items-center gap-1.5">
                          <span>{selectedSupplier.name}</span>
                          <span className="text-[10px] font-semibold text-indigo-800 bg-indigo-50 border border-indigo-200 px-1.5 py-0.2 rounded">
                            {selectedSupplier.company}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-medium truncate flex items-center gap-1">
                          <span>{selectedSupplier.phone}</span>
                          {selectedSupplier.totalDue > 0 ? (
                            <span className="text-rose-600 font-bold">• Payable: {symbol}{selectedSupplier.totalDue.toLocaleString()}</span>
                          ) : (
                            <span className="text-emerald-600 font-semibold">• No Due</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <span className="text-slate-400 font-medium">
                      {isBN ? 'সরবরাহকারীর নাম বা কোম্পানি খুঁজুন...' : 'Search supplier name or company...'}
                    </span>
                  )}
                  <div className="flex items-center gap-1 shrink-0 text-slate-400">
                    <ChevronDown className={`w-4 h-4 transition-transform duration-150 ${isSupplierDropdownOpen ? 'rotate-180 text-indigo-600' : ''}`} />
                  </div>
                </div>

                {/* Floating Search Popover */}
                {isSupplierDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-white rounded-xl shadow-xl border border-slate-200 p-2 space-y-2 animate-in fade-in zoom-in-95 duration-100">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={supplierSearch}
                        onChange={e => setSupplierSearch(e.target.value)}
                        placeholder={isBN ? 'সাপ্লায়ার নাম, কোম্পানি বা ফোন লিখুন...' : 'Search name, company, or phone...'}
                        className="w-full pl-8 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        onClick={e => e.stopPropagation()}
                      />
                      {supplierSearch && (
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setSupplierSearch('');
                            searchInputRef.current?.focus();
                          }}
                          className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 p-0.5 rounded-md hover:bg-slate-100"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {/* Filter tabs */}
                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100 px-1 text-slate-500">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setSupplierFilterTab('ALL');
                          }}
                          className={`px-2 py-0.5 rounded font-bold transition-colors cursor-pointer ${
                            supplierFilterTab === 'ALL'
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'text-slate-500 hover:bg-slate-100'
                          }`}
                        >
                          {isBN ? 'সকল (' : 'All ('}{suppliers.length})
                        </button>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setSupplierFilterTab('DUE_ONLY');
                          }}
                          className={`px-2 py-0.5 rounded font-bold transition-colors cursor-pointer ${
                            supplierFilterTab === 'DUE_ONLY'
                              ? 'bg-rose-50 text-rose-700'
                              : 'text-slate-500 hover:bg-slate-100'
                          }`}
                        >
                          {isBN ? 'দেনা আছে (' : 'With Payables ('}{suppliers.filter(s => s.totalDue > 0).length})
                        </button>
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {filteredSuppliers.length} {isBN ? 'জন' : 'found'}
                      </span>
                    </div>

                    {/* Supplier Results List */}
                    <div className="max-h-56 overflow-y-auto space-y-1 divide-y divide-slate-50">
                      {filteredSuppliers.length === 0 ? (
                        <div className="py-6 text-center text-slate-400 text-xs">
                          <p className="font-semibold">{isBN ? 'কোনো সরবরাহকারী পাওয়া যায়নি' : 'No suppliers matched'}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {isBN ? `"${supplierSearch}" এর জন্য কোনো ফলাফল নেই` : `No records for "${supplierSearch}"`}
                          </p>
                        </div>
                      ) : (
                        filteredSuppliers.map(sup => {
                          const isSelected = sup.id === supplierId;
                          const hasDue = (sup.totalDue || 0) > 0;
                          return (
                            <div
                              key={sup.id}
                              onClick={e => {
                                e.stopPropagation();
                                handleSupplierChange(sup.id);
                              }}
                              className={`p-2 rounded-lg cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                                isSelected
                                  ? 'bg-indigo-50/90 border border-indigo-200'
                                  : 'hover:bg-slate-100/80'
                              }`}
                            >
                              <div className="flex items-center gap-2 overflow-hidden">
                                <div
                                  className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                                    isSelected
                                      ? 'bg-indigo-600 text-white'
                                      : hasDue
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-slate-200 text-slate-700'
                                  }`}
                                >
                                  {sup.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="truncate">
                                  <div className="font-bold text-slate-900 truncate flex items-center gap-1.5">
                                    <span>{sup.name}</span>
                                    <span className="text-[10px] font-medium text-slate-500">
                                      ({sup.company})
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-slate-500 font-mono">
                                    {sup.phone}
                                  </div>
                                </div>
                              </div>

                              <div className="text-right shrink-0 flex items-center gap-1.5">
                                <div>
                                  {hasDue ? (
                                    <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-black block">
                                      {symbol}{sup.totalDue.toLocaleString()}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400 text-[10px] font-bold block">
                                      {isBN ? 'দেনা নেই' : 'Settled'}
                                    </span>
                                  )}
                                </div>
                                {isSelected && (
                                  <Check className="w-4 h-4 text-indigo-600 shrink-0" />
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

              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                  {isBN ? 'পরিশোধের তারিখ *' : 'Payment Date *'}
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl font-medium bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  required
                />
              </div>
            </div>

            {/* Supplier Due Status Banner */}
            {selectedSupplier && (
              <div className="p-3.5 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] text-amber-900 font-bold block">
                    {selectedSupplier.name} ({selectedSupplier.company}) • {selectedSupplier.phone}
                  </span>
                  <span className="text-xs text-slate-600 font-medium">
                    {isBN ? 'মোট ক্রয় বিল:' : 'Total Purchases:'} {symbol} {selectedSupplier.totalPurchases.toLocaleString()} | {isBN ? 'পরিশোধিত:' : 'Paid:'} {symbol} {selectedSupplier.totalPaid.toLocaleString()}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-amber-700 font-bold uppercase tracking-wider block">
                    {isBN ? 'মোট বকেয়া দেনা' : 'Current Payable Due'}
                  </span>
                  <span className="text-base font-black text-rose-600">
                    {symbol} {selectedSupplier.totalDue.toLocaleString()}
                  </span>
                </div>
              </div>
            )}

            {/* Step 2: Linked Purchase Bill & Payment Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-indigo-600" />
                  {isBN ? 'নির্দিষ্ট পারচেস বিল (যদি থাকে)' : 'Link Purchase Bill (Optional)'}
                </label>
                <select
                  value={purchaseInvoiceId}
                  onChange={e => handleBillChange(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl font-medium bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="">{isBN ? 'সাধারণ সাপ্লায়ার বকেয়া সমন্বয়' : 'General Supplier Due Clearance'}</option>
                  {supplierDueBills.map(bill => (
                    <option key={bill.id} value={bill.id}>
                      {bill.purchaseNumber} (Due: {symbol}{bill.dueAmount.toLocaleString()} / Total: {symbol}{bill.grandTotal.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {isBN ? 'পরিশোধের ধরন *' : 'Disbursal Type *'}
                </label>
                <select
                  value={paymentType}
                  onChange={e => setPaymentType(e.target.value as any)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl font-bold bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="Bill Payment">{isBN ? 'বিল পরিশোধ (Bill Payment)' : 'Bill Payment'}</option>
                  <option value="Due Clearance">{isBN ? 'বকেয়া দেনা নিষ্পত্তি (Due Clearance)' : 'Due Clearance'}</option>
                  <option value="Partial Payment">{isBN ? 'আংশিক পরিশোধ (Partial Payment)' : 'Partial Payment'}</option>
                  <option value="Advance">{isBN ? 'অগ্রিম প্রদান (Vendor Advance)' : 'Vendor Advance'}</option>
                </select>
              </div>
            </div>

            {/* Step 3: Amount & Reference */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-indigo-600" />
                    {isBN ? 'পরিশোধের টাকার পরিমাণ *' : 'Payment Amount *'}
                  </label>
                  {selectedSupplier && selectedSupplier.totalDue > 0 && (
                    <button
                      type="button"
                      onClick={() => setAmount(selectedPurchase ? selectedPurchase.dueAmount : selectedSupplier.totalDue)}
                      className="text-[11px] text-indigo-600 font-bold hover:underline cursor-pointer"
                    >
                      {isBN ? 'সম্পূর্ণ দেনা বসান' : 'Pay Full Due'} ({symbol}{(selectedPurchase ? selectedPurchase.dueAmount : selectedSupplier.totalDue).toLocaleString()})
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
                    className="w-full pl-8 pr-3 py-2.5 border border-slate-300 rounded-xl font-extrabold text-base text-slate-900 bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {isBN ? 'চেক নং / EFT / স্লিপ রেফারেন্স' : 'Cheque # / Bank Ref / Slip No.'}
                </label>
                <input
                  type="text"
                  value={referenceNumber}
                  onChange={e => setReferenceNumber(e.target.value)}
                  placeholder="e.g. CHQ-990021 / EFT-Transcom"
                  className="w-full p-2.5 border border-slate-300 rounded-xl font-medium bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Step 4: Pay From Account & Payment Method */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                  <Building className="w-3.5 h-3.5 text-indigo-600" />
                  {isBN ? 'পরিশোধ হবে কোন অ্যাকাউন্ট থেকে? *' : 'Disburse From Account *'}
                </label>
                <select
                  value={accountId}
                  onChange={e => setAccountId(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl font-bold bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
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
                  <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
                  {isBN ? 'পেমেন্ট মাধ্যম *' : 'Payment Method *'}
                </label>
                <select
                  value={paymentMethod}
                  onChange={e => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl font-bold bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="Bank Transfer">Bank Transfer (ব্যাংক ট্রান্সফার)</option>
                  <option value="Cash">Cash (নগদ)</option>
                  <option value="bKash">bKash (বিকাশ)</option>
                  <option value="Nagad">Nagad (নগদ)</option>
                  <option value="Card">Debit / Credit Card</option>
                  <option value="Rocket">Rocket</option>
                  <option value="Other">Cheque / Other</option>
                </select>
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {isBN ? 'বিবরণ / নোট' : 'Disbursement Notes / Remarks'}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder={isBN ? 'সরবরাহকারীকে দেওয়া পেমেন্টের বিবরণ বা নোট...' : 'Vendor voucher memo, clearing details...'}
                className="w-full p-2.5 border border-slate-300 rounded-xl font-medium bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-100 transition-colors cursor-pointer"
              >
                {isBN ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold shadow-md flex items-center gap-2 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>{isBN ? 'পেমেন্ট নিশ্চিত করুন' : 'Confirm Disbursal'}</span>
              </button>
            </div>
          </form>
        ) : (
          /* Payment Voucher Success View */
          <div className="p-6 space-y-5 text-center">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h4 className="text-xl font-black text-slate-900">
                {isBN ? 'সরবরাহকারী পেমেন্ট সফল হয়েছে!' : 'Vendor Payment Disbursed Successfully!'}
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                {isBN ? 'সাপ্লায়ার লেজার, ক্রয় বিল ব্যালেন্স এবং ব্যাংক/ক্যাশ অ্যাকাউন্ট হালনাগাদ করা হয়েছে।' : 'Supplier due balance, purchase invoice, and paying account balance updated.'}
              </p>
            </div>

            {/* Printable Voucher Card */}
            {lastVoucher && (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-left text-xs space-y-3 font-medium">
                <div className="flex justify-between items-center border-b border-slate-200 pb-2.5">
                  <div>
                    <span className="font-extrabold text-sm text-slate-800">{settings.companyName}</span>
                    <span className="block text-[11px] text-slate-500">Official Payment Disbursement Voucher</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-indigo-600 text-xs">{lastVoucher.paymentNumber}</span>
                    <span className="block text-[11px] text-slate-500">{lastVoucher.date}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-slate-700">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">{isBN ? 'সাপ্লায়ার / ভেন্ডর' : 'Payee Vendor'}</span>
                    <span className="font-bold text-slate-900">{lastVoucher.supplierName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">{isBN ? 'পরিশোধের মাধ্যম' : 'Method'}</span>
                    <span className="font-bold text-slate-900">{lastVoucher.paymentMethod}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">{isBN ? 'পরিশোধিত অ্যাকাউন্ট' : 'Paid From Account'}</span>
                    <span className="font-bold text-slate-900">{lastVoucher.accountName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">{isBN ? 'রেফারেন্স / চেক নং' : 'Reference'}</span>
                    <span className="font-bold text-slate-900">{lastVoucher.referenceNumber || 'N/A'}</span>
                  </div>
                </div>

                <div className="border-t border-dashed border-slate-300 pt-3 flex justify-between items-center">
                  <span className="text-sm font-extrabold text-slate-900">{isBN ? 'মোট পরিশোধিত টাকা:' : 'Amount Disbursed:'}</span>
                  <span className="text-xl font-black text-emerald-600">
                    {symbol} {lastVoucher.amount.toLocaleString()}
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (lastVoucher) {
                    const sup = suppliers.find(s => s.id === lastVoucher.supplierId || s.supplierId === lastVoucher.supplierId);
                    const pur = purchaseBills.find(p => p.id === lastVoucher.purchaseInvoiceId || p.purchaseNumber === lastVoucher.purchaseInvoiceNumber);
                    printSupplierPaymentVoucher(lastVoucher, settings, sup, pur);
                  }
                }}
                className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
              >
                <Printer className="w-4 h-4 text-indigo-600" />
                <span>{isBN ? 'ভাউচার প্রিন্ট করুন' : 'Print Voucher'}</span>
              </button>
              <button
                type="button"
                onClick={handleCloseAll}
                className="px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-extrabold shadow-md transition-all cursor-pointer"
              >
                <span>{isBN ? 'সম্পন্ন (বন্ধ করুন)' : 'Done'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
