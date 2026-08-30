import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  PlusCircle,
  Plus,
  Box,
  AlertTriangle,
  Calendar,
  ShoppingCart,
  ChevronDown,
  ArrowUpRight,
  ArrowDownRight,
  Building,
  Users,
  Package,
  Wallet,
  FileText,
  DollarSign,
  TrendingUp,
  Receipt,
  CreditCard,
  Activity,
  ArrowRight
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { DateFilterType } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { InventoryTurnoverPanel } from './InventoryTurnoverPanel';
import { DailySalesRevenueChart } from './DailySalesRevenueChart';
import { DailyWorkSummaryModal } from './DailyWorkSummaryModal';

interface DashboardViewProps {
  onNavigate: (route: string) => void;
  onOpenCreateInvoice: (mode?: 'cash' | 'due' | 'collection') => void;
  onOpenCreateCustomer: () => void;
  onOpenCreateVendor: () => void;
  onOpenCreateProduct: () => void;
  onOpenAddExpense: () => void;
  onOpenCreateAccount: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onOpenCreateInvoice,
  onOpenCreateCustomer,
  onOpenCreateVendor,
  onOpenCreateProduct,
  onOpenAddExpense,
  onOpenCreateAccount
}) => {
  const { language, t } = useLanguage();
  const [dataVersion, setDataVersion] = useState(0);
  const [isDayWorkModalOpen, setIsDayWorkModalOpen] = useState(false);

  useEffect(() => {
    const handleUpdate = () => {
      setDataVersion(v => v + 1);
    };
    window.addEventListener('erp_database_updated', handleUpdate);
    return () => window.removeEventListener('erp_database_updated', handleUpdate);
  }, []);

  const [walletFilter, setWalletFilter] = useState<DateFilterType>('This Month');
  const [invoiceFilter, setInvoiceFilter] = useState<DateFilterType>('This Month');
  const [expenseFilter, setExpenseFilter] = useState<DateFilterType>('This Month');
  const [salesFilter, setSalesFilter] = useState<DateFilterType>('This Month');
  const [overdueFilter, setOverdueFilter] = useState<DateFilterType>('This Month');
  const [payableFilter, setPayableFilter] = useState<DateFilterType>('This Month');
  const [activityFilter, setActivityFilter] = useState<DateFilterType>('This Month');

  const metrics = useMemo(() => {
    return ERPStore.getDashboardMetrics({
      walletFilter,
      invoiceFilter,
      expenseFilter,
      salesFilter,
      overdueFilter,
      payableFilter,
      activityFilter
    });
  }, [walletFilter, invoiceFilter, expenseFilter, salesFilter, overdueFilter, payableFilter, activityFilter, dataVersion]);

  const settings = useMemo(() => ERPStore.getSettings(), [dataVersion]);
  const symbol = settings.currencySymbol || '৳';

  const formatCurrency = (val: number) => {
    return `${symbol} ${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const translateFilter = (filter: DateFilterType) => {
    switch (filter) {
      case 'Today':
        return t('date.today', 'Today');
      case 'This Week':
        return t('date.this_week', 'This Week');
      case 'This Month':
        return t('date.this_month', 'This Month');
      case 'This Year':
        return t('date.this_year', 'This Year');
      default:
        return filter;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-6 pb-12"
    >
      {/* Top Welcome / Quick Action Bar */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 rounded-2xl p-5 sm:p-6 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative overflow-hidden ring-1 ring-white/10"
      >
        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="space-y-1 relative z-10">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-[11px] font-semibold tracking-wide uppercase border border-blue-400/20">
            <span>✨ {settings.companyName ? `${settings.companyName.split(' ')[0]} ERP` : 'Bismillah ERP Enterprise'}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {language === 'BN' ? 'বিজনেস ড্যাশবোর্ড ওভারভিউ' : 'Business Control Center'}
          </h1>
          <p className="text-xs text-slate-300 max-w-xl">
            {language === 'BN'
              ? 'আপনার প্রতিষ্ঠানের বিক্রয়, ইনভেন্টরি, ক্যাশ ফ্লো এবং অ্যাকাউন্টিং লাইভ সামারি'
              : 'Real-time financial telemetry, inventory balances, sales performance, and active cash flows.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 relative z-10 w-full sm:w-auto">
          {/* 1. Cash Sale Button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onOpenCreateInvoice('cash')}
            className="flex-1 sm:flex-none px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/30 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            title="Instant Cash Sale Invoice"
          >
            <DollarSign className="w-4 h-4" />
            <span>{language === 'BN' ? 'নগদ বিক্রয়' : 'Cash Sale'}</span>
          </motion.button>

          {/* 2. Due / Installment Sale Button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onOpenCreateInvoice('due')}
            className="flex-1 sm:flex-none px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/30 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            title="Credit / Installment Sale Invoice"
          >
            <FileText className="w-4 h-4" />
            <span>{language === 'BN' ? 'বাকিতে / কিস্তি' : 'Due / EMI Sale'}</span>
          </motion.button>

          {/* 3. Collect Installment Button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onOpenCreateInvoice('collection')}
            className="flex-1 sm:flex-none px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold shadow-md shadow-purple-600/30 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            title="Collect EMI Installment Amount"
          >
            <Receipt className="w-4 h-4" />
            <span>{language === 'BN' ? 'কিস্তি আদায়' : 'Collect EMI'}</span>
          </motion.button>

          {/* 4. Daily Work Summary Button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setIsDayWorkModalOpen(true)}
            className="flex-1 sm:flex-none px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/30 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            title="View Daily Transactions, Collections, Sales & Day Closing"
          >
            <Calendar className="w-4 h-4" />
            <span>{language === 'BN' ? 'দৈনিক কাজের খতিয়ান' : 'Daily Work'}</span>
          </motion.button>

          {/* Add Product Button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onOpenCreateProduct}
            className="flex-1 sm:flex-none px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700/80 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('dash.create_product', 'Add Product')}</span>
          </motion.button>
        </div>
      </motion.div>

      {/* Visual Recharts Inventory Turnover & Stock Trends Panel */}
      <InventoryTurnoverPanel onNavigate={onNavigate} />

      {/* Visual Recharts Daily Sales Revenue (Last 7 Days) Bar Chart */}
      <DailySalesRevenueChart
        onNavigate={onNavigate}
        onOpenCreateInvoice={onOpenCreateInvoice}
      />

      {/* ROW 1: MY WALLETS | INVOICE | CUSTOMER, VENDOR, PRODUCT */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        
        {/* CARD 1: MY WALLETS */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ duration: 0.2 }}
          className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <Wallet className="w-4 h-4 text-blue-600" />
                {t('dash.my_wallets', 'MY WALLETS')}
              </span>
              <div className="relative inline-block">
                <select
                  value={walletFilter}
                  onChange={e => setWalletFilter(e.target.value as DateFilterType)}
                  className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 px-2.5 py-1 rounded-lg border border-slate-200 cursor-pointer focus:outline-hidden appearance-none pr-6"
                >
                  <option value="Today">{translateFilter('Today')} ▾</option>
                  <option value="This Week">{translateFilter('This Week')} ▾</option>
                  <option value="This Month">{translateFilter('This Month')} ▾</option>
                  <option value="This Year">{translateFilter('This Year')} ▾</option>
                </select>
              </div>
            </div>

            <div className="mt-4">
              <span className="text-xs font-medium text-slate-500 block">
                {t('dash.balance', 'Total Cash & Bank Balance')}
              </span>
              <span className="text-2xl font-extrabold text-blue-900 mt-1 block tracking-tight">
                {formatCurrency(metrics.totalCashBankBalance)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-6 pt-4 border-t border-slate-100 bg-slate-50/70 p-3 rounded-xl border border-slate-100">
            <div className="border-r border-slate-200/80 pr-2">
              <span className="text-xs font-semibold text-slate-700 block">{t('dash.inflows', 'Inflows')}</span>
              <span className="text-sm font-bold text-emerald-600 mt-1 block">
                {formatCurrency(metrics.inflows)}
              </span>
              <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-0.5 mt-1 bg-emerald-50 px-1.5 py-0.5 rounded w-max">
                <ArrowUpRight className="w-3 h-3" /> 100% {language === 'BN' ? 'বৃদ্ধি' : 'Increase'}
              </span>
            </div>

            <div className="pl-2">
              <span className="text-xs font-semibold text-slate-700 block">{t('dash.outflows', 'Outflows')}</span>
              <span className="text-sm font-bold text-red-600 mt-1 block">
                {formatCurrency(metrics.outflows)}
              </span>
              <span className="text-[10px] font-bold text-red-500 flex items-center gap-0.5 mt-1 bg-red-50 px-1.5 py-0.5 rounded w-max">
                <ArrowDownRight className="w-3 h-3" /> 100% {language === 'BN' ? 'হ্রাস' : 'Decrease'}
              </span>
            </div>
          </div>
        </motion.div>

        {/* CARD 2: INVOICE */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ duration: 0.2 }}
          className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600" />
                {t('dash.invoice', 'INVOICE')}
              </span>
              <select
                value={invoiceFilter}
                onChange={e => setInvoiceFilter(e.target.value as DateFilterType)}
                className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 px-2.5 py-1 rounded-lg border border-slate-200 cursor-pointer focus:outline-hidden"
              >
                <option value="Today">{translateFilter('Today')} ▾</option>
                <option value="This Week">{translateFilter('This Week')} ▾</option>
                <option value="This Month">{translateFilter('This Month')} ▾</option>
                <option value="This Year">{translateFilter('This Year')} ▾</option>
              </select>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xl font-bold text-slate-900 block">
                    {formatCurrency(metrics.totalInvoiceAmount)}
                  </span>
                  <span className="text-[11px] font-extrabold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">
                    {metrics.totalInvoicesCount} {language === 'BN' ? 'টি ইনভয়েস' : 'Invoices'}
                  </span>
                </div>
                <span className="text-xs text-slate-500 block font-medium mt-1">
                  {t('dash.total_invoices', 'Total Invoices Amount')}
                </span>
                <div className="w-full bg-blue-100 h-2.5 rounded-full mt-2 overflow-hidden">
                  <div
                    className="bg-blue-600 h-full rounded-full transition-all duration-500"
                    style={{
                      width: metrics.totalInvoiceAmount > 0 ? '100%' : '15%'
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xl font-bold text-emerald-600 block">
                    {formatCurrency(metrics.totalCollection)}
                  </span>
                  <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                    {language === 'BN' ? 'আদায়কৃত' : 'Collected'}
                  </span>
                </div>
                <span className="text-xs text-slate-500 block font-medium mt-1">
                  {t('dash.total_collection', 'Total Collection From Invoices')}
                </span>
                <div className="w-full bg-emerald-100 h-2.5 rounded-full mt-2 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                    style={{
                      width: metrics.totalInvoiceAmount > 0
                        ? `${Math.min(100, (metrics.totalCollection / Math.max(1, metrics.totalInvoiceAmount)) * 100)}%`
                        : '10%'
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onOpenCreateInvoice('cash')}
            className="mt-5 w-full py-2 px-3 border border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-2xs cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" /> {t('dash.create_invoice', 'Create an Invoice')}
          </motion.button>
        </motion.div>

        {/* CARD 3: CUSTOMER, VENDOR, PRODUCT */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ duration: 0.2 }}
          className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-lg transition-all space-y-3"
        >
          <div className="pb-2 border-b border-slate-100">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-600" />
              {t('dash.cust_vend_prod', 'CUSTOMER, VENDOR, PRODUCT')}
            </span>
          </div>

          {/* Customer Stacked Item */}
          <div className="p-3 border border-slate-200/80 rounded-xl bg-slate-50/50 hover:bg-purple-50/30 flex items-center justify-between transition-all">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700 font-bold">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <span className="text-base font-extrabold text-emerald-800 block">
                  {metrics.customerCount} {language === 'BN' ? 'জন গ্রাহক' : 'Customers'}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">Registered Directory</span>
              </div>
            </div>
            <button
              onClick={onOpenCreateCustomer}
              className="text-xs font-bold text-blue-600 hover:text-blue-800 px-2.5 py-1 bg-white border border-slate-200 rounded-lg hover:border-blue-300 shadow-2xs flex items-center gap-1"
            >
              <PlusCircle className="w-3.5 h-3.5" /> {language === 'BN' ? 'যুক্ত' : 'Create'}
            </button>
          </div>

          {/* Vendor Stacked Item */}
          <div className="p-3 border border-slate-200/80 rounded-xl bg-slate-50/50 hover:bg-amber-50/30 flex items-center justify-between transition-all">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-100 text-amber-700 font-bold">
                <Building className="w-4 h-4" />
              </div>
              <div>
                <span className="text-base font-extrabold text-amber-800 block">
                  {metrics.vendorCount} {language === 'BN' ? 'জন ভেন্ডর' : 'Vendors'}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">Suppliers & Imports</span>
              </div>
            </div>
            <button
              onClick={onOpenCreateVendor}
              className="text-xs font-bold text-blue-600 hover:text-blue-800 px-2.5 py-1 bg-white border border-slate-200 rounded-lg hover:border-blue-300 shadow-2xs flex items-center gap-1"
            >
              <PlusCircle className="w-3.5 h-3.5" /> {language === 'BN' ? 'যুক্ত' : 'Create'}
            </button>
          </div>

          {/* Product Stacked Item */}
          <div className="p-3 border border-slate-200/80 rounded-xl bg-slate-50/50 hover:bg-orange-50/30 flex items-center justify-between transition-all">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-orange-100 text-orange-600 font-bold">
                <Package className="w-4 h-4" />
              </div>
              <div>
                <span className="text-base font-extrabold text-orange-600 block">
                  {metrics.productCount} {language === 'BN' ? 'টি পণ্য' : 'Items'}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">In Inventory Catalog</span>
              </div>
            </div>
            <button
              onClick={onOpenCreateProduct}
              className="text-xs font-bold text-blue-600 hover:text-blue-800 px-2.5 py-1 bg-white border border-slate-200 rounded-lg hover:border-blue-300 shadow-2xs flex items-center gap-1"
            >
              <PlusCircle className="w-3.5 h-3.5" /> {language === 'BN' ? 'যুক্ত' : 'Create'}
            </button>
          </div>
        </motion.div>
      </div>

      {/* ROW 2: EXPENSE BREAKDOWN | PRODUCT SUMMARY | SALES */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">

        {/* CARD 1: EXPENSE BREAKDOWN */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-red-500" />
                {t('dash.expense_breakdown', 'EXPENSE BREAKDOWN')}
              </span>
              <select
                value={expenseFilter}
                onChange={e => setExpenseFilter(e.target.value as DateFilterType)}
                className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 px-2.5 py-1 rounded-lg border border-slate-200 cursor-pointer focus:outline-hidden"
              >
                <option value="Today">{translateFilter('Today')} ▾</option>
                <option value="This Week">{translateFilter('This Week')} ▾</option>
                <option value="This Month">{translateFilter('This Month')} ▾</option>
                <option value="This Year">{translateFilter('This Year')} ▾</option>
              </select>
            </div>

            <div className="mt-4 p-4 rounded-xl bg-red-50/40 border border-red-100">
              <span className="text-xs text-red-600 font-bold block mb-1">Total Operating Cost</span>
              <span className="text-2xl font-extrabold text-red-700 block tracking-tight">
                {formatCurrency(metrics.totalExpenses)}
              </span>
              <span className="text-[10px] text-slate-500 font-medium block mt-1">
                {language === 'BN' ? 'গত ৩০ দিনের সার্বিক পরিচালনা খরচ' : 'Operating costs recorded across company accounts'}
              </span>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between pt-3 border-t border-slate-100">
            <button
              onClick={onOpenAddExpense}
              className="py-2 px-3 border border-slate-300 hover:bg-slate-50 text-blue-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <PlusCircle className="w-4 h-4 text-blue-600" /> {t('dash.add_expense', 'Add Expense')}
            </button>
            <button
              onClick={() => onNavigate('acc-expense')}
              className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
            >
              {t('dash.view_all', 'View All')} <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* CARD 2: PRODUCT SUMMARY */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition-all">
          <div className="pb-3 border-b border-slate-100">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-2">
              <Box className="w-4 h-4 text-orange-500" />
              {t('dash.product_summary', 'PRODUCT SUMMARY')}
            </span>
          </div>

          <div className="mt-3 space-y-2.5">
            {/* Out of stock */}
            <div
              onClick={() => onNavigate('inv-low-stock')}
              className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50/80 hover:bg-blue-50/60 cursor-pointer transition-all border border-slate-200/70"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-100 text-blue-600">
                  <Box className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-700">
                  {t('dash.out_of_stock', 'Out of Stock')}
                </span>
              </div>
              <span className="text-sm font-extrabold text-blue-900 bg-white px-2.5 py-0.5 rounded-lg border border-slate-200">
                {metrics.outOfStockCount}
              </span>
            </div>

            {/* Low stock alert */}
            <div
              onClick={() => onNavigate('inv-low-stock')}
              className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50/80 hover:bg-amber-50/60 cursor-pointer transition-all border border-slate-200/70"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-amber-100 text-amber-600">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-700">
                  {t('dash.low_stock_alert', 'Low Stock Alert')}
                </span>
              </div>
              <span className="text-sm font-extrabold text-amber-800 bg-white px-2.5 py-0.5 rounded-lg border border-slate-200">
                {metrics.lowStockCount}
              </span>
            </div>

            {/* Expired Products */}
            <div
              onClick={() => onNavigate('prod-list')}
              className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50/80 hover:bg-red-50/60 cursor-pointer transition-all border border-slate-200/70"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-red-100 text-red-600">
                  <Calendar className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-700">
                  {t('dash.expired_products', 'Expired Products')}
                </span>
              </div>
              <span className="text-sm font-extrabold text-red-700 bg-white px-2.5 py-0.5 rounded-lg border border-slate-200">
                {metrics.expiredProductsCount}
              </span>
            </div>

            {/* No Sales Products */}
            <div
              onClick={() => onNavigate('prod-list')}
              className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50/80 hover:bg-emerald-50/60 cursor-pointer transition-all border border-slate-200/70"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-100 text-emerald-600">
                  <ShoppingCart className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-700">
                  {t('dash.no_sales_products', 'No Sales Products')}
                </span>
              </div>
              <span className="text-sm font-extrabold text-emerald-800 bg-white px-2.5 py-0.5 rounded-lg border border-slate-200">
                {metrics.noSalesProductsCount}
              </span>
            </div>
          </div>
        </div>

        {/* CARD 3: SALES */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition-all">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              {t('dash.sales', 'SALES')}
            </span>
            <select
              value={salesFilter}
              onChange={e => setSalesFilter(e.target.value as DateFilterType)}
              className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 px-2.5 py-1 rounded-lg border border-slate-200 cursor-pointer focus:outline-hidden"
            >
              <option value="Today">{translateFilter('Today')} ▾</option>
              <option value="This Week">{translateFilter('This Week')} ▾</option>
              <option value="This Month">{translateFilter('This Month')} ▾</option>
              <option value="This Year">{translateFilter('This Year')} ▾</option>
            </select>
          </div>

          <div className="mt-3 space-y-2">
            <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">
                {t('dash.total_sales', 'Total Sales')}
              </span>
              <span className="text-base font-extrabold text-blue-700">
                {formatCurrency(metrics.totalSalesAmount)}
              </span>
            </div>

            <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">
                {t('dash.return_amount', 'Return Amount')}
              </span>
              <span className="text-base font-extrabold text-amber-700">
                {formatCurrency(metrics.returnAmount)}
              </span>
            </div>

            <div className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">
                {t('dash.cogs', 'COGS (Cost of Goods Sold)')}
              </span>
              <span className="text-base font-extrabold text-red-600">
                {formatCurrency(metrics.cogs)}
              </span>
            </div>

            <div className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/60 flex items-center justify-between">
              <span className="text-xs font-extrabold text-emerald-900">
                {t('dash.gross_profit', 'Gross Profit')}
              </span>
              <span className="text-base font-black text-emerald-700">
                {formatCurrency(metrics.grossProfit)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ROW 3: OVERDUE INVOICES | PAYABLE BILLS | CASH & BANK */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">

        {/* CARD 1: OVERDUE INVOICES */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between min-h-[240px]">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500" />
                {t('dash.overdue_invoices', 'OVERDUE INVOICES')}
              </span>
              <select
                value={overdueFilter}
                onChange={e => setOverdueFilter(e.target.value as DateFilterType)}
                className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 px-2.5 py-1 rounded-lg border border-slate-200 cursor-pointer focus:outline-hidden"
              >
                <option value="Today">{translateFilter('Today')} ▾</option>
                <option value="This Week">{translateFilter('This Week')} ▾</option>
                <option value="This Month">{translateFilter('This Month')} ▾</option>
                <option value="This Year">{translateFilter('This Year')} ▾</option>
              </select>
            </div>

            <div className="mt-3">
              {metrics.overdueInvoices.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 font-medium">
                  {language === 'BN' ? 'কোনো বকেয়া ইনভয়েস নেই' : 'No overdue invoices found'}
                </div>
              ) : (
                <div className="space-y-2">
                  {metrics.overdueInvoices.slice(0, 3).map(inv => (
                    <div
                      key={inv.id}
                      onClick={() => onNavigate('sales-invoice')}
                      className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-blue-50/50 flex items-center justify-between text-xs cursor-pointer transition-colors"
                    >
                      <div>
                        <span className="font-bold text-blue-700 block">{inv.invoiceNumber}</span>
                        <span className="text-slate-600 font-medium">{inv.customerName}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-red-600 block">{formatCurrency(inv.dueAmount)}</span>
                        <span className="text-[10px] text-slate-400 font-medium">Due: {inv.dueDate}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[11px] text-slate-500 font-medium">{language === 'BN' ? 'গ্রাহক কিস্তি ও বাকি' : 'Receivables & EMI'}</span>
            <button
              onClick={() => onNavigate('sales-payment-rcvd')}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
            >
              <span>{language === 'BN' ? 'আদায় ও হিসাব' : 'Collect & View'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* CARD 2: PAYABLE BILLS */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between min-h-[240px]">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-amber-600" />
                {t('dash.payable_bills', 'PAYABLE BILLS')}
              </span>
              <select
                value={payableFilter}
                onChange={e => setPayableFilter(e.target.value as DateFilterType)}
                className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 px-2.5 py-1 rounded-lg border border-slate-200 cursor-pointer focus:outline-hidden"
              >
                <option value="Today">{translateFilter('Today')} ▾</option>
                <option value="This Week">{translateFilter('This Week')} ▾</option>
                <option value="This Month">{translateFilter('This Month')} ▾</option>
                <option value="This Year">{translateFilter('This Year')} ▾</option>
              </select>
            </div>

            <div className="mt-3">
              {metrics.payableBills.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 font-medium">
                  {language === 'BN' ? 'কোনো পেয়েবল বিল নেই' : 'No payable bills found'}
                </div>
              ) : (
                <div className="space-y-2">
                  {metrics.payableBills.slice(0, 3).map(pur => (
                    <div
                      key={pur.id}
                      onClick={() => onNavigate('purchase-payment-made')}
                      className="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-amber-50/50 flex items-center justify-between text-xs cursor-pointer transition-colors"
                    >
                      <div>
                        <span className="font-bold text-indigo-700 block">{pur.purchaseNumber}</span>
                        <span className="text-slate-600 font-medium">{pur.supplierName}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-amber-600 block">{formatCurrency(pur.dueAmount)}</span>
                        <span className="text-[10px] text-slate-400 font-medium">Due: {pur.dueDate}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[11px] text-slate-500 font-medium">{language === 'BN' ? 'সাপ্লায়ার দেনা ও বিল' : 'Vendor Payables'}</span>
            <button
              onClick={() => onNavigate('purchase-payment-made')}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
            >
              <span>{language === 'BN' ? 'পরিশোধ ও হিসাব' : 'Pay & View'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* CARD 3: CASH & BANK */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
          <div>
            <div className="pb-3 border-b border-slate-100">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <Building className="w-4 h-4 text-emerald-600" />
                {t('dash.cash_and_bank', 'CASH & BANK')}
              </span>
            </div>

            <div className="mt-3 space-y-3">
              <div className="p-2.5 rounded-xl bg-emerald-50/40 border border-emerald-100">
                <span className="text-xs font-bold text-emerald-800 block">{t('dash.cash_on_hand', 'Cash on Hand')}</span>
                <div className="flex items-center justify-between mt-0.5">
                  <span className="text-xs text-slate-600 font-medium">Account Balance:</span>
                  <span className="text-sm font-extrabold text-slate-900">
                    {formatCurrency(metrics.cashOnHand)}
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-blue-50/40 border border-blue-100">
                <span className="text-xs font-bold text-blue-800 block">{t('dash.accounts_receivable', 'Accounts Receivable')}</span>
                <div className="flex items-center justify-between mt-0.5">
                  <span className="text-xs text-slate-600 font-medium">Account Balance:</span>
                  <span className="text-sm font-extrabold text-blue-950">
                    {formatCurrency(metrics.accountsReceivable)}
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-amber-50/40 border border-amber-100">
                <span className="text-xs font-bold text-amber-800 block">{t('dash.accounts_payable', 'Accounts Payable')}</span>
                <div className="flex items-center justify-between mt-0.5">
                  <span className="text-xs text-slate-600 font-medium">Account Balance:</span>
                  <span className="text-sm font-extrabold text-slate-900">
                    {formatCurrency(metrics.accountsPayable)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
            <button
              onClick={onOpenCreateAccount}
              className="py-1.5 px-3 border border-slate-300 hover:bg-slate-50 text-blue-700 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-2xs"
            >
              <PlusCircle className="w-3.5 h-3.5 text-blue-600" /> {t('dash.create_account', 'Create Account')}
            </button>
            <button
              onClick={() => onNavigate('acc-cash-bank')}
              className="text-xs font-bold text-blue-600 hover:underline"
            >
              {t('dash.view_all', 'View All')}
            </button>
          </div>
        </div>
      </div>

      {/* ROW 4: CASH & BANK ACTIVITY TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition-all">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-2">
            <Activity className="w-4 h-4 text-blue-600" />
            {t('dash.cash_bank_activity', 'CASH & BANK ACTIVITY')}
          </span>
          <select
            value={activityFilter}
            onChange={e => setActivityFilter(e.target.value as DateFilterType)}
            className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 px-2.5 py-1 rounded-lg border border-slate-200 cursor-pointer focus:outline-hidden"
          >
            <option value="Today">{translateFilter('Today')} ▾</option>
            <option value="This Week">{translateFilter('This Week')} ▾</option>
            <option value="This Month">{translateFilter('This Month')} ▾</option>
            <option value="This Year">{translateFilter('This Year')} ▾</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/80">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100/70 text-slate-700 font-bold">
                <th className="py-3 px-4">{t('dash.account', 'Account')}</th>
                <th className="py-3 px-4">{t('dash.opening', 'Opening')}</th>
                <th className="py-3 px-4">{t('dash.in', 'In (+)')}</th>
                <th className="py-3 px-4">{t('dash.out', 'Out (-)')}</th>
                <th className="py-3 px-4">{t('dash.closing', 'Closing')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {metrics.activityRows.map(row => (
                <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-900">{row.accountName}</td>
                  <td className="py-3.5 px-4 font-medium text-slate-600">{formatCurrency(row.opening)}</td>
                  <td className="py-3.5 px-4 text-emerald-600 font-bold">{formatCurrency(row.in)}</td>
                  <td className="py-3.5 px-4 text-red-600 font-bold">{formatCurrency(row.out)}</td>
                  <td className="py-3.5 px-4 font-extrabold text-blue-900">{formatCurrency(row.closing)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Daily Full Work & Day Closing Modal */}
      <DailyWorkSummaryModal
        isOpen={isDayWorkModalOpen}
        onClose={() => setIsDayWorkModalOpen(false)}
        onNavigate={onNavigate}
        onOpenCreateInvoice={onOpenCreateInvoice}
      />
    </motion.div>
  );
};
