import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Search,
  Plus,
  Filter,
  ArrowUpRight,
  User,
  Phone,
  Calendar,
  CreditCard,
  Building,
  CheckCircle,
  Clock,
  AlertCircle,
  FileText,
  Download,
  Printer,
  Trash2,
  Receipt,
  Sparkles,
  ChevronRight,
  TrendingUp,
  Wallet,
  Eye,
  X,
  AlertTriangle,
  Layers,
  ChevronDown
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { CustomerPaymentRecord, SaleInvoice, Customer } from '../../types';
import { ReceiveCustomerPaymentModal } from './ReceiveCustomerPaymentModal';
import { InvoiceDetailPrintModal } from './InvoiceDetailPrintModal';
import { useLanguage } from '../../context/LanguageContext';
import {
  printTableReport,
  printInvoice,
  printCustomerPaymentReceipt,
  printInstallmentSchedule,
  printCustomerProfile
} from '../../utils/printUtility';

export interface InstallmentScheduleItem {
  monthIndex: number;
  dueDate: string;
  amount: number;
  paid: number;
  due: number;
  status: 'Paid' | 'Partial' | 'Overdue' | 'Upcoming';
  receiptNumber?: string;
  paymentDate?: string;
}

export function computeInstallmentSchedule(
  invoice: SaleInvoice,
  payments: CustomerPaymentRecord[]
): InstallmentScheduleItem[] {
  if (!invoice.installmentMonths || invoice.installmentMonths <= 0) return [];

  const months = invoice.installmentMonths;
  const monthlyAmount =
    invoice.monthlyInstallment ||
    Math.round(
      (invoice.grandTotal - (invoice.downPayment || invoice.paidAmount || 0)) / months
    );
  const invoiceDate = new Date(invoice.date || new Date().toISOString().split('T')[0]);

  const linkedPayments = payments.filter(
    p => p.invoiceId === invoice.id || p.invoiceNumber === invoice.invoiceNumber
  );

  return Array.from({ length: months }, (_, idx) => {
    const monthIndex = idx + 1;
    const dueDate = new Date(invoiceDate);
    dueDate.setMonth(dueDate.getMonth() + monthIndex);
    const dueDateStr = dueDate.toISOString().split('T')[0];
    const isPastDue = new Date() > dueDate;

    // Payments recorded explicitly for this month index
    const matchedPay = linkedPayments.find(p => p.installmentMonthIndex === monthIndex);
    const paid = matchedPay ? matchedPay.amount : 0;
    const due = Math.max(0, monthlyAmount - paid);

    let status: 'Paid' | 'Partial' | 'Overdue' | 'Upcoming' = 'Upcoming';
    if (paid >= monthlyAmount) {
      status = 'Paid';
    } else if (paid > 0) {
      status = 'Partial';
    } else if (isPastDue) {
      status = 'Overdue';
    }

    return {
      monthIndex,
      dueDate: dueDateStr,
      amount: monthlyAmount,
      paid,
      due,
      status,
      receiptNumber: matchedPay?.receiptNumber,
      paymentDate: matchedPay?.date
    };
  });
}

export const CustomerReceivablesView: React.FC = () => {
  const { language } = useLanguage();
  const isBN = language === 'BN';

  const [activeTab, setActiveTab] = useState<'invoices' | 'receipts' | 'customers'>('invoices');
  const [payments, setPayments] = useState<CustomerPaymentRecord[]>([]);
  const [invoices, setInvoices] = useState<SaleInvoice[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'INSTALLMENT' | 'DUE_ONLY'>('ALL');

  const [isReceiveModalOpen, setIsReceiveModalOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | undefined>();
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | undefined>();

  // Modals for Detailed Viewing & Printing
  const [printInvoiceId, setPrintInvoiceId] = useState<string | null>(null);
  const [selectedEmiInvoice, setSelectedEmiInvoice] = useState<SaleInvoice | null>(null);

  const settings = ERPStore.getSettings();
  const symbol = settings.currencySymbol || '৳';

  const loadData = () => {
    setPayments(ERPStore.getCustomerPayments());
    setInvoices(ERPStore.getSaleInvoices());
    setCustomers(ERPStore.getCustomers());
  };

  useEffect(() => {
    loadData();
    const handleUpdate = () => loadData();
    window.addEventListener('erp_database_updated', handleUpdate);
    return () => window.removeEventListener('erp_database_updated', handleUpdate);
  }, []);

  // Summary Metrics
  const totalReceivables = customers.reduce((sum, c) => sum + (c.totalDue || 0), 0);
  const totalInstallmentCollections = payments
    .filter(p => p.paymentType === 'Installment')
    .reduce((sum, p) => sum + (p.amount || 0), 0);
  const totalAllCollections = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const activeEmiInvoices = invoices.filter(i => (i.installmentMonths || 0) > 0 && (i.dueAmount || 0) > 0);
  const totalDueInvoices = invoices.filter(i => (i.dueAmount || 0) > 0);

  // Filtered Lists
  const filteredInvoices = invoices.filter(inv => {
    const matchSearch =
      inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.customerPhone.includes(searchTerm);

    if (!matchSearch) return false;

    if (filterType === 'INSTALLMENT') {
      return (inv.installmentMonths || 0) > 0;
    }
    if (filterType === 'DUE_ONLY') {
      return (inv.dueAmount || 0) > 0;
    }
    return true;
  });

  const filteredPayments = payments.filter(p => {
    const matchSearch =
      p.receiptNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.customerPhone && p.customerPhone.includes(searchTerm)) ||
      (p.invoiceNumber && p.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchSearch) return false;
    if (filterType === 'INSTALLMENT') return p.paymentType === 'Installment';
    return true;
  });

  const filteredCustomers = customers.filter(c => {
    const matchSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.includes(searchTerm);
    if (!matchSearch) return false;
    if (filterType === 'DUE_ONLY') return (c.totalDue || 0) > 0;
    return true;
  });

  const handleOpenReceiveModal = (custId?: string, invId?: string) => {
    setSelectedCustomerId(custId);
    setSelectedInvoiceId(invId);
    setIsReceiveModalOpen(true);
  };

  const handleDeletePayment = (id: string, receiptNo: string) => {
    if (
      confirm(
        isBN
          ? `আপনি কি সত্যিই রসিদ ${receiptNo} মুছে ফেলতে চান? এটি অ্যাকাউন্টের ব্যালেন্স ও ইনভয়েস বকেয়া পুনরায় সমন্বয় করবে।`
          : `Are you sure you want to delete payment receipt ${receiptNo}? This will revert account balances and invoice dues.`
      )
    ) {
      ERPStore.deleteCustomerPayment(id);
      loadData();
    }
  };

  const handlePrintReport = () => {
    if (activeTab === 'invoices') {
      printTableReport({
        title: 'Customer Receivables & EMI Installments Report',
        subtitle: `${filteredInvoices.length} Invoices Found (${filterType})`,
        companySettings: settings,
        metaInfo: [
          { label: 'Filter Category', value: filterType },
          { label: 'Total Invoices', value: `${filteredInvoices.length}` },
          { label: 'Total Receivables', value: `${symbol} ${totalReceivables.toLocaleString()}` }
        ],
        summaryCards: [
          {
            label: 'Total Invoiced Value',
            value: `${symbol} ${invoices.reduce((s, i) => s + i.grandTotal, 0).toLocaleString()}`
          },
          {
            label: 'Total Collected',
            value: `${symbol} ${invoices.reduce((s, i) => s + i.paidAmount, 0).toLocaleString()}`
          },
          {
            label: 'Outstanding Receivables',
            value: `${symbol} ${totalReceivables.toLocaleString()}`
          },
          {
            label: 'Active EMI Plans',
            value: `${activeEmiInvoices.length}`
          }
        ],
        headers: [
          'Invoice #',
          'Date',
          'Customer Name',
          'Customer Phone',
          'Grand Total',
          'Paid Amount',
          'Due Amount',
          'EMI Plan',
          'Status'
        ],
        alignments: ['left', 'left', 'left', 'left', 'right', 'right', 'right', 'center', 'center'],
        rows: filteredInvoices.map(inv => [
          inv.invoiceNumber,
          inv.date,
          inv.customerName,
          inv.customerPhone || '',
          `${symbol}${inv.grandTotal.toLocaleString()}`,
          `${symbol}${inv.paidAmount.toLocaleString()}`,
          `${symbol}${inv.dueAmount.toLocaleString()}`,
          inv.installmentMonths
            ? `${inv.installmentMonths}M @ ${symbol}${(inv.monthlyInstallment || 0).toLocaleString()}`
            : '—',
          inv.paymentStatus
        ]),
        orientation: 'landscape'
      });
    } else if (activeTab === 'receipts') {
      printTableReport({
        title: 'Customer Payment Receipts Ledger Report',
        subtitle: `${filteredPayments.length} Receipts Logged`,
        companySettings: settings,
        metaInfo: [
          { label: 'Total Receipts', value: `${filteredPayments.length}` },
          { label: 'Total Amount Collected', value: `${symbol} ${totalAllCollections.toLocaleString()}` }
        ],
        summaryCards: [
          {
            label: 'Total Collected',
            value: `${symbol} ${totalAllCollections.toLocaleString()}`
          },
          {
            label: 'Installment Collections',
            value: `${symbol} ${totalInstallmentCollections.toLocaleString()}`
          }
        ],
        headers: [
          'Receipt #',
          'Date',
          'Customer Name',
          'Phone',
          'Invoice #',
          'Payment Type',
          'Method',
          'Account',
          'Amount'
        ],
        alignments: ['left', 'left', 'left', 'left', 'left', 'center', 'center', 'left', 'right'],
        rows: filteredPayments.map(p => [
          p.receiptNumber,
          p.date,
          p.customerName,
          p.customerPhone || '',
          p.invoiceNumber || '—',
          p.paymentType + (p.installmentMonthIndex ? ` (#${p.installmentMonthIndex})` : ''),
          p.paymentMethod,
          p.accountName,
          `${symbol}${p.amount.toLocaleString()}`
        ]),
        orientation: 'landscape'
      });
    } else {
      printTableReport({
        title: 'Customer Aging & Outstanding Ledger Summary',
        subtitle: `${filteredCustomers.length} Customers Listed`,
        companySettings: settings,
        headers: ['Customer Name', 'Phone', 'Address', 'Total Sales', 'Total Paid', 'Outstanding Due'],
        alignments: ['left', 'left', 'left', 'right', 'right', 'right'],
        rows: filteredCustomers.map(c => [
          c.name,
          c.phone,
          c.address || '',
          `${symbol}${c.totalSales.toLocaleString()}`,
          `${symbol}${c.totalPaid.toLocaleString()}`,
          `${symbol}${c.totalDue.toLocaleString()}`
        ]),
        orientation: 'portrait'
      });
    }
  };

  const renderBadge = (status: 'Paid' | 'Partial' | 'Overdue' | 'Upcoming', label?: string) => {
    switch (status) {
      case 'Paid':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs">
            <CheckCircle className="w-2.5 h-2.5" />
            <span>{label || (isBN ? 'পরিশোধিত' : 'Paid')}</span>
          </span>
        );
      case 'Partial':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300 shadow-2xs">
            <Clock className="w-2.5 h-2.5" />
            <span>{label || (isBN ? 'আংশিক' : 'Partial')}</span>
          </span>
        );
      case 'Overdue':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300 shadow-2xs animate-pulse">
            <AlertTriangle className="w-2.5 h-2.5" />
            <span>{label || (isBN ? 'বকেয়া / ওভারডিউ' : 'Overdue')}</span>
          </span>
        );
      case 'Upcoming':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs">
            <Calendar className="w-2.5 h-2.5" />
            <span>{label || (isBN ? 'আসন্ন' : 'Upcoming')}</span>
          </span>
        );
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-blue-50 text-blue-700 rounded-xl border border-blue-100">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {isBN ? 'গ্রাহক পাওনা ও কিস্তি আদায়' : 'Accounts Receivable & Customer Installments'}
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                {isBN
                  ? 'গ্রাহকদের মাসিক কিস্তি (EMI), বাকির তালিকা এবং আদায়কৃত টাকার রসিদ ব্যবস্থাপনা'
                  : 'Track monthly installment plans, customer credit dues, and collected payment receipts'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handlePrintReport}
            className="px-3.5 py-2 border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
            title="Print clean formatted table report"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>{isBN ? 'রিপোর্ট প্রিন্ট' : 'Print Report'}</span>
          </button>
          <button
            onClick={() => handleOpenReceiveModal()}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-extrabold rounded-xl shadow-sm hover:shadow flex items-center gap-2 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isBN ? 'কিস্তি / পেমেন্ট গ্রহণ করুন' : 'Receive Installment / Due'}</span>
          </button>
        </div>
      </div>

      {/* Analytics KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {isBN ? 'মোট বকেয়া পাওনা' : 'Total Accounts Receivable'}
            </span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-rose-600">
            {symbol} {totalReceivables.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-medium">
            {totalDueInvoices.length} {isBN ? 'টি ইনভয়েসে বকেয়া বিদ্যমান' : 'invoices with unpaid balance'}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {isBN ? 'মোট কিস্তি আদায়' : 'EMI Installments Collected'}
            </span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600">
            {symbol} {totalInstallmentCollections.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-medium">
            {payments.filter(p => p.paymentType === 'Installment').length}{' '}
            {isBN ? 'টি কিস্তি আদায় সম্পন্ন' : 'installment receipts recorded'}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {isBN ? 'মোট আদায়কৃত রসিদ' : 'Total Collections Recorded'}
            </span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-blue-600">
            {symbol} {totalAllCollections.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-medium">
            {payments.length} {isBN ? 'টি মানি রসিদ ইস্যু হয়েছে' : 'total receipts issued'}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {isBN ? 'চলমান কিস্তি স্কিম' : 'Active EMI Plans'}
            </span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-700">
            {activeEmiInvoices.length}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-medium">
            {isBN ? 'মাসিক কিস্তির ক্রেতা' : 'customers on monthly EMI plan'}
          </div>
        </div>
      </div>

      {/* Tabs & Search Filter Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Tab Navigation */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              onClick={() => setActiveTab('invoices')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'invoices'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isBN ? 'ইনভয়েস ও কিস্তি প্ল্যান' : 'Due Invoices & EMI Plans'} (
              {invoices.filter(i => i.dueAmount > 0).length})
            </button>
            <button
              onClick={() => setActiveTab('receipts')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'receipts'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isBN ? 'আদায়কৃত রসিদের ইতিহাস' : 'Payment Receipts History'} ({payments.length})
            </button>
            <button
              onClick={() => setActiveTab('customers')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'customers'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isBN ? 'গ্রাহক বকেয়া সামারি' : 'Customer Aging Summary'} (
              {customers.filter(c => c.totalDue > 0).length})
            </button>
          </div>

          {/* Search & Filter Dropdown */}
          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 md:w-64">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder={
                  isBN ? 'খুঁজুন (গ্রাহকের নাম/মোবাইল/ইনভয়েস)...' : 'Search customer, phone, invoice...'
                }
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <select
              value={filterType}
              onChange={e => setFilterType(e.target.value as any)}
              className="p-2 border border-slate-200 rounded-xl text-xs font-bold bg-slate-50 focus:bg-white text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="ALL">{isBN ? 'সকল রেকর্ড' : 'All Records'}</option>
              <option value="INSTALLMENT">{isBN ? 'শুধুমাত্র কিস্তি (EMI)' : 'Installment (EMI) Only'}</option>
              <option value="DUE_ONLY">{isBN ? 'শুধুমাত্র বকেয়াযুক্ত' : 'Unpaid Dues Only'}</option>
            </select>
          </div>
        </div>

        {/* Tab 1: Invoices & EMI Plans */}
        {activeTab === 'invoices' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                  <th className="py-3 px-4">{isBN ? 'ইনভয়েস #' : 'Invoice #'}</th>
                  <th className="py-3 px-4">{isBN ? 'তারিখ' : 'Date'}</th>
                  <th className="py-3 px-4">{isBN ? 'গ্রাহক' : 'Customer'}</th>
                  <th className="py-3 px-4">{isBN ? 'মোট বিল' : 'Grand Total'}</th>
                  <th className="py-3 px-4">{isBN ? 'পরিশোধিত' : 'Paid'}</th>
                  <th className="py-3 px-4">{isBN ? 'বকেয়া পাওনা' : 'Due Amount'}</th>
                  <th className="py-3 px-4">{isBN ? 'কিস্তির স্ট্যাটাস ও শিডিউল' : 'Installment Status & Plan'}</th>
                  <th className="py-3 px-4">{isBN ? 'অবস্থা' : 'Status'}</th>
                  <th className="py-3 px-4 text-right">{isBN ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400 text-xs font-medium">
                      {isBN ? 'কোনো ইনভয়েস পাওয়া যায়নি' : 'No matching invoices found.'}
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map(inv => {
                    const hasEmi = Boolean(inv.installmentMonths && inv.installmentMonths > 0);
                    const schedule = hasEmi ? computeInstallmentSchedule(inv, payments) : [];

                    return (
                      <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-bold text-blue-700">
                          <button
                            onClick={() => setPrintInvoiceId(inv.id)}
                            className="hover:underline cursor-pointer flex items-center gap-1 text-left"
                            title="View / Print Invoice"
                          >
                            <span>{inv.invoiceNumber}</span>
                          </button>
                        </td>
                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                          {inv.date}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-bold text-slate-900 block">{inv.customerName}</span>
                          <span className="text-[11px] text-slate-500">{inv.customerPhone}</span>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-800">
                          {symbol} {inv.grandTotal.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 font-bold text-emerald-600">
                          {symbol} {inv.paidAmount.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 font-black text-rose-600">
                          {symbol} {inv.dueAmount.toLocaleString()}
                        </td>
                        <td className="py-3 px-4">
                          {hasEmi ? (
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[11px] font-bold border border-indigo-200/60">
                                  <Sparkles className="w-3 h-3" />
                                  {inv.installmentMonths}M @ {symbol}
                                  {(inv.monthlyInstallment || 0).toLocaleString()}/mo
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setSelectedEmiInvoice(inv)}
                                  className="text-[10px] text-blue-600 hover:text-blue-800 font-extrabold hover:underline cursor-pointer flex items-center gap-0.5"
                                  title="View detailed installment table"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>{isBN ? 'শিডিউল' : 'Schedule'}</span>
                                </button>
                              </div>

                              {/* Color-Coded Status Badges for Each Installment */}
                              <div className="flex flex-wrap items-center gap-1">
                                {schedule.map(item => (
                                  <button
                                    key={item.monthIndex}
                                    type="button"
                                    onClick={() => setSelectedEmiInvoice(inv)}
                                    className="cursor-pointer transition-transform hover:scale-105"
                                    title={`Month ${item.monthIndex}: Due ${item.dueDate} | Paid: ${symbol}${item.paid.toLocaleString()} | Status: ${item.status}`}
                                  >
                                    {renderBadge(
                                      item.status,
                                      `M${item.monthIndex}: ${
                                        item.status === 'Paid'
                                          ? isBN
                                            ? 'পরিশোধ'
                                            : 'Paid'
                                          : item.status === 'Partial'
                                          ? isBN
                                            ? 'আংশিক'
                                            : 'Partial'
                                          : item.status === 'Overdue'
                                          ? isBN
                                            ? 'বকেয়া'
                                            : 'Overdue'
                                          : isBN
                                          ? 'আসন্ন'
                                          : 'Upcoming'
                                      }`
                                    )}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px]">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              inv.paymentStatus === 'Paid'
                                ? 'bg-emerald-100 text-emerald-700'
                                : inv.paymentStatus === 'Partial'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {inv.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Print Invoice Button */}
                            <button
                              onClick={() => setPrintInvoiceId(inv.id)}
                              className="p-1.5 bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-700 rounded-lg transition-colors cursor-pointer"
                              title="Print / Preview Invoice (80mm/A4/A5)"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>

                            {/* Print Installment Schedule Button */}
                            {hasEmi && (
                              <button
                                onClick={() => {
                                  const cust = customers.find(
                                    c => c.id === inv.customerId || c.customerId === inv.customerId
                                  );
                                  printInstallmentSchedule(inv, payments, settings, cust);
                                }}
                                className="p-1.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white rounded-lg transition-colors cursor-pointer"
                                title="Print EMI Agreement & Schedule"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Collect EMI / Due Button */}
                            {inv.dueAmount > 0 ? (
                              <button
                                onClick={() => handleOpenReceiveModal(inv.customerId, inv.id)}
                                className="px-2.5 py-1 bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 hover:border-transparent font-bold rounded-lg text-xs transition-colors cursor-pointer inline-flex items-center gap-1"
                              >
                                <DollarSign className="w-3.5 h-3.5" />
                                <span>
                                  {hasEmi
                                    ? isBN
                                      ? 'কিস্তি আদায়'
                                      : 'Collect EMI'
                                    : isBN
                                    ? 'পেমেন্ট গ্রহণ'
                                    : 'Collect Due'}
                                </span>
                              </button>
                            ) : (
                              <span className="text-emerald-600 font-bold text-[11px] flex items-center justify-end gap-1">
                                <CheckCircle className="w-3.5 h-3.5" />
                                <span>{isBN ? 'পরিশোধিত' : 'Settled'}</span>
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Receipts History */}
        {activeTab === 'receipts' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                  <th className="py-3 px-4">{isBN ? 'রসিদ #' : 'Receipt #'}</th>
                  <th className="py-3 px-4">{isBN ? 'তারিখ' : 'Date'}</th>
                  <th className="py-3 px-4">{isBN ? 'গ্রাহক' : 'Customer'}</th>
                  <th className="py-3 px-4">{isBN ? 'ইনভয়েস' : 'Invoice'}</th>
                  <th className="py-3 px-4">{isBN ? 'পেমেন্টের ধরন' : 'Type'}</th>
                  <th className="py-3 px-4">{isBN ? 'মাধ্যম' : 'Method'}</th>
                  <th className="py-3 px-4">{isBN ? 'জমা অ্যাকাউন্ট' : 'Account'}</th>
                  <th className="py-3 px-4">{isBN ? 'টাকার পরিমাণ' : 'Amount'}</th>
                  <th className="py-3 px-4">{isBN ? 'আদায়কারী' : 'Collector'}</th>
                  <th className="py-3 px-4 text-right">{isBN ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-slate-400 text-xs font-medium">
                      {isBN ? 'কোনো আদায়কৃত রসিদ পাওয়া যায়নি' : 'No payment receipts found.'}
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map(pay => {
                    const cust = customers.find(
                      c => c.id === pay.customerId || c.customerId === pay.customerId
                    );
                    const inv = invoices.find(
                      i => i.id === pay.invoiceId || i.invoiceNumber === pay.invoiceNumber
                    );

                    return (
                      <tr key={pay.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-900">
                          <button
                            onClick={() => printCustomerPaymentReceipt(pay, settings, cust, inv)}
                            className="hover:underline text-blue-700 cursor-pointer flex items-center gap-1 font-mono"
                            title="Print Money Receipt"
                          >
                            <span>{pay.receiptNumber}</span>
                          </button>
                        </td>
                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                          {pay.date}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-bold text-slate-900 block">{pay.customerName}</span>
                          <span className="text-[11px] text-slate-500">{pay.customerPhone}</span>
                        </td>
                        <td className="py-3 px-4 text-blue-600 font-medium">
                          {pay.invoiceNumber ? (
                            <button
                              onClick={() => {
                                const targetInv = invoices.find(
                                  i => i.invoiceNumber === pay.invoiceNumber || i.id === pay.invoiceId
                                );
                                if (targetInv) setPrintInvoiceId(targetInv.id);
                              }}
                              className="hover:underline cursor-pointer font-mono"
                            >
                              {pay.invoiceNumber}
                            </button>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">
                            {pay.paymentType}{' '}
                            {pay.installmentMonthIndex ? `(#Month ${pay.installmentMonthIndex})` : ''}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-700">
                          {pay.paymentMethod}
                        </td>
                        <td className="py-3 px-4 text-slate-600 text-[11px]">
                          {pay.accountName}
                        </td>
                        <td className="py-3 px-4 font-black text-emerald-600 text-sm">
                          {symbol} {pay.amount.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-slate-500 text-[11px]">
                          {pay.receivedBy || 'Staff'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => printCustomerPaymentReceipt(pay, settings, cust, inv)}
                              className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                              title="Print Money Receipt"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>

                            {inv && (
                              <button
                                onClick={() => setPrintInvoiceId(inv.id)}
                                className="p-1.5 text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                                title="Print Invoice"
                              >
                                <FileText className="w-3.5 h-3.5" />
                              </button>
                            )}

                            <button
                              onClick={() => handleDeletePayment(pay.id, pay.receiptNumber)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Delete Receipt"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Customer Aging Summary */}
        {activeTab === 'customers' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                  <th className="py-3 px-4">{isBN ? 'গ্রাহকের নাম' : 'Customer Name'}</th>
                  <th className="py-3 px-4">{isBN ? 'মোবাইল নম্বর' : 'Phone'}</th>
                  <th className="py-3 px-4">{isBN ? 'ঠিকানা' : 'Address'}</th>
                  <th className="py-3 px-4">{isBN ? 'মোট ক্রয়' : 'Total Sales'}</th>
                  <th className="py-3 px-4">{isBN ? 'মোট পরিশোধ' : 'Total Paid'}</th>
                  <th className="py-3 px-4">{isBN ? 'মোট বাকি দেনা' : 'Total Outstanding Due'}</th>
                  <th className="py-3 px-4 text-right">{isBN ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400 text-xs font-medium">
                      {isBN ? 'কোনো গ্রাহক পাওয়া যায়নি' : 'No customers found.'}
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map(cust => {
                    const custInvs = invoices.filter(
                      i => i.customerId === cust.id || i.customerId === cust.customerId
                    );

                    return (
                      <tr key={cust.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-900">
                          <button
                            onClick={() => printCustomerProfile(cust, settings, custInvs)}
                            className="hover:underline text-blue-700 cursor-pointer text-left font-bold"
                            title="Print KYC Profile Dossier"
                          >
                            {cust.name}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-slate-600 font-mono">
                          {cust.phone}
                        </td>
                        <td className="py-3 px-4 text-slate-500 text-[11px]">
                          {cust.address || '—'}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-800">
                          {symbol} {cust.totalSales.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 font-bold text-emerald-600">
                          {symbol} {cust.totalPaid.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 font-black text-rose-600">
                          {symbol} {cust.totalDue.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => printCustomerProfile(cust, settings, custInvs)}
                              className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                              title="Print Customer KYC Statement"
                            >
                              <FileText className="w-3.5 h-3.5" />
                            </button>

                            {cust.totalDue > 0 ? (
                              <button
                                onClick={() => handleOpenReceiveModal(cust.id)}
                                className="px-3 py-1 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 hover:border-transparent font-bold rounded-lg text-xs transition-colors cursor-pointer inline-flex items-center gap-1"
                              >
                                <DollarSign className="w-3.5 h-3.5" />
                                <span>{isBN ? 'পেমেন্ট গ্রহণ' : 'Collect Due'}</span>
                              </button>
                            ) : (
                              <span className="text-slate-400 text-[11px] font-bold">
                                {isBN ? 'পরিশোধিত' : 'No Due'}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* DETAILED EMI INSTALLMENT BREAKDOWN MODAL */}
      {selectedEmiInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-white/10 rounded-xl">
                  <Sparkles className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base tracking-wide">
                    {isBN ? 'মাসিক কিস্তি শিডিউল ও পেমেন্ট বিবরণী' : 'EMI Installment Schedule & Ledger'}
                  </h3>
                  <p className="text-xs text-blue-200">
                    Invoice #{selectedEmiInvoice.invoiceNumber} • {selectedEmiInvoice.customerName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedEmiInvoice(null)}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {/* Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">{isBN ? 'মোট ইনভয়েস' : 'Grand Total'}</div>
                  <div className="font-black text-slate-900 text-sm mt-0.5">{symbol} {selectedEmiInvoice.grandTotal.toLocaleString()}</div>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">{isBN ? 'ডাউন পেমেন্ট / জমা' : 'Down Payment'}</div>
                  <div className="font-black text-emerald-600 text-sm mt-0.5">
                    {symbol} {(selectedEmiInvoice.downPayment || selectedEmiInvoice.paidAmount || 0).toLocaleString()}
                  </div>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">{isBN ? 'বাকি কিস্তির পরিমাণ' : 'Financed Balance'}</div>
                  <div className="font-black text-rose-600 text-sm mt-0.5">{symbol} {selectedEmiInvoice.dueAmount.toLocaleString()}</div>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">{isBN ? 'মাসিক কিস্তির লক্ষ্য' : 'Monthly EMI'}</div>
                  <div className="font-black text-indigo-700 text-sm mt-0.5">
                    {symbol} {(selectedEmiInvoice.monthlyInstallment || 0).toLocaleString()} / mo
                  </div>
                </div>
              </div>

              {/* Installment Table */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                      <th className="py-2.5 px-3.5">{isBN ? 'কিস্তি #' : 'Installment #'}</th>
                      <th className="py-2.5 px-3.5">{isBN ? 'পরিশোধের শেষ তারিখ' : 'Due Date'}</th>
                      <th className="py-2.5 px-3.5 text-right">{isBN ? 'কিস্তির পরিমাণ' : 'Target Amount'}</th>
                      <th className="py-2.5 px-3.5 text-right">{isBN ? 'আদায়কৃত টাকা' : 'Paid'}</th>
                      <th className="py-2.5 px-3.5 text-center">{isBN ? 'স্ট্যাটাস ব্যাজ' : 'Status Badge'}</th>
                      <th className="py-2.5 px-3.5 text-right">{isBN ? 'রসিদ ও অ্যাকশন' : 'Receipt / Action'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {computeInstallmentSchedule(selectedEmiInvoice, payments).map(item => (
                      <tr key={item.monthIndex} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-3.5 font-mono font-bold text-slate-900">
                          Month #{item.monthIndex}
                        </td>
                        <td className="py-2.5 px-3.5 font-mono text-slate-600">
                          {item.dueDate}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-bold text-slate-900">
                          {symbol} {item.amount.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-bold text-emerald-600">
                          {item.paid > 0 ? `${symbol} ${item.paid.toLocaleString()}` : '—'}
                        </td>
                        <td className="py-2.5 px-3.5 text-center">
                          {renderBadge(item.status)}
                        </td>
                        <td className="py-2.5 px-3.5 text-right">
                          {item.paid >= item.amount ? (
                            <span className="text-[11px] font-mono text-slate-500 font-semibold">
                              {item.receiptNumber || 'Paid'}
                            </span>
                          ) : (
                            <button
                              onClick={() => {
                                setSelectedEmiInvoice(null);
                                handleOpenReceiveModal(selectedEmiInvoice.customerId, selectedEmiInvoice.id);
                              }}
                              className="px-2.5 py-0.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-[11px] font-bold cursor-pointer transition-colors shadow-2xs"
                            >
                              {isBN ? 'আদায় করুন' : 'Collect EMI'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Guarantor Details */}
              {(selectedEmiInvoice.guarantor1Name || selectedEmiInvoice.guarantor2Name) && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-600">
                  <div className="font-bold text-slate-800 uppercase text-[10px] mb-1">{isBN ? 'নিবন্ধিত জামিনদার (Guarantor)' : 'Registered Guarantor'}</div>
                  <div>
                    <strong>Guarantor 1:</strong> {selectedEmiInvoice.guarantor1Name} ({selectedEmiInvoice.guarantor1Phone || 'N/A'})
                    {selectedEmiInvoice.guarantor2Name && (
                      <> | <strong>Guarantor 2:</strong> {selectedEmiInvoice.guarantor2Name} ({selectedEmiInvoice.guarantor2Phone || 'N/A'})</>
                    )}
                  </div>
                </div>
              )}

              {/* Modal Actions Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const cust = customers.find(
                        c => c.id === selectedEmiInvoice.customerId || c.customerId === selectedEmiInvoice.customerId
                      );
                      printInstallmentSchedule(selectedEmiInvoice, payments, settings, cust);
                    }}
                    className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{isBN ? 'কিস্তি শিডিউল প্রিন্ট' : 'Print EMI Schedule'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPrintInvoiceId(selectedEmiInvoice.id);
                    }}
                    className="px-3.5 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    <span>{isBN ? 'ফুল ইনভয়েস প্রিন্ট' : 'Print Full Invoice'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedEmiInvoice(null)}
                  className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl text-xs cursor-pointer"
                >
                  {isBN ? 'বন্ধ করুন' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Receive Payment Modal */}
      <ReceiveCustomerPaymentModal
        isOpen={isReceiveModalOpen}
        onClose={() => setIsReceiveModalOpen(false)}
        onPaymentSuccess={loadData}
        preSelectedCustomerId={selectedCustomerId}
        preSelectedInvoiceId={selectedInvoiceId}
      />

      {/* Interactive Invoice Print Preview Modal */}
      {printInvoiceId && (
        <InvoiceDetailPrintModal
          invoiceId={printInvoiceId}
          onClose={() => setPrintInvoiceId(null)}
        />
      )}
    </div>
  );
};
