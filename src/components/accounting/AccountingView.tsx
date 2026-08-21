import React, { useState, useEffect } from 'react';
import {
  Plus,
  CreditCard,
  DollarSign,
  Building,
  ArrowRightLeft,
  BookOpen,
  Search,
  Filter,
  PieChart,
  Wallet,
  Receipt,
  FileText,
  TrendingDown,
  TrendingUp,
  CheckCircle2,
  Printer
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { TransferFundsModal } from './TransferFundsModal';
import { CreateJournalModal } from './CreateJournalModal';
import { printExpenseVoucher, printTableReport } from '../../utils/printUtility';

interface AccountingViewProps {
  onOpenCreateAccount: () => void;
  onOpenAddExpense: () => void;
  activeRoute?: string;
}

type TabType = 'chart' | 'accounts' | 'expenses' | 'journal';

export const AccountingView: React.FC<AccountingViewProps> = ({
  onOpenCreateAccount,
  onOpenAddExpense,
  activeRoute
}) => {
  // Map route string to tab
  const getTabFromRoute = (route?: string): TabType => {
    switch (route) {
      case 'acc-chart':
        return 'chart';
      case 'acc-expense':
        return 'expenses';
      case 'acc-journal':
        return 'journal';
      case 'acc-cash-bank':
      default:
        return 'accounts';
    }
  };

  const [tab, setTab] = useState<TabType>(getTabFromRoute(activeRoute));
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');

  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isJournalOpen, setIsJournalOpen] = useState(false);

  // Sync state if parent route changes
  useEffect(() => {
    if (activeRoute) {
      setTab(getTabFromRoute(activeRoute));
    }
  }, [activeRoute]);

  const accounts = ERPStore.getAccounts();
  const expenses = ERPStore.getExpenses();
  const transactions = ERPStore.getTransactions();
  const settings = ERPStore.getSettings();

  const totalLiquidity = accounts.reduce((sum, a) => sum + a.balance, 0);
  const totalExpensesAmount = expenses.reduce((sum, e) => sum + e.amount, 0);

  // Chart of Accounts filter logic
  const chartAccounts = accounts.filter(a => {
    const matchesSearch =
      a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.accountNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.subType && a.subType.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesType = filterType === 'ALL' || a.type === filterType;
    return matchesSearch && matchesType;
  });

  // Expense Vouchers filter logic
  const filteredExpenses = expenses.filter(e => {
    const matchesSearch =
      e.expenseNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (e.payee && e.payee.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (e.description && e.description.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCat = filterType === 'ALL' || e.category === filterType;
    return matchesSearch && matchesCat;
  });

  // Journal / Ledger filter logic
  const filteredTransactions = transactions.filter(t => {
    const matchesSearch =
      t.transactionNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.accountName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.reference && t.reference.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesType = filterType === 'ALL' || t.type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-blue-600" />
            Accounting & Financial Ledger
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time double-entry accounting, cash flow, bank accounts & expense management
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              if (tab === 'expenses') {
                printTableReport({
                  title: 'Expense Vouchers & Operational Outflow Register',
                  subtitle: `Displaying ${filteredExpenses.length} Expense Transactions`,
                  companySettings: settings,
                  metaInfo: [
                    { label: 'Total Records', value: `${filteredExpenses.length}` },
                    { label: 'Printed Date', value: new Date().toLocaleDateString() }
                  ],
                  summaryCards: [
                    { label: 'Total Expense Amount', value: `৳ ${totalExpensesAmount.toLocaleString()}` }
                  ],
                  headers: ['Voucher #', 'Date', 'Category', 'Payee / Particulars', 'Account Paid From', 'Amount'],
                  alignments: ['left', 'left', 'left', 'left', 'left', 'right'],
                  rows: filteredExpenses.map(e => [
                    e.expenseNumber,
                    e.date,
                    e.category,
                    `${e.payee || 'Direct Voucher'} - ${e.description || ''}`,
                    e.accountName,
                    `৳ ${e.amount.toLocaleString()}`
                  ]),
                  orientation: 'portrait'
                });
              } else if (tab === 'journal') {
                printTableReport({
                  title: 'Double-Entry General Journal & Audit Ledger',
                  subtitle: `Displaying ${filteredTransactions.length} Journal Entries`,
                  companySettings: settings,
                  metaInfo: [
                    { label: 'Type Filter', value: filterType },
                    { label: 'Total Entries', value: `${filteredTransactions.length}` }
                  ],
                  summaryCards: [
                    { label: 'Total Inflow / Receipts', value: `৳ ${filteredTransactions.filter(t => t.type === 'Deposit' || t.type === 'Income' || t.type === 'Invoice Payment').reduce((s, t) => s + t.amount, 0).toLocaleString()}` },
                    { label: 'Total Outflow / Payments', value: `৳ ${filteredTransactions.filter(t => t.type === 'Withdrawal' || t.type === 'Expense' || t.type === 'Bill Payment').reduce((s, t) => s + t.amount, 0).toLocaleString()}` }
                  ],
                  headers: ['Date', 'Account', 'Particulars / Description', 'Reference #', 'Type', 'Amount'],
                  alignments: ['left', 'left', 'left', 'left', 'center', 'right'],
                  rows: filteredTransactions.map(t => [
                    t.date,
                    t.accountName,
                    t.description,
                    t.reference || '-',
                    t.type,
                    `৳ ${t.amount.toLocaleString()}`
                  ]),
                  orientation: 'landscape'
                });
              } else {
                printTableReport({
                  title: 'Chart of Accounts & Balance Sheet Summary',
                  subtitle: `Displaying ${accounts.length} Liquid & Institutional Accounts`,
                  companySettings: settings,
                  metaInfo: [
                    { label: 'Total Accounts', value: `${accounts.length}` },
                    { label: 'Generated On', value: new Date().toLocaleDateString() }
                  ],
                  summaryCards: [
                    { label: 'Total Cash & Bank Assets', value: `৳ ${totalLiquidity.toLocaleString()}` }
                  ],
                  headers: ['Account Name', 'Type / Subtype', 'Account / Routing Number', 'Bank / Provider Details', 'Status', 'Current Balance'],
                  alignments: ['left', 'left', 'left', 'left', 'center', 'right'],
                  rows: accounts.map(a => [
                    a.name,
                    a.subType || a.type,
                    a.accountNumber || '-',
                    a.accountDetails || '-',
                    'Active',
                    `৳ ${a.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                  ]),
                  orientation: 'portrait'
                });
              }
            }}
            className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            title="Print Account Statement or Expense Register"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">Print</span>
          </button>

          <button
            onClick={() => setIsTransferOpen(true)}
            className="px-3.5 py-2 bg-sky-50 hover:bg-sky-100 text-sky-800 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-sky-200 transition-colors"
          >
            <ArrowRightLeft className="w-4 h-4 text-sky-600" /> Transfer Funds
          </button>

          <button
            onClick={onOpenAddExpense}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-slate-200 transition-colors"
          >
            <Plus className="w-4 h-4" /> Add Expense
          </button>

          <button
            onClick={onOpenCreateAccount}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition-all"
          >
            <Plus className="w-4 h-4" /> New Account
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-2 sm:gap-6 text-xs font-bold overflow-x-auto pb-1">
        <button
          onClick={() => {
            setTab('chart');
            setSearchTerm('');
            setFilterType('ALL');
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-all shrink-0 ${
            tab === 'chart'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <PieChart className="w-4 h-4" />
          Chart of Accounts ({accounts.length})
        </button>

        <button
          onClick={() => {
            setTab('accounts');
            setSearchTerm('');
            setFilterType('ALL');
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-all shrink-0 ${
            tab === 'accounts'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Wallet className="w-4 h-4" />
          Cash & Bank Balances ({settings.currencySymbol} {totalLiquidity.toLocaleString()})
        </button>

        <button
          onClick={() => {
            setTab('expenses');
            setSearchTerm('');
            setFilterType('ALL');
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-all shrink-0 ${
            tab === 'expenses'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Receipt className="w-4 h-4" />
          Expense Vouchers ({expenses.length})
        </button>

        <button
          onClick={() => {
            setTab('journal');
            setSearchTerm('');
            setFilterType('ALL');
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-all shrink-0 ${
            tab === 'journal'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Journal & General Ledger ({transactions.length})
        </button>
      </div>

      {/* ================= TAB 1: CHART OF ACCOUNTS ================= */}
      {tab === 'chart' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search accounts or code..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-slate-500 font-semibold shrink-0">Filter Type:</span>
              <select
                value={filterType}
                onChange={e => setFilterType(e.target.value)}
                className="p-1.5 text-xs border border-slate-300 rounded-lg font-medium bg-slate-50"
              >
                <option value="ALL">All Types</option>
                <option value="Asset">Assets</option>
                <option value="Liability">Liabilities</option>
                <option value="Equity">Equity</option>
                <option value="Income">Income / Revenue</option>
                <option value="Expense">Expenses</option>
              </select>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                    <th className="py-3.5 px-4">A/C Code</th>
                    <th className="py-3.5 px-4">Account Name</th>
                    <th className="py-3.5 px-4">Type</th>
                    <th className="py-3.5 px-4">Subcategory</th>
                    <th className="py-3.5 px-4 text-right">Balance ({settings.currencySymbol})</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {chartAccounts.map(a => (
                    <tr key={a.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-700">{a.accountNumber}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-900 block">{a.name}</span>
                        {a.accountDetails && <span className="text-[10px] text-slate-400">{a.accountDetails}</span>}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${
                            a.type === 'Asset'
                              ? 'bg-blue-100 text-blue-800'
                              : a.type === 'Liability'
                              ? 'bg-amber-100 text-amber-800'
                              : a.type === 'Income'
                              ? 'bg-emerald-100 text-emerald-800'
                              : a.type === 'Expense'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-purple-100 text-purple-800'
                          }`}
                        >
                          {a.type}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-medium">{a.subType || a.type}</td>
                      <td className="py-3.5 px-4 text-right font-extrabold text-slate-900 text-sm">
                        {settings.currencySymbol} {a.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Active
                        </span>
                      </td>
                    </tr>
                  ))}
                  {chartAccounts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-slate-400 font-medium">
                        No accounts found matching search criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: CASH & BANK BALANCES ================= */}
      {tab === 'accounts' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 p-5 rounded-2xl text-white shadow-md">
              <span className="text-xs font-semibold text-blue-200 uppercase tracking-wider block">Total Liquid Capital</span>
              <span className="text-2xl font-black mt-1 block">
                {settings.currencySymbol} {totalLiquidity.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
              <span className="text-[10px] text-blue-300 mt-2 block">Cash on hand, bank balances & mobile wallets</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Active Accounts</span>
              <span className="text-2xl font-black text-slate-800 mt-1 block">{accounts.length}</span>
              <span className="text-[10px] text-emerald-600 font-semibold mt-2 block">100% System Synchronized</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Quick Fund Transfer</span>
                <p className="text-xs text-slate-500 mt-1">Transfer money seamlessly between accounts</p>
              </div>
              <button
                onClick={() => setIsTransferOpen(true)}
                className="mt-3 py-2 px-3 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-xs"
              >
                <ArrowRightLeft className="w-4 h-4" /> Move Funds Now
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {accounts.map(a => (
              <div
                key={a.id}
                className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between hover:border-blue-300 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                      {a.subType || a.type}
                    </span>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                      Active
                    </span>
                  </div>

                  <div className="mt-3">
                    <h4 className="font-bold text-slate-900 text-base">{a.name}</h4>
                    {a.accountNumber && (
                      <p className="text-xs font-mono text-slate-500 mt-0.5">
                        A/C #: {a.accountNumber}
                      </p>
                    )}
                    {a.accountDetails && (
                      <p className="text-[11px] text-slate-400 mt-0.5">{a.accountDetails}</p>
                    )}
                  </div>
                </div>

                <div className="mt-6 pt-3 border-t border-slate-100">
                  <span className="text-xs text-slate-400 font-medium block">Current Balance</span>
                  <span className="text-2xl font-extrabold text-blue-900 mt-0.5 block">
                    {settings.currencySymbol} {a.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= TAB 3: EXPENSE VOUCHERS ================= */}
      {tab === 'expenses' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search expenses by payee, category..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-semibold shrink-0">Total Expenses:</span>
              <span className="text-xs font-black text-rose-600 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                {settings.currencySymbol} {totalExpensesAmount.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Voucher #</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Payee / Particulars</th>
                    <th className="py-3.5 px-4">Paid From</th>
                    <th className="py-3.5 px-4 text-right">Amount ({settings.currencySymbol})</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredExpenses.map(e => (
                    <tr key={e.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-700">{e.expenseNumber}</td>
                      <td className="py-3.5 px-4 text-slate-600">{e.date}</td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">{e.category}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-800 block">{e.payee || 'Direct Voucher'}</span>
                        <span className="text-[10px] text-slate-400">{e.description}</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-medium">{e.accountName}</td>
                      <td className="py-3.5 px-4 text-right font-extrabold text-rose-600 text-sm">
                        ৳ {e.amount.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => printExpenseVoucher(e, settings)}
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                          title="Print Expense Voucher"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredExpenses.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-slate-400 font-medium">
                        No expense records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 4: JOURNAL & LEDGER ================= */}
      {tab === 'journal' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search journal vouchers, ref #..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsJournalOpen(true)}
                className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="w-4 h-4" /> New Journal Entry
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Voucher #</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Account / Ledger</th>
                    <th className="py-3.5 px-4">Type</th>
                    <th className="py-3.5 px-4">Description / Reference</th>
                    <th className="py-3.5 px-4 text-right">Debit (৳)</th>
                    <th className="py-3.5 px-4 text-right">Credit (৳)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredTransactions.map(t => {
                    const isCredit = t.type === 'Expense' || t.type === 'Withdrawal' || t.type === 'Bill Payment';
                    return (
                      <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-700">{t.transactionNumber}</td>
                        <td className="py-3.5 px-4 text-slate-600">{t.date}</td>
                        <td className="py-3.5 px-4 font-bold text-slate-900">{t.accountName}</td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-extrabold rounded-md uppercase">
                            {t.type}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-medium text-slate-800 block">{t.description}</span>
                          {t.reference && <span className="text-[10px] font-mono text-slate-400">Ref: {t.reference}</span>}
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-emerald-600">
                          {!isCredit ? `৳ ${t.amount.toLocaleString()}` : '—'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-rose-600">
                          {isCredit ? `৳ ${t.amount.toLocaleString()}` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredTransactions.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-slate-400 font-medium">
                        No double-entry journal transactions logged.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <TransferFundsModal
        isOpen={isTransferOpen}
        onClose={() => setIsTransferOpen(false)}
        onTransferComplete={() => setTab('accounts')}
      />

      <CreateJournalModal
        isOpen={isJournalOpen}
        onClose={() => setIsJournalOpen(false)}
        onJournalCreated={() => setTab('journal')}
      />
    </div>
  );
};
