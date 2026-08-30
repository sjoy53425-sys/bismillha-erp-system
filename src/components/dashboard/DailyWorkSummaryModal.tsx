import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Calendar,
  DollarSign,
  TrendingUp,
  ShoppingCart,
  Receipt,
  Package,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Users,
  Printer,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  FileText,
  CreditCard,
  Building,
  Tag,
  Wrench,
  Sparkles,
  ArrowRightLeft,
  PieChart,
  HelpCircle,
  Download,
  AlertCircle
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { DailyFullWorkSummary, SaleInvoice } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { printHtml } from '../../utils/printUtility';

interface DailyWorkSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialDate?: string;
  onNavigate?: (route: string) => void;
  onOpenCreateInvoice?: (mode?: 'cash' | 'due' | 'collection') => void;
}

export const DailyWorkSummaryModal: React.FC<DailyWorkSummaryModalProps> = ({
  isOpen,
  onClose,
  initialDate,
  onNavigate,
  onOpenCreateInvoice
}) => {
  const { language, t } = useLanguage();
  const isBN = language === 'BN';

  const todayStr = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  const [selectedDate, setSelectedDate] = useState<string>(initialDate || todayStr);
  const [activeTab, setActiveTab] = useState<'overview' | 'sales' | 'collections' | 'purchases' | 'expenses' | 'daybook' | 'customers'>(
    'overview'
  );

  // Update selected date if initialDate changes when opening
  React.useEffect(() => {
    if (initialDate) {
      setSelectedDate(initialDate);
    }
  }, [initialDate, isOpen]);

  const settings = ERPStore.getSettings();
  const symbol = settings.currencySymbol || '৳';

  const formatCurrency = (val: number) => {
    return `${symbol} ${(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatShortCurrency = (val: number) => {
    return `${symbol} ${(val || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  };

  // Get full work summary data for selected date
  const summary: DailyFullWorkSummary = useMemo(() => {
    return ERPStore.getDailyFullWorkSummary(selectedDate);
  }, [selectedDate, isOpen]);

  // Date stepper handlers
  const handlePrevDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 1);
    const newStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    setSelectedDate(newStr);
  };

  const handleNextDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + 1);
    const newStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    setSelectedDate(newStr);
  };

  const handleSetToday = () => {
    setSelectedDate(todayStr);
  };

  // Generate and print Daily Closing Sheet
  const handlePrintDailyClosing = () => {
    const company = settings.companyName || 'Bismillah Electronics & Enterprise';
    const address = settings.address || '';
    const phone = settings.phone || '';
    const email = settings.email || '';

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>Daily Closing Summary - ${summary.date}</title>
        <style>
          @page { size: A4 portrait; margin: 12mm; }
          body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 12px; color: #1e293b; line-height: 1.4; margin: 0; padding: 0; }
          .header { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 15px; }
          .title { font-size: 20px; font-weight: bold; color: #0f172a; margin: 0; text-transform: uppercase; }
          .subtitle { font-size: 11px; color: #475569; margin-top: 3px; }
          .report-tag { display: inline-block; background: #e2e8f0; color: #0f172a; padding: 3px 12px; font-size: 12px; font-weight: bold; border-radius: 4px; margin-top: 6px; }
          
          .grid-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 15px; }
          .stat-box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; background: #f8fafc; }
          .stat-title { font-size: 10px; text-transform: uppercase; font-weight: bold; color: #64748b; margin-bottom: 3px; }
          .stat-val { font-size: 14px; font-weight: bold; color: #0f172a; }
          .stat-sub { font-size: 9px; color: #64748b; margin-top: 2px; }

          .section { margin-bottom: 15px; }
          .section-title { font-size: 12px; font-weight: bold; background: #f1f5f9; padding: 5px 8px; border-left: 4px solid #2563eb; color: #0f172a; text-transform: uppercase; margin-bottom: 6px; }
          
          table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 8px; }
          th { background: #e2e8f0; color: #1e293b; font-weight: bold; text-align: left; padding: 5px 6px; border: 1px solid #cbd5e1; }
          td { padding: 4px 6px; border: 1px solid #cbd5e1; }
          .text-right { text-align: right; }
          .text-center { text-align: center; }
          .font-bold { font-weight: bold; }
          .highlight-row { background: #f8fafc; font-weight: bold; }

          .footer-signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 40px; text-align: center; }
          .sig-line { border-top: 1px dashed #64748b; padding-top: 5px; font-size: 10px; font-weight: bold; color: #334155; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">${company}</div>
          <div class="subtitle">${address} | Phone: ${phone} ${email ? `| Email: ${email}` : ''}</div>
          <div class="report-tag">দৈনিক হিসাব ও ক্লোজিং বিবরণী / DAILY WORK & CLOSING SHEET</div>
          <div style="margin-top: 4px; font-size: 11px; font-weight: bold; color: #1e293b;">
            Date: ${summary.formattedDate} (${summary.date}) | Generated: ${new Date().toLocaleTimeString()}
          </div>
        </div>

        <div class="grid-stats">
          <div class="stat-box">
            <div class="stat-title">Total Sales (মোট বিক্রয়)</div>
            <div class="stat-val">${symbol} ${summary.totalSales.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
            <div class="stat-sub">${summary.invoiceCount} Invoices | Cash: ${symbol} ${summary.salesPaidCash.toLocaleString()}</div>
          </div>
          <div class="stat-box">
            <div class="stat-title">Total Collection (মোট আদায়)</div>
            <div class="stat-val" style="color: #059669;">${symbol} ${summary.totalCollections.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
            <div class="stat-sub">Due Coll: ${symbol} ${summary.customerDueCollections.toLocaleString()} | EMI: ${symbol} ${summary.installmentCollectionsTotal.toLocaleString()}</div>
          </div>
          <div class="stat-box">
            <div class="stat-title">Total Outflows (মোট খরচ ও পরিশোধ)</div>
            <div class="stat-val" style="color: #dc2626;">${symbol} ${summary.totalCashOutflows.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
            <div class="stat-sub">Purch: ${symbol} ${summary.purchasesPaidCash.toLocaleString()} | Exp: ${symbol} ${summary.totalExpenses.toLocaleString()}</div>
          </div>
          <div class="stat-box">
            <div class="stat-title">Net Day Flow (নিট ক্যাশ ব্যালেন্স)</div>
            <div class="stat-val" style="color: ${summary.netCashFlow >= 0 ? '#059669' : '#dc2626'};">${symbol} ${summary.netCashFlow.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
            <div class="stat-sub">Est. Net Profit: ${symbol} ${summary.netProfit.toLocaleString()}</div>
          </div>
        </div>

        <!-- 1. SALES INVOICES -->
        <div class="section">
          <div class="section-title">১. বিক্রয় ও ইনভয়েস বিবরণী (Sales Invoices Summary) - ${summary.invoiceCount} Invoices</div>
          ${
            summary.invoices.length === 0
              ? '<div style="font-style: italic; color: #64748b; padding: 4px;">আজ কোনো বিক্রয় হয়নি (No sales recorded for this date).</div>'
              : `
            <table>
              <thead>
                <tr>
                  <th style="width: 15%;">Invoice #</th>
                  <th style="width: 25%;">Customer</th>
                  <th style="width: 15%;">Payment</th>
                  <th class="text-right" style="width: 15%;">Grand Total</th>
                  <th class="text-right" style="width: 15%;">Cash Paid</th>
                  <th class="text-right" style="width: 15%;">Due Balance</th>
                </tr>
              </thead>
              <tbody>
                ${summary.invoices
                  .map(
                    inv => `
                  <tr>
                    <td>${inv.invoiceNumber}</td>
                    <td>${inv.customerName || 'Walk-in'}</td>
                    <td>${inv.paymentMethod || 'Cash'}</td>
                    <td class="text-right font-bold">${symbol} ${inv.grandTotal.toLocaleString()}</td>
                    <td class="text-right" style="color: #059669;">${symbol} ${inv.paidAmount.toLocaleString()}</td>
                    <td class="text-right" style="color: ${inv.dueAmount > 0 ? '#dc2626' : '#64748b'};">${symbol} ${inv.dueAmount.toLocaleString()}</td>
                  </tr>
                `
                  )
                  .join('')}
                <tr class="highlight-row">
                  <td colspan="3" class="text-right">Total:</td>
                  <td class="text-right">${symbol} ${summary.totalSales.toLocaleString()}</td>
                  <td class="text-right" style="color: #059669;">${symbol} ${summary.salesPaidCash.toLocaleString()}</td>
                  <td class="text-right" style="color: #dc2626;">${symbol} ${summary.salesDueAmount.toLocaleString()}</td>
                </tr>
              </tbody>
            </table>
          `
          }
        </div>

        <!-- 2. COLLECTIONS & DUE PAYMENTS -->
        <div class="section">
          <div class="section-title">২. আদায় ও কালেকশন (Due & Installment Collections)</div>
          <table>
            <thead>
              <tr>
                <th>Type</th>
                <th>Party / Customer</th>
                <th>Reference / Agreement</th>
                <th>Method / Account</th>
                <th class="text-right">Collected Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Sales Cash (বিক্রয় নগদ)</td>
                <td>Today's Walk-in & Invoices</td>
                <td>${summary.invoiceCount} Invoices</td>
                <td>Cash & POS</td>
                <td class="text-right font-bold">${symbol} ${summary.salesPaidCash.toLocaleString()}</td>
              </tr>
              ${summary.customerPayments
                .map(
                  cp => `
                <tr>
                  <td>Customer Due (বকেয়া আদায়)</td>
                  <td>${cp.customerName}</td>
                  <td>${cp.receiptNumber || cp.invoiceNumber || '-'}</td>
                  <td>${cp.paymentMethod} (${cp.accountName || 'Cash'})</td>
                  <td class="text-right font-bold" style="color: #059669;">${symbol} ${cp.amount.toLocaleString()}</td>
                </tr>
              `
                )
                .join('')}
              ${summary.installmentCollections
                .map(
                  ic => `
                <tr>
                  <td>EMI Installment (কিস্তি আদায়)</td>
                  <td>${ic.customerName}</td>
                  <td>${ic.agreementNo} (${ic.installmentNo === 0 ? 'Down Payment' : `Inst #${ic.installmentNo}`})</td>
                  <td>${ic.paymentMethod || 'Cash'}</td>
                  <td class="text-right font-bold" style="color: #059669;">${symbol} ${ic.amount.toLocaleString()}</td>
                </tr>
              `
                )
                .join('')}
              <tr class="highlight-row">
                <td colspan="4" class="text-right">Total Collections (সর্বমোট নগদ আদায়):</td>
                <td class="text-right" style="color: #059669;">${symbol} ${summary.totalCollections.toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 3. EXPENSES & PURCHASES -->
        <div class="section">
          <div class="section-title">৩. খরচ ও ক্রয় পরিশোধ (Expenses & Outflows)</div>
          <table>
            <thead>
              <tr>
                <th>Category / Type</th>
                <th>Description / Payee</th>
                <th>Account</th>
                <th class="text-right">Paid Outflow</th>
              </tr>
            </thead>
            <tbody>
              ${
                summary.purchasesPaidCash > 0
                  ? `
                <tr>
                  <td>Stock Purchases (পণ্য ক্রয় নগদ)</td>
                  <td>${summary.purchaseCount} Purchase Invoices</td>
                  <td>Vendor Payments</td>
                  <td class="text-right font-bold">${symbol} ${summary.purchasesPaidCash.toLocaleString()}</td>
                </tr>
              `
                  : ''
              }
              ${summary.supplierPayments
                .map(
                  sp => `
                <tr>
                  <td>Supplier Due (মহাজন বকেয়া পরিশোধ)</td>
                  <td>${sp.supplierName} (${sp.paymentNumber})</td>
                  <td>${sp.accountName || 'Cash'}</td>
                  <td class="text-right font-bold" style="color: #dc2626;">${symbol} ${sp.amount.toLocaleString()}</td>
                </tr>
              `
                )
                .join('')}
              ${summary.expenses
                .map(
                  exp => `
                <tr>
                  <td>Expense (${exp.category})</td>
                  <td>${exp.description || exp.payee || exp.expenseNumber}</td>
                  <td>${exp.accountName || 'Cash'}</td>
                  <td class="text-right font-bold" style="color: #dc2626;">${symbol} ${exp.amount.toLocaleString()}</td>
                </tr>
              `
                )
                .join('')}
              <tr class="highlight-row">
                <td colspan="3" class="text-right">Total Cash Outflows (সর্বমোট পরিশোধ):</td>
                <td class="text-right" style="color: #dc2626;">${symbol} ${summary.totalCashOutflows.toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 4. CLOSING CASH BALANCE -->
        <div style="border: 2px solid #0f172a; padding: 8px 12px; background: #f8fafc; border-radius: 6px; margin-top: 10px;">
          <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: bold;">
            <span>TOTAL CASH INFLOW (মোট আদায়): ${symbol} ${summary.totalCollections.toLocaleString()}</span>
            <span>TOTAL CASH OUTFLOW (মোট খরচ): ${symbol} ${summary.totalCashOutflows.toLocaleString()}</span>
            <span style="color: ${summary.netCashFlow >= 0 ? '#059669' : '#dc2626'};">NET BALANCE (দিনের নিট ব্যালেন্স): ${symbol} ${summary.netCashFlow.toLocaleString()}</span>
          </div>
        </div>

        <div class="footer-signatures">
          <div class="sig-line">Prepared By (ক্যাশিয়ার / প্রস্তুতকারক)</div>
          <div class="sig-line">Checked By (হিসাবরক্ষক)</div>
          <div class="sig-line">Approved By (স্বত্বাধিকারী / ম্যানেজার)</div>
        </div>
      </body>
      </html>
    `;

    printHtml(html, `Daily_Closing_${summary.date}`);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto bg-slate-950/70 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 15 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="bg-white rounded-2xl shadow-2xl border border-slate-200/90 w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden ring-1 ring-slate-900/5"
        >
          {/* Top Modal Header */}
          <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white px-5 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-white/10 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-400/30 flex items-center justify-center text-blue-300 shadow-inner">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-black tracking-tight">
                    {isBN ? 'দৈনিক পূর্ণাঙ্গ কাজের হিসাব ও খতিয়ান' : "Day's Full Work & Closing Ledger"}
                  </h2>
                  {summary.isToday && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold">
                      {isBN ? 'আজকের লাইভ দিন' : "Today's Live"}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300">
                  {summary.formattedDate} • {isBN ? 'বিক্রয়, কালেকশন, ক্রয়, খরচ ও জাবেদা' : 'Sales, collections, purchases, expenses & daily timeline'}
                </p>
              </div>
            </div>

            {/* Date Navigator Controls & Print Action */}
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
              {/* Date Stepper Controls */}
              <div className="inline-flex items-center bg-slate-800/80 border border-slate-700/80 rounded-xl p-1 gap-1 shadow-inner">
                <button
                  type="button"
                  onClick={handlePrevDay}
                  className="p-1.5 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg transition-colors cursor-pointer"
                  title="Previous Day"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <input
                  type="date"
                  value={selectedDate}
                  onChange={e => setSelectedDate(e.target.value)}
                  className="bg-transparent text-white text-xs font-bold px-2 py-1 focus:outline-hidden cursor-pointer border-none"
                />

                <button
                  type="button"
                  onClick={handleNextDay}
                  disabled={selectedDate >= todayStr}
                  className="p-1.5 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                  title="Next Day"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                {!summary.isToday && (
                  <button
                    type="button"
                    onClick={handleSetToday}
                    className="px-2 py-1 bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold rounded-md ml-1 transition-all cursor-pointer"
                  >
                    {isBN ? 'আজ' : 'Today'}
                  </button>
                )}
              </div>

              {/* Print Daily Closing Sheet Button */}
              <button
                type="button"
                onClick={handlePrintDailyClosing}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/30 transition-all cursor-pointer"
                title="Print Day Closing Sheet"
              >
                <Printer className="w-4 h-4" />
                <span className="hidden sm:inline">{isBN ? 'ক্লোজিং প্রিন্ট' : 'Print Sheet'}</span>
              </button>

              {/* Close Button */}
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Modal Body: Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-slate-50/50">
            {/* 6 Executive Metric Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {/* 1. Total Sales */}
              <div className="bg-white p-3.5 rounded-2xl border border-blue-100 shadow-2xs flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 flex items-center gap-1">
                    <ShoppingCart className="w-3.5 h-3.5 text-blue-600" />
                    {isBN ? 'মোট বিক্রয়' : 'Gross Sales'}
                  </span>
                  <span className="text-base sm:text-lg font-black text-slate-900 block mt-1">
                    {formatShortCurrency(summary.totalSales)}
                  </span>
                </div>
                <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-500 font-medium space-y-0.5">
                  <div className="flex justify-between">
                    <span>{isBN ? 'ইনভয়েস:' : 'Invoices:'}</span>
                    <strong className="text-slate-800">{summary.invoiceCount}</strong>
                  </div>
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>{isBN ? 'নগদ:' : 'Cash:'}</span>
                    <span>{formatShortCurrency(summary.salesPaidCash)}</span>
                  </div>
                </div>
              </div>

              {/* 2. Total Collections (Inflow) */}
              <div className="bg-white p-3.5 rounded-2xl border border-emerald-100 shadow-2xs flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                    {isBN ? 'মোট আদায় (Inflow)' : 'Total Inflow'}
                  </span>
                  <span className="text-base sm:text-lg font-black text-emerald-600 block mt-1">
                    {formatShortCurrency(summary.totalCollections)}
                  </span>
                </div>
                <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-500 font-medium space-y-0.5">
                  <div className="flex justify-between">
                    <span>{isBN ? 'বকেয়া আদায়:' : 'Due Coll:'}</span>
                    <strong className="text-slate-800">{formatShortCurrency(summary.customerDueCollections)}</strong>
                  </div>
                  <div className="flex justify-between text-purple-600 font-semibold">
                    <span>{isBN ? 'কিস্তি আদায়:' : 'EMI Coll:'}</span>
                    <span>{formatShortCurrency(summary.installmentCollectionsTotal)}</span>
                  </div>
                </div>
              </div>

              {/* 3. Total Purchases */}
              <div className="bg-white p-3.5 rounded-2xl border border-indigo-100 shadow-2xs flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 flex items-center gap-1">
                    <Package className="w-3.5 h-3.5 text-indigo-600" />
                    {isBN ? 'মোট ক্রয়' : 'Purchases'}
                  </span>
                  <span className="text-base sm:text-lg font-black text-indigo-900 block mt-1">
                    {formatShortCurrency(summary.totalPurchases)}
                  </span>
                </div>
                <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-500 font-medium space-y-0.5">
                  <div className="flex justify-between">
                    <span>{isBN ? 'বিল সংখ্যা:' : 'Bills:'}</span>
                    <strong className="text-slate-800">{summary.purchaseCount}</strong>
                  </div>
                  <div className="flex justify-between text-indigo-600 font-semibold">
                    <span>{isBN ? 'পরিশোধ:' : 'Paid:'}</span>
                    <span>{formatShortCurrency(summary.purchasesPaidCash)}</span>
                  </div>
                </div>
              </div>

              {/* 4. Total Expenses */}
              <div className="bg-white p-3.5 rounded-2xl border border-amber-100 shadow-2xs flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 flex items-center gap-1">
                    <Receipt className="w-3.5 h-3.5 text-amber-600" />
                    {isBN ? 'দোকান খরচ' : 'Daily Expenses'}
                  </span>
                  <span className="text-base sm:text-lg font-black text-amber-600 block mt-1">
                    {formatShortCurrency(summary.totalExpenses)}
                  </span>
                </div>
                <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-500 font-medium space-y-0.5">
                  <div className="flex justify-between">
                    <span>{isBN ? 'ভাউচার:' : 'Vouchers:'}</span>
                    <strong className="text-slate-800">{summary.expenseCount}</strong>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>{isBN ? 'ক্যাটেগরি:' : 'Categories:'}</span>
                    <span>{Object.keys(summary.expensesByCategory).length}</span>
                  </div>
                </div>
              </div>

              {/* 5. Net Cash Flow (Day Balance) */}
              <div
                className={`p-3.5 rounded-2xl border shadow-2xs flex flex-col justify-between ${
                  summary.netCashFlow >= 0
                    ? 'bg-emerald-50/40 border-emerald-200'
                    : 'bg-red-50/40 border-red-200'
                }`}
              >
                <div>
                  <span
                    className={`text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1 ${
                      summary.netCashFlow >= 0 ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    {isBN ? 'নিট ক্যাশ ফ্লো' : 'Net Cash Flow'}
                  </span>
                  <span
                    className={`text-base sm:text-lg font-black block mt-1 ${
                      summary.netCashFlow >= 0 ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {formatShortCurrency(summary.netCashFlow)}
                  </span>
                </div>
                <div className="mt-2 pt-2 border-t border-slate-200/60 text-[10px] text-slate-600 font-medium space-y-0.5">
                  <div className="flex justify-between">
                    <span>{isBN ? 'আদায়:' : 'Inflow:'}</span>
                    <span className="text-emerald-600 font-bold">{formatShortCurrency(summary.totalCashInflows)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{isBN ? 'পরিশোধ:' : 'Outflow:'}</span>
                    <span className="text-red-600 font-bold">{formatShortCurrency(summary.totalCashOutflows)}</span>
                  </div>
                </div>
              </div>

              {/* 6. Estimated Gross/Net Profit */}
              <div className="bg-white p-3.5 rounded-2xl border border-purple-100 shadow-2xs flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-700 flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5 text-purple-600" />
                    {isBN ? 'আনুমানিক লাভ' : 'Day Est. Profit'}
                  </span>
                  <span className="text-base sm:text-lg font-black text-purple-900 block mt-1">
                    {formatShortCurrency(summary.netProfit)}
                  </span>
                </div>
                <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-500 font-medium space-y-0.5">
                  <div className="flex justify-between">
                    <span>{isBN ? 'গ্রস প্রফিট:' : 'Gross Profit:'}</span>
                    <strong className="text-purple-700">{formatShortCurrency(summary.grossProfit)}</strong>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>{isBN ? 'মার্জিন:' : 'Margin:'}</span>
                    <span>{summary.grossMarginPct.toFixed(1)}%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Tab Navigation Controls */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  activeTab === 'overview'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                }`}
              >
                <PieChart className="w-4 h-4" />
                <span>{isBN ? 'সারসংক্ষেপ ও ব্রেকডাউন' : 'Overview & Breakdown'}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('sales')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  activeTab === 'sales'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                }`}
              >
                <ShoppingCart className="w-4 h-4" />
                <span>{isBN ? `বিক্রয় (${summary.invoiceCount})` : `Sales Invoices (${summary.invoiceCount})`}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('collections')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  activeTab === 'collections'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                }`}
              >
                <DollarSign className="w-4 h-4" />
                <span>
                  {isBN
                    ? `আদায় ও কিস্তি (${summary.customerPayments.length + summary.installmentCollections.length})`
                    : `Collections (${summary.customerPayments.length + summary.installmentCollections.length})`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('purchases')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  activeTab === 'purchases'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                }`}
              >
                <Package className="w-4 h-4" />
                <span>{isBN ? `ক্রয় (${summary.purchaseCount})` : `Purchases (${summary.purchaseCount})`}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('expenses')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  activeTab === 'expenses'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                }`}
              >
                <Receipt className="w-4 h-4" />
                <span>{isBN ? `খরচ (${summary.expenseCount})` : `Expenses (${summary.expenseCount})`}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('daybook')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  activeTab === 'daybook'
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>{isBN ? `দৈনিক জাবেদা (${summary.totalTransactionsCount})` : `Day Book (${summary.totalTransactionsCount})`}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('customers')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  activeTab === 'customers'
                    ? 'bg-cyan-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>{isBN ? `গ্রাহক ও সেবা (${summary.newCustomers.length + summary.serviceTickets.length})` : `Customers & Service`}</span>
              </button>
            </div>

            {/* TAB CONTENT 1: OVERVIEW & BREAKDOWNS */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Cash Flow Balance Card */}
                  <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
                    <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                      <Wallet className="w-4 h-4 text-blue-600" />
                      {isBN ? 'দিনের নগদ হিসাব ক্লোজিং' : 'Cash Flow Reconciliation'}
                    </h3>

                    <div className="space-y-2.5 text-xs">
                      <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                        <span className="text-slate-600 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          {isBN ? 'বিক্রয় থেকে নগদ প্রাপ্তি:' : 'Cash collected from Sales:'}
                        </span>
                        <span className="font-bold text-slate-900">{formatCurrency(summary.salesPaidCash)}</span>
                      </div>

                      <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                        <span className="text-slate-600 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          {isBN ? 'পুরাতন বকেয়া আদায়:' : 'Customer Due Recoveries:'}
                        </span>
                        <span className="font-bold text-slate-900">{formatCurrency(summary.customerDueCollections)}</span>
                      </div>

                      <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                        <span className="text-slate-600 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-purple-500" />
                          {isBN ? 'কিস্তি / ডাউনপেমেন্ট আদায়:' : 'EMI & Downpayment Inflows:'}
                        </span>
                        <span className="font-bold text-purple-700">{formatCurrency(summary.installmentCollectionsTotal)}</span>
                      </div>

                      <div className="flex justify-between items-center py-2 bg-emerald-50/70 px-3 rounded-xl border border-emerald-100 font-bold">
                        <span className="text-emerald-900">{isBN ? 'সর্বমোট নগদ আদায় (Total Inflow):' : 'Total Cash Inflow:'}</span>
                        <span className="text-emerald-700 text-sm">{formatCurrency(summary.totalCollections)}</span>
                      </div>

                      <div className="flex justify-between items-center py-1.5 border-b border-slate-100 pt-2">
                        <span className="text-slate-600 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-red-500" />
                          {isBN ? 'ক্রয় পণ্য বাবদ নগদ পরিশোধ:' : 'Stock Purchases Cash Paid:'}
                        </span>
                        <span className="font-bold text-red-600">-{formatCurrency(summary.purchasesPaidCash)}</span>
                      </div>

                      <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                        <span className="text-slate-600 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-red-500" />
                          {isBN ? 'মহাজন বকেয়া পরিশোধ:' : 'Supplier Due Payments:'}
                        </span>
                        <span className="font-bold text-red-600">-{formatCurrency(summary.supplierPaymentsTotal)}</span>
                      </div>

                      <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                        <span className="text-slate-600 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-amber-500" />
                          {isBN ? 'দোকান ও পরিচালন খরচ:' : 'Shop Operating Expenses:'}
                        </span>
                        <span className="font-bold text-amber-600">-{formatCurrency(summary.totalExpenses)}</span>
                      </div>

                      <div className="flex justify-between items-center py-2 bg-red-50/70 px-3 rounded-xl border border-red-100 font-bold">
                        <span className="text-red-900">{isBN ? 'সর্বমোট নগদ খরচ (Total Outflow):' : 'Total Cash Outflow:'}</span>
                        <span className="text-red-700 text-sm">-{formatCurrency(summary.totalCashOutflows)}</span>
                      </div>

                      <div className="flex justify-between items-center py-3 bg-slate-900 text-white px-4 rounded-xl shadow-md font-bold mt-3">
                        <span>{isBN ? 'দিনের নিট ক্যাশ পরিবর্তন:' : "Net Day's Cash Position:"}</span>
                        <span className={`text-base font-black ${summary.netCashFlow >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {formatCurrency(summary.netCashFlow)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Payment Methods & Expense Distribution Card */}
                  <div className="space-y-5">
                    {/* Payment Mode Distribution */}
                    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
                      <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-emerald-600" />
                        {isBN ? 'পেমেন্ট মেথড অনুযায়ী আদায়' : 'Collections by Payment Method'}
                      </h3>

                      {Object.keys(summary.paymentMethods).length === 0 ? (
                        <div className="text-center py-4 text-xs text-slate-400 font-medium">
                          {isBN ? 'আজকের কোনো পেমেন্ট রেকর্ড নেই' : 'No payment records for this date'}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {Object.entries(summary.paymentMethods).map(([method, amount]) => (
                            <div key={method} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                              <span className="text-xs font-bold text-slate-800 flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                                {method}
                              </span>
                              <span className="text-xs font-extrabold text-blue-900">{formatCurrency(amount)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Expense by Category */}
                    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
                      <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                        <Tag className="w-4 h-4 text-amber-600" />
                        {isBN ? 'ক্যাটেগরি অনুযায়ী খরচ' : 'Expenses by Category'}
                      </h3>

                      {Object.keys(summary.expensesByCategory).length === 0 ? (
                        <div className="text-center py-4 text-xs text-slate-400 font-medium">
                          {isBN ? 'আজ কোনো খরচ লিপিবদ্ধ হয়নি' : 'No expenses logged for this date'}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {Object.entries(summary.expensesByCategory).map(([cat, amount]) => (
                            <div key={cat} className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50/50 border border-amber-100">
                              <span className="text-xs font-bold text-amber-900 flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                                {cat}
                              </span>
                              <span className="text-xs font-extrabold text-amber-800">{formatCurrency(amount)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT 2: SALES INVOICES */}
            {activeTab === 'sales' && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-black text-slate-900">
                      {isBN ? `বিক্রয় ইনভয়েস তালিকা (${summary.invoices.length}টি)` : `Sales Invoices List (${summary.invoices.length})`}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {isBN ? `মোট বিক্রয়: ${formatCurrency(summary.totalSales)} • নগদ: ${formatCurrency(summary.salesPaidCash)} • বকেয়া: ${formatCurrency(summary.salesDueAmount)}` : `Gross: ${formatCurrency(summary.totalSales)} • Paid: ${formatCurrency(summary.salesPaidCash)} • Due: ${formatCurrency(summary.salesDueAmount)}`}
                    </p>
                  </div>

                  {onOpenCreateInvoice && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenCreateInvoice('cash');
                      }}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                    >
                      {isBN ? '+ নতুন বিক্রয়' : '+ New Sale'}
                    </button>
                  )}
                </div>

                {summary.invoices.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 space-y-2">
                    <ShoppingCart className="w-8 h-8 mx-auto text-slate-300" />
                    <p className="text-xs font-medium">{isBN ? 'এই তারিখে কোনো বিক্রয় ইনভয়েস তৈরি করা হয়নি।' : 'No sales invoices recorded for this date.'}</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200">
                          <th className="py-2.5 px-3">Invoice #</th>
                          <th className="py-2.5 px-3">{isBN ? 'গ্রাহক' : 'Customer'}</th>
                          <th className="py-2.5 px-3">{isBN ? 'পণ্য' : 'Items'}</th>
                          <th className="py-2.5 px-3">{isBN ? 'পদ্ধতি' : 'Method'}</th>
                          <th className="py-2.5 px-3 text-right">{isBN ? 'মোট বিল' : 'Grand Total'}</th>
                          <th className="py-2.5 px-3 text-right">{isBN ? 'নগদ আদায়' : 'Paid'}</th>
                          <th className="py-2.5 px-3 text-right">{isBN ? 'বকেয়া' : 'Due'}</th>
                          <th className="py-2.5 px-3 text-center">{isBN ? 'স্ট্যাটাস' : 'Status'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {summary.invoices.map(inv => (
                          <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                            <td className="py-2.5 px-3 font-mono font-bold text-blue-700">{inv.invoiceNumber}</td>
                            <td className="py-2.5 px-3 font-semibold text-slate-800">
                              <div>{inv.customerName || 'Walk-in'}</div>
                              {inv.customerPhone && <div className="text-[10px] text-slate-400">{inv.customerPhone}</div>}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">
                              {(inv.items || []).length} {isBN ? 'আইটেম' : 'items'}
                            </td>
                            <td className="py-2.5 px-3">
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                                {inv.paymentMethod || 'Cash'}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right font-black text-slate-900">{formatCurrency(inv.grandTotal)}</td>
                            <td className="py-2.5 px-3 text-right font-bold text-emerald-600">{formatCurrency(inv.paidAmount)}</td>
                            <td className="py-2.5 px-3 text-right font-bold text-amber-600">
                              {inv.dueAmount > 0 ? formatCurrency(inv.dueAmount) : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  inv.paymentStatus === 'Paid'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : inv.paymentStatus === 'Partial'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-red-100 text-red-800'
                                }`}
                              >
                                {inv.paymentStatus}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT 3: COLLECTIONS & INSTALLMENTS */}
            {activeTab === 'collections' && (
              <div className="space-y-5">
                {/* 1. Customer Due Collections */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                  <div className="p-4 bg-emerald-50/60 border-b border-emerald-100 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-black text-emerald-950">
                        {isBN ? `গ্রাহক বকেয়া আদায় (${summary.customerPayments.length}টি)` : `Customer Due Recoveries (${summary.customerPayments.length})`}
                      </h3>
                      <p className="text-xs text-emerald-700">
                        {isBN ? `মোট বকেয়া আদায়: ${formatCurrency(summary.customerDueCollections)}` : `Total Due Collected: ${formatCurrency(summary.customerDueCollections)}`}
                      </p>
                    </div>
                  </div>

                  {summary.customerPayments.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-xs font-medium">
                      {isBN ? 'আজ কোনো আলাদা বকেয়া রসিদ কাটা হয়নি।' : 'No separate due receipts collected on this date.'}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200">
                            <th className="py-2 px-3">Receipt #</th>
                            <th className="py-2 px-3">{isBN ? 'গ্রাহকের নাম' : 'Customer'}</th>
                            <th className="py-2 px-3">{isBN ? 'পেমেন্ট ধরন' : 'Type'}</th>
                            <th className="py-2 px-3">{isBN ? 'অ্যাকাউন্ট / মেথড' : 'Account/Method'}</th>
                            <th className="py-2 px-3 text-right">{isBN ? 'আদায়কৃত টাকা' : 'Collected Amount'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {summary.customerPayments.map(cp => (
                            <tr key={cp.id} className="hover:bg-slate-50 transition-colors">
                              <td className="py-2.5 px-3 font-mono font-bold text-slate-700">{cp.receiptNumber || 'REC'}</td>
                              <td className="py-2.5 px-3 font-bold text-slate-900">{cp.customerName}</td>
                              <td className="py-2.5 px-3">
                                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[10px] font-bold">
                                  {cp.paymentType}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-slate-600">
                                {cp.paymentMethod} ({cp.accountName || 'Cash'})
                              </td>
                              <td className="py-2.5 px-3 text-right font-black text-emerald-600">{formatCurrency(cp.amount)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* 2. Installment & EMI Collections */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                  <div className="p-4 bg-purple-50/60 border-b border-purple-100 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-black text-purple-950">
                        {isBN ? `কিস্তি ও ডাউনপেমেন্ট আদায় (${summary.installmentCollections.length}টি)` : `EMI Installment Collections (${summary.installmentCollections.length})`}
                      </h3>
                      <p className="text-xs text-purple-700">
                        {isBN ? `মোট কিস্তি আদায়: ${formatCurrency(summary.installmentCollectionsTotal)}` : `Total Installment Collected: ${formatCurrency(summary.installmentCollectionsTotal)}`}
                      </p>
                    </div>
                  </div>

                  {summary.installmentCollections.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-xs font-medium">
                      {isBN ? 'আজ কোনো কিস্তি বা ডাউনপেমেন্ট আদায় হয়নি।' : 'No EMI installments collected on this date.'}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200">
                            <th className="py-2 px-3">Agreement #</th>
                            <th className="py-2 px-3">{isBN ? 'গ্রাহক' : 'Customer'}</th>
                            <th className="py-2 px-3">{isBN ? 'কিস্তি নম্বর' : 'Installment #'}</th>
                            <th className="py-2 px-3">{isBN ? 'মেথড' : 'Method'}</th>
                            <th className="py-2 px-3 text-right">{isBN ? 'আদায়কৃত টাকা' : 'Amount'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {summary.installmentCollections.map(ic => (
                            <tr key={ic.id} className="hover:bg-slate-50 transition-colors">
                              <td className="py-2.5 px-3 font-mono font-bold text-purple-700">{ic.agreementNo}</td>
                              <td className="py-2.5 px-3 font-bold text-slate-900">{ic.customerName}</td>
                              <td className="py-2.5 px-3 text-slate-600">
                                {ic.installmentNo === 0 ? (
                                  <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 text-[10px] font-bold">
                                    Down Payment
                                  </span>
                                ) : (
                                  <span>Installment #{ic.installmentNo}</span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-slate-600">{ic.paymentMethod || 'Cash'}</td>
                              <td className="py-2.5 px-3 text-right font-black text-purple-700">{formatCurrency(ic.amount)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT 4: PURCHASES & SUPPLIER PAYMENTS */}
            {activeTab === 'purchases' && (
              <div className="space-y-5">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                  <div className="p-4 bg-indigo-50/60 border-b border-indigo-100">
                    <h3 className="text-sm font-black text-indigo-950">
                      {isBN ? `পণ্য ক্রয় চালান (${summary.purchases.length}টি)` : `Purchase Bills (${summary.purchases.length})`}
                    </h3>
                    <p className="text-xs text-indigo-700">
                      {isBN ? `মোট ক্রয়: ${formatCurrency(summary.totalPurchases)} • নগদ পরিশোধ: ${formatCurrency(summary.purchasesPaidCash)} • বকেয়া: ${formatCurrency(summary.purchasesDueAmount)}` : `Total Purchase: ${formatCurrency(summary.totalPurchases)} • Paid: ${formatCurrency(summary.purchasesPaidCash)} • Due: ${formatCurrency(summary.purchasesDueAmount)}`}
                    </p>
                  </div>

                  {summary.purchases.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-xs font-medium">
                      {isBN ? 'আজ কোনো ক্রয় চালান এন্ট্রি হয়নি।' : 'No purchase bills logged on this date.'}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200">
                            <th className="py-2 px-3">Bill #</th>
                            <th className="py-2 px-3">{isBN ? 'মহাজন / সাপ্লায়ার' : 'Supplier'}</th>
                            <th className="py-2 px-3 text-right">{isBN ? 'মোট বিল' : 'Grand Total'}</th>
                            <th className="py-2 px-3 text-right">{isBN ? 'নগদ পরিশোধ' : 'Paid'}</th>
                            <th className="py-2 px-3 text-right">{isBN ? 'বকেয়া' : 'Due'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {summary.purchases.map(pur => (
                            <tr key={pur.id} className="hover:bg-slate-50 transition-colors">
                              <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">{pur.purchaseNumber}</td>
                              <td className="py-2.5 px-3 font-bold text-slate-900">{pur.supplierName}</td>
                              <td className="py-2.5 px-3 text-right font-black text-slate-900">{formatCurrency(pur.grandTotal)}</td>
                              <td className="py-2.5 px-3 text-right font-bold text-emerald-600">{formatCurrency(pur.paidAmount)}</td>
                              <td className="py-2.5 px-3 text-right font-bold text-amber-600">{formatCurrency(pur.dueAmount)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Supplier Due Payments */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                  <div className="p-4 bg-slate-50 border-b border-slate-200">
                    <h3 className="text-sm font-black text-slate-900">
                      {isBN ? `মহাজন বকেয়া পরিশোধ (${summary.supplierPayments.length}টি)` : `Supplier Payments (${summary.supplierPayments.length})`}
                    </h3>
                  </div>

                  {summary.supplierPayments.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-xs font-medium">
                      {isBN ? 'আজ কোনো আলাদা মহাজন পেমেন্ট রেকর্ড নেই।' : 'No separate supplier payments recorded for this date.'}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200">
                            <th className="py-2 px-3">Voucher #</th>
                            <th className="py-2 px-3">{isBN ? 'সাপ্লায়ার' : 'Supplier'}</th>
                            <th className="py-2 px-3">{isBN ? 'অ্যাকাউন্ট' : 'Account'}</th>
                            <th className="py-2 px-3 text-right">{isBN ? 'পরিশোধিত টাকা' : 'Paid Amount'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {summary.supplierPayments.map(sp => (
                            <tr key={sp.id} className="hover:bg-slate-50 transition-colors">
                              <td className="py-2.5 px-3 font-mono font-bold text-slate-700">{sp.paymentNumber}</td>
                              <td className="py-2.5 px-3 font-bold text-slate-900">{sp.supplierName}</td>
                              <td className="py-2.5 px-3 text-slate-600">{sp.accountName || 'Cash'}</td>
                              <td className="py-2.5 px-3 text-right font-black text-red-600">-{formatCurrency(sp.amount)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT 5: DAILY EXPENSES */}
            {activeTab === 'expenses' && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="p-4 bg-amber-50/60 border-b border-amber-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-black text-amber-950">
                      {isBN ? `দোকান ও পরিচালন খরচ তালিকা (${summary.expenses.length}টি)` : `Daily Expense Vouchers (${summary.expenses.length})`}
                    </h3>
                    <p className="text-xs text-amber-700">
                      {isBN ? `সর্বমোট খরচ: ${formatCurrency(summary.totalExpenses)}` : `Total Expenses: ${formatCurrency(summary.totalExpenses)}`}
                    </p>
                  </div>
                </div>

                {summary.expenses.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 space-y-2">
                    <Receipt className="w-8 h-8 mx-auto text-slate-300" />
                    <p className="text-xs font-medium">{isBN ? 'এই তারিখে কোনো খরচ লিপিবদ্ধ করা হয়নি।' : 'No expenses logged on this date.'}</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200">
                          <th className="py-2.5 px-3">Voucher #</th>
                          <th className="py-2.5 px-3">{isBN ? 'ক্যাটেগরি' : 'Category'}</th>
                          <th className="py-2.5 px-3">{isBN ? 'বিবরণ / প্রাপক' : 'Description / Payee'}</th>
                          <th className="py-2.5 px-3">{isBN ? 'অ্যাকাউন্ট' : 'Account'}</th>
                          <th className="py-2.5 px-3 text-right">{isBN ? 'টাকা' : 'Amount'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {summary.expenses.map(exp => (
                          <tr key={exp.id} className="hover:bg-slate-50 transition-colors">
                            <td className="py-2.5 px-3 font-mono font-bold text-amber-700">{exp.expenseNumber}</td>
                            <td className="py-2.5 px-3">
                              <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 text-[10px] font-bold border border-amber-100">
                                {exp.category}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-medium text-slate-800">{exp.description || exp.payee || 'Shop Expense'}</td>
                            <td className="py-2.5 px-3 text-slate-600">{exp.accountName || 'Cash'}</td>
                            <td className="py-2.5 px-3 text-right font-black text-red-600">-{formatCurrency(exp.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT 6: DAY BOOK / CHRONOLOGICAL TIMELINE */}
            {activeTab === 'daybook' && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-black flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-400" />
                      {isBN ? 'দৈনিক জাবেদা ও রোজনামচা (Day Book / Roznamcha)' : 'Daily Chronological Day Book'}
                    </h3>
                    <p className="text-xs text-slate-300">
                      {isBN ? 'দিনের সকল আর্থিক আদান-প্রদান (ইনফ্লো ও আউটফ্লো) ক্রমানুসারে' : 'All day transactions, receipts, payments & voucher movements'}
                    </p>
                  </div>

                  <span className="px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-400/30">
                    {summary.totalTransactionsCount} {isBN ? 'টি কার্যক্রম' : 'Operations'}
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {/* Inflow section */}
                  {summary.invoices.map(inv => (
                    <div key={`inv-${inv.id}`} className="p-3 sm:p-4 hover:bg-slate-50/80 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                          <ShoppingCart className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">
                            {isBN ? 'বিক্রয় চালান' : 'Sale Invoice'}: {inv.invoiceNumber}
                          </div>
                          <div className="text-slate-500 text-[11px]">
                            {inv.customerName || 'Walk-in'} • {inv.paymentMethod}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-slate-900 block">{formatCurrency(inv.grandTotal)}</span>
                        <span className="text-[10px] font-bold text-emerald-600">
                          {isBN ? 'নগদ জমা:' : 'Cash In:'} {formatCurrency(inv.paidAmount)}
                        </span>
                      </div>
                    </div>
                  ))}

                  {/* Customer Payment Inflow */}
                  {summary.customerPayments.map(cp => (
                    <div key={`cp-${cp.id}`} className="p-3 sm:p-4 hover:bg-slate-50/80 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                          <ArrowUpRight className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-emerald-950">
                            {isBN ? 'বকেয়া আদায়' : 'Due Collection'}: {cp.receiptNumber || 'REC'}
                          </div>
                          <div className="text-slate-500 text-[11px]">
                            {cp.customerName} • {cp.accountName}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-emerald-600 text-sm">+{formatCurrency(cp.amount)}</span>
                        <span className="text-[10px] text-slate-400 block">{cp.paymentType}</span>
                      </div>
                    </div>
                  ))}

                  {/* Installment Inflows */}
                  {summary.installmentCollections.map(ic => (
                    <div key={`ic-${ic.id}`} className="p-3 sm:p-4 hover:bg-slate-50/80 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                          <CreditCard className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-purple-950">
                            {isBN ? 'কিস্তি আদায়' : 'EMI Installment'}: {ic.agreementNo}
                          </div>
                          <div className="text-slate-500 text-[11px]">
                            {ic.customerName} • {ic.installmentNo === 0 ? 'Down Payment' : `Installment #${ic.installmentNo}`}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-purple-700 text-sm">+{formatCurrency(ic.amount)}</span>
                        <span className="text-[10px] text-purple-600 font-semibold block">{ic.paymentMethod || 'Cash'}</span>
                      </div>
                    </div>
                  ))}

                  {/* Purchases Outflow */}
                  {summary.purchases.map(pur => (
                    <div key={`pur-${pur.id}`} className="p-3 sm:p-4 hover:bg-slate-50/80 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                          <Package className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">
                            {isBN ? 'পণ্য ক্রয় চালান' : 'Purchase Bill'}: {pur.purchaseNumber}
                          </div>
                          <div className="text-slate-500 text-[11px]">
                            {pur.supplierName} • {pur.paymentMethod}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-slate-900 block">{formatCurrency(pur.grandTotal)}</span>
                        <span className="text-[10px] font-bold text-red-600">
                          {isBN ? 'পরিশোধ:' : 'Paid:'} -{formatCurrency(pur.paidAmount)}
                        </span>
                      </div>
                    </div>
                  ))}

                  {/* Supplier Payments Outflow */}
                  {summary.supplierPayments.map(sp => (
                    <div key={`sp-${sp.id}`} className="p-3 sm:p-4 hover:bg-slate-50/80 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
                          <ArrowDownRight className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-red-950">
                            {isBN ? 'মহাজন পরিশোধ' : 'Supplier Payment'}: {sp.paymentNumber}
                          </div>
                          <div className="text-slate-500 text-[11px]">
                            {sp.supplierName} • {sp.accountName}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-red-600 text-sm">-{formatCurrency(sp.amount)}</span>
                      </div>
                    </div>
                  ))}

                  {/* Expense Outflow */}
                  {summary.expenses.map(exp => (
                    <div key={`exp-${exp.id}`} className="p-3 sm:p-4 hover:bg-slate-50/80 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                          <Receipt className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">
                            {isBN ? 'দোকান খরচ' : 'Expense'}: {exp.category}
                          </div>
                          <div className="text-slate-500 text-[11px]">
                            {exp.description || exp.expenseNumber} • {exp.accountName}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-red-600 text-sm">-{formatCurrency(exp.amount)}</span>
                      </div>
                    </div>
                  ))}

                  {summary.totalTransactionsCount === 0 && (
                    <div className="p-8 text-center text-slate-400 text-xs font-medium">
                      {isBN ? 'এই তারিখে কোনো আর্থিক কার্যক্রম রেকর্ড করা হয়নি।' : 'No financial transactions logged for this date.'}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT 7: CUSTOMERS & SERVICE TICKETS */}
            {activeTab === 'customers' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* New Customers */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                  <div className="p-4 bg-cyan-50/60 border-b border-cyan-100 flex items-center justify-between">
                    <h3 className="text-sm font-black text-cyan-950">
                      {isBN ? `নতুন নিবন্ধিত গ্রাহক (${summary.newCustomers.length}জন)` : `New Customers Registered (${summary.newCustomers.length})`}
                    </h3>
                  </div>

                  {summary.newCustomers.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-xs font-medium">
                      {isBN ? 'এই তারিখে কোনো নতুন গ্রাহক নিবন্ধিত হয়নি।' : 'No new customers created on this date.'}
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {summary.newCustomers.map(c => (
                        <div key={c.id} className="p-3 flex items-center justify-between text-xs">
                          <div>
                            <div className="font-bold text-slate-900">{c.name}</div>
                            <div className="text-[11px] text-slate-500">{c.phone || 'No phone'}</div>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-800 text-[10px] font-bold">
                            {c.status || 'Active'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Service Tickets */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                  <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="text-sm font-black text-slate-900">
                      {isBN ? `সার্ভিস ও মেরামত টিকিট (${summary.serviceTickets.length}টি)` : `Service / Repair Tickets (${summary.serviceTickets.length})`}
                    </h3>
                  </div>

                  {summary.serviceTickets.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-xs font-medium">
                      {isBN ? 'এই তারিখে কোনো নতুন সার্ভিস টিকিট নেই।' : 'No service tickets opened on this date.'}
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {summary.serviceTickets.map(st => (
                        <div key={st.id} className="p-3 flex items-center justify-between text-xs">
                          <div>
                            <div className="font-bold text-slate-900 font-mono">{st.ticketNumber}</div>
                            <div className="text-[11px] text-slate-600">
                              {st.customerName} • {st.brand} {st.modelName}
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[10px] font-bold">
                            {st.stage}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="bg-white px-5 sm:px-6 py-3.5 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
            <div className="text-xs text-slate-500 font-medium">
              {isBN ? 'দিনের পূর্ণাঙ্গ কাজের বিবরণ ও ক্লোজিং সিঙ্ক করা হয়েছে' : "Full day's transaction telemetry & closing balance calculated"}
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={handlePrintDailyClosing}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>{isBN ? 'ক্লোজিং ভাউচার প্রিন্ট' : 'Print Voucher'}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                {isBN ? 'বন্ধ করুন' : 'Close'}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
