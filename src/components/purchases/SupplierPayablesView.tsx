import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Search,
  Plus,
  Building,
  Phone,
  Calendar,
  CreditCard,
  CheckCircle,
  AlertCircle,
  FileText,
  Printer,
  Trash2,
  Truck,
  TrendingDown,
  ChevronRight
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { SupplierPaymentRecord, PurchaseInvoice, Supplier } from '../../types';
import { PaySupplierModal } from './PaySupplierModal';
import { useLanguage } from '../../context/LanguageContext';
import { printSupplierPaymentVoucher, printTableReport } from '../../utils/printUtility';

export const SupplierPayablesView: React.FC = () => {
  const { language } = useLanguage();
  const isBN = language === 'BN';

  const [activeTab, setActiveTab] = useState<'bills' | 'vouchers' | 'suppliers'>('bills');
  const [payments, setPayments] = useState<SupplierPaymentRecord[]>([]);
  const [purchaseBills, setPurchaseBills] = useState<PurchaseInvoice[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'DUE_ONLY' | 'PAID'>('ALL');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | undefined>();
  const [selectedPurchaseId, setSelectedPurchaseId] = useState<string | undefined>();

  const settings = ERPStore.getSettings();
  const symbol = settings.currencySymbol || '৳';

  const loadData = () => {
    setPayments(ERPStore.getSupplierPayments());
    setPurchaseBills(ERPStore.getPurchaseInvoices());
    setSuppliers(ERPStore.getSuppliers());
  };

  useEffect(() => {
    loadData();
    const handleUpdate = () => loadData();
    window.addEventListener('erp_database_updated', handleUpdate);
    return () => window.removeEventListener('erp_database_updated', handleUpdate);
  }, []);

  // Summary Metrics
  const totalPayables = suppliers.reduce((sum, s) => sum + (s.totalDue || 0), 0);
  const totalDisbursed = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const totalDueBills = purchaseBills.filter(p => (p.dueAmount || 0) > 0);
  const suppliersWithDue = suppliers.filter(s => (s.totalDue || 0) > 0);

  // Filtered Lists
  const filteredBills = purchaseBills.filter(bill => {
    const matchSearch =
      bill.purchaseNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      bill.supplierName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (bill.supplierPhone && bill.supplierPhone.includes(searchTerm));

    if (!matchSearch) return false;
    if (filterType === 'DUE_ONLY') return (bill.dueAmount || 0) > 0;
    if (filterType === 'PAID') return bill.paymentStatus === 'Paid';
    return true;
  });

  const filteredPayments = payments.filter(p => {
    const matchSearch =
      p.paymentNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.supplierName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.purchaseInvoiceNumber && p.purchaseInvoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchSearch;
  });

  const filteredSuppliers = suppliers.filter(s => {
    const matchSearch =
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.phone.includes(searchTerm);
    if (!matchSearch) return false;
    if (filterType === 'DUE_ONLY') return (s.totalDue || 0) > 0;
    return true;
  });

  const handleOpenPayModal = (supId?: string, purId?: string) => {
    setSelectedSupplierId(supId);
    setSelectedPurchaseId(purId);
    setIsModalOpen(true);
  };

  const handleDeletePayment = (id: string, payNo: string) => {
    if (confirm(isBN ? `আপনি কি সত্যিই ভাউচার ${payNo} মুছে ফেলতে চান? এটি অ্যাকাউন্টের ব্যালেন্স ও বিল বকেয়া পুনরায় সমন্বয় করবে।` : `Are you sure you want to delete payment voucher ${payNo}? This will revert account balances and supplier bill dues.`)) {
      ERPStore.deleteSupplierPayment(id);
      loadData();
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-100">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {isBN ? 'সাপ্লায়ার দেনা ও বিল পরিশোধ' : 'Accounts Payable & Supplier Payments'}
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                {isBN ? 'সরবরাহকারী ও ভেন্ডরদের বকেয়া বিল, দেনার তালিকা এবং পরিশোধিত ভাউচার ব্যবস্থাপনা' : 'Manage vendor purchase bills, supplier accounts payable dues, and disbursement payment vouchers'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{isBN ? 'রিপোর্ট প্রিন্ট' : 'Print Report'}</span>
          </button>
          <button
            onClick={() => handleOpenPayModal()}
            className="px-4 py-2 bg-gradient-to-r from-indigo-700 to-slate-900 hover:from-indigo-800 hover:to-black text-white text-xs font-extrabold rounded-xl shadow-sm hover:shadow flex items-center gap-2 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isBN ? 'সাপ্লায়ার পেমেন্ট দিন' : 'Pay Supplier / Disburse'}</span>
          </button>
        </div>
      </div>

      {/* Analytics KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {isBN ? 'মোট সাপ্লায়ার দেনা' : 'Total Accounts Payable'}
            </span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-rose-600">
            {symbol} {totalPayables.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-medium">
            {suppliersWithDue.length} {isBN ? 'জন সাপ্লায়ারের কাছে দেনা রয়েছে' : 'suppliers with unpaid balance'}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {isBN ? 'মোট পরিশোধিত পেমেন্ট' : 'Total Payments Disbursed'}
            </span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600">
            {symbol} {totalDisbursed.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-medium">
            {payments.length} {isBN ? 'টি পেমেন্ট ভাউচার ইস্যু হয়েছে' : 'disbursement vouchers issued'}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {isBN ? 'বকেয়া ক্রয় বিল' : 'Unpaid Purchase Bills'}
            </span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-amber-600">
            {totalDueBills.length}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-medium">
            {isBN ? 'টি বিলে বকেয়া বিদ্যমান' : 'bills with outstanding dues'}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {isBN ? 'নিবন্ধিত ভেন্ডর' : 'Registered Vendors'}
            </span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Building className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-900">
            {suppliers.length}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-medium">
            {isBN ? 'সকল পার্টনার ভেন্ডর' : 'total active supplier partners'}
          </div>
        </div>
      </div>

      {/* Tabs & Search Filter Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Tab Navigation */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              onClick={() => setActiveTab('bills')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'bills'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isBN ? 'পারচেস বিল ও দেনা তালিকা' : 'Purchase Bills & Dues'} ({purchaseBills.filter(p => p.dueAmount > 0).length})
            </button>
            <button
              onClick={() => setActiveTab('vouchers')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'vouchers'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isBN ? 'পরিশোধিত ভাউচার ইতিহাস' : 'Payment Vouchers History'} ({payments.length})
            </button>
            <button
              onClick={() => setActiveTab('suppliers')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'suppliers'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isBN ? 'সাপ্লায়ার ব্যালেন্স সামারি' : 'Vendor Balance Summary'} ({suppliers.filter(s => s.totalDue > 0).length})
            </button>
          </div>

          {/* Search & Filter Dropdown */}
          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 md:w-64">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder={isBN ? 'খুঁজুন (সাপ্লায়ার/কোম্পানি/বিল নং)...' : 'Search supplier, company, bill #...'}
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <select
              value={filterType}
              onChange={e => setFilterType(e.target.value as any)}
              className="p-2 border border-slate-200 rounded-xl text-xs font-bold bg-slate-50 focus:bg-white text-slate-700 focus:outline-none"
            >
              <option value="ALL">{isBN ? 'সকল বিল' : 'All Bills'}</option>
              <option value="DUE_ONLY">{isBN ? 'শুধুমাত্র বকেয়া বিল' : 'Unpaid Dues Only'}</option>
              <option value="PAID">{isBN ? 'পরিশোধিত বিল' : 'Settled Bills'}</option>
            </select>
          </div>
        </div>

        {/* Tab 1: Purchase Bills */}
        {activeTab === 'bills' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                  <th className="py-3 px-4">{isBN ? 'বিল #' : 'Bill #'}</th>
                  <th className="py-3 px-4">{isBN ? 'তারিখ' : 'Date'}</th>
                  <th className="py-3 px-4">{isBN ? 'সাপ্লায়ার / ভেন্ডর' : 'Supplier'}</th>
                  <th className="py-3 px-4">{isBN ? 'মোট বিল' : 'Grand Total'}</th>
                  <th className="py-3 px-4">{isBN ? 'পরিশোধিত' : 'Paid'}</th>
                  <th className="py-3 px-4">{isBN ? 'বকেয়া দেনা' : 'Due Amount'}</th>
                  <th className="py-3 px-4">{isBN ? 'অবস্থা' : 'Status'}</th>
                  <th className="py-3 px-4 text-right">{isBN ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredBills.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400 text-xs font-medium">
                      {isBN ? 'কোনো পারচেস বিল পাওয়া যায়নি' : 'No purchase bills found.'}
                    </td>
                  </tr>
                ) : (
                  filteredBills.map(bill => (
                    <tr key={bill.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-bold text-indigo-700">
                        {bill.purchaseNumber}
                      </td>
                      <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                        {bill.date}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 block">{bill.supplierName}</span>
                        <span className="text-[11px] text-slate-500">{bill.supplierPhone}</span>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-800">
                        {symbol} {bill.grandTotal.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-bold text-emerald-600">
                        {symbol} {bill.paidAmount.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-black text-rose-600">
                        {symbol} {bill.dueAmount.toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            bill.paymentStatus === 'Paid'
                              ? 'bg-emerald-100 text-emerald-700'
                              : bill.paymentStatus === 'Partial'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {bill.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {bill.dueAmount > 0 ? (
                          <button
                            onClick={() => handleOpenPayModal(bill.supplierId, bill.id)}
                            className="px-3 py-1 bg-indigo-50 hover:bg-indigo-700 text-indigo-700 hover:text-white border border-indigo-200 hover:border-transparent font-bold rounded-lg text-xs transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            <DollarSign className="w-3.5 h-3.5" />
                            <span>{isBN ? 'বিল পরিশোধ' : 'Pay Bill'}</span>
                          </button>
                        ) : (
                          <span className="text-emerald-600 font-bold text-[11px] flex items-center justify-end gap-1">
                            <CheckCircle className="w-3.5 h-3.5" />
                            {isBN ? 'পরিশোধিত' : 'Settled'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Vouchers History */}
        {activeTab === 'vouchers' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                  <th className="py-3 px-4">{isBN ? 'ভাউচার #' : 'Voucher #'}</th>
                  <th className="py-3 px-4">{isBN ? 'তারিখ' : 'Date'}</th>
                  <th className="py-3 px-4">{isBN ? 'সাপ্লায়ার' : 'Supplier'}</th>
                  <th className="py-3 px-4">{isBN ? 'বিল #' : 'Purchase Bill'}</th>
                  <th className="py-3 px-4">{isBN ? 'ধরন' : 'Type'}</th>
                  <th className="py-3 px-4">{isBN ? 'মাধ্যম' : 'Method'}</th>
                  <th className="py-3 px-4">{isBN ? 'অ্যাকাউন্ট' : 'Paid From Account'}</th>
                  <th className="py-3 px-4">{isBN ? 'টাকার পরিমাণ' : 'Amount'}</th>
                  <th className="py-3 px-4">{isBN ? 'পরিশোধকারী' : 'Paid By'}</th>
                  <th className="py-3 px-4 text-right">{isBN ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-slate-400 text-xs font-medium">
                      {isBN ? 'কোনো পেমেন্ট ভাউচার পাওয়া যায়নি' : 'No disbursement vouchers found.'}
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map(pay => (
                    <tr key={pay.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {pay.paymentNumber}
                      </td>
                      <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                        {pay.date}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 block">{pay.supplierName}</span>
                        <span className="text-[11px] text-slate-500">{pay.supplierPhone}</span>
                      </td>
                      <td className="py-3 px-4 text-indigo-600 font-medium">
                        {pay.purchaseInvoiceNumber || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                          {pay.paymentType}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-700">
                        {pay.paymentMethod}
                      </td>
                      <td className="py-3 px-4 text-slate-600 text-[11px]">
                        {pay.accountName}
                      </td>
                      <td className="py-3 px-4 font-black text-rose-600 text-sm">
                        {symbol} {pay.amount.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-slate-500 text-[11px]">
                        {pay.paidBy || 'Staff'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => {
                              const sup = suppliers.find(s => s.id === pay.supplierId || s.supplierId === pay.supplierId);
                              const pur = purchaseBills.find(p => p.id === pay.purchaseInvoiceId || p.purchaseNumber === pay.purchaseInvoiceNumber);
                              printSupplierPaymentVoucher(pay, settings, sup, pur);
                            }}
                            className="p-1.5 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                            title={isBN ? 'ভাউচার প্রিন্ট করুন' : 'Print Payment Voucher'}
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeletePayment(pay.id, pay.paymentNumber)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete Voucher"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Suppliers Summary */}
        {activeTab === 'suppliers' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                  <th className="py-3 px-4">{isBN ? 'সাপ্লায়ার ও কোম্পানি' : 'Supplier & Company'}</th>
                  <th className="py-3 px-4">{isBN ? 'মোবাইল নম্বর' : 'Phone'}</th>
                  <th className="py-3 px-4">{isBN ? 'ঠিকানা' : 'Address'}</th>
                  <th className="py-3 px-4">{isBN ? 'মোট ক্রয়' : 'Total Purchases'}</th>
                  <th className="py-3 px-4">{isBN ? 'মোট পরিশোধ' : 'Total Paid'}</th>
                  <th className="py-3 px-4">{isBN ? 'মোট বাকি দেনা' : 'Total Outstanding Payable'}</th>
                  <th className="py-3 px-4 text-right">{isBN ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredSuppliers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400 text-xs font-medium">
                      {isBN ? 'কোনো সাপ্লায়ার পাওয়া যায়নি' : 'No suppliers found.'}
                    </td>
                  </tr>
                ) : (
                  filteredSuppliers.map(sup => (
                    <tr key={sup.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 block">{sup.name}</span>
                        <span className="text-[11px] text-slate-500">{sup.company}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-mono">
                        {sup.phone}
                      </td>
                      <td className="py-3 px-4 text-slate-500 text-[11px]">
                        {sup.address || '—'}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-800">
                        {symbol} {sup.totalPurchases.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-bold text-emerald-600">
                        {symbol} {sup.totalPaid.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-black text-rose-600">
                        {symbol} {sup.totalDue.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {sup.totalDue > 0 ? (
                          <button
                            onClick={() => handleOpenPayModal(sup.id)}
                            className="px-3 py-1 bg-indigo-50 hover:bg-indigo-700 text-indigo-700 hover:text-white border border-indigo-200 hover:border-transparent font-bold rounded-lg text-xs transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            <DollarSign className="w-3.5 h-3.5" />
                            <span>{isBN ? 'দেনা পরিশোধ' : 'Pay Vendor'}</span>
                          </button>
                        ) : (
                          <span className="text-slate-400 text-[11px] font-bold">
                            {isBN ? 'পরিশোধিত' : 'No Due'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pay Supplier Modal */}
      <PaySupplierModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onPaymentRecorded={loadData}
        preSelectedSupplierId={selectedSupplierId}
        preSelectedPurchaseId={selectedPurchaseId}
      />
    </div>
  );
};
