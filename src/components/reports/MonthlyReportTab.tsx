import React, { useState, useMemo } from 'react';
import {
  Calendar,
  DollarSign,
  TrendingUp,
  CreditCard,
  Wallet,
  Receipt,
  Printer,
  Download,
  Search,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  Layers,
  Sparkles,
  Award
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { printTableReport } from '../../utils/printUtility';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export const MonthlyReportTab: React.FC = () => {
  const currentDate = new Date();
  const [selectedYear, setSelectedYear] = useState<number>(currentDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(currentDate.getMonth() + 1); // 1-12
  const [searchTerm, setSearchTerm] = useState('');

  const settings = ERPStore.getSettings();
  const symbol = settings.currencySymbol || '৳';

  const report = useMemo(() => {
    return ERPStore.getMonthlyReport(selectedYear, selectedMonth - 1);
  }, [selectedYear, selectedMonth]);

  const {
    totalSales,
    totalCollected,
    totalDue,
    totalPurchases,
    totalExpenses,
    monthlyCogs,
    grossProfit,
    netProfit,
    grossMarginPct,
    netMarginPct,
    invoiceCount,
    dailySeries,
    topProducts,
    categoryBreakdown,
    invoices
  } = report;

  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      const term = searchTerm.toLowerCase();
      return (
        inv.invoiceNumber.toLowerCase().includes(term) ||
        inv.customerName.toLowerCase().includes(term) ||
        (inv.customerPhone && inv.customerPhone.includes(term))
      );
    });
  }, [invoices, searchTerm]);

  const monthLabel = `${MONTH_NAMES[selectedMonth - 1]} ${selectedYear}`;

  const handlePrintMonthlySheet = () => {
    const headers = ['Invoice #', 'Date', 'Customer', 'Grand Total', 'Paid', 'Due', 'Status'];
    const rows = invoices.map(inv => [
      inv.invoiceNumber,
      inv.date,
      inv.customerName,
      `${symbol} ${(inv.grandTotal || 0).toLocaleString()}`,
      `${symbol} ${(inv.paidAmount || 0).toLocaleString()}`,
      `${symbol} ${(inv.dueAmount || 0).toLocaleString()}`,
      inv.paymentStatus || 'Paid'
    ]);

    printTableReport({
      title: `Monthly Financial Statement & Performance Report`,
      subtitle: `Reporting Period: ${monthLabel} | Company: ${settings.companyName || 'ERP Business'}`,
      companySettings: settings,
      metaInfo: [
        { label: 'Monthly Revenue', value: `${symbol} ${totalSales.toLocaleString()}` },
        { label: 'Gross Profit', value: `${symbol} ${grossProfit.toLocaleString()} (${Math.round(grossMarginPct)}%)` },
        { label: 'Operating Expenses', value: `${symbol} ${totalExpenses.toLocaleString()}` },
        { label: 'Net Profit', value: `${symbol} ${netProfit.toLocaleString()} (${Math.round(netMarginPct)}%)` }
      ],
      headers,
      rows,
      alignments: ['left', 'center', 'left', 'right', 'right', 'right', 'center']
    });
  };

  const handleExportCSV = () => {
    const headers = ['Invoice #', 'Date', 'Customer Name', 'Grand Total', 'Paid Amount', 'Due Amount', 'Payment Method', 'Status'];
    const rows = invoices.map(inv => [
      inv.invoiceNumber,
      inv.date,
      inv.customerName,
      inv.grandTotal,
      inv.paidAmount,
      inv.dueAmount,
      inv.paymentMethod,
      inv.paymentStatus
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Monthly_Report_${monthLabel.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Selector Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
            <Calendar className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-bold text-slate-700">Select Month:</span>
            
            <select
              value={selectedMonth}
              onChange={e => setSelectedMonth(parseInt(e.target.value))}
              className="text-xs font-extrabold text-slate-900 bg-white px-2.5 py-1 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              {MONTH_NAMES.map((name, idx) => (
                <option key={idx + 1} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>

            <select
              value={selectedYear}
              onChange={e => setSelectedYear(parseInt(e.target.value))}
              className="text-xs font-extrabold text-slate-900 bg-white px-2.5 py-1 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value={2026}>2026</option>
              <option value={2025}>2025</option>
              <option value={2024}>2024</option>
            </select>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 text-indigo-700 rounded-xl text-xs font-bold border border-indigo-100">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{monthLabel} Performance</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handlePrintMonthlySheet}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
          >
            <Printer className="w-4 h-4 text-amber-400" />
            <span>Print Financials</span>
          </button>
        </div>
      </div>

      {/* KPI Metric Banners */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Revenue */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Gross Revenue</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-slate-900">
            {symbol} {totalSales.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 font-medium flex items-center justify-between">
            <span>{invoiceCount} Invoices</span>
            <span className="text-emerald-600 font-bold">Paid: {symbol} {totalCollected.toLocaleString()}</span>
          </div>
        </div>

        {/* Metric 2: COGS & Inventory Outflows */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">COGS / Purchases</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-slate-900">
            {symbol} {monthlyCogs.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 font-medium flex items-center justify-between">
            <span>Purchases: {symbol} {totalPurchases.toLocaleString()}</span>
            <span>Expenses: {symbol} {totalExpenses.toLocaleString()}</span>
          </div>
        </div>

        {/* Metric 3: Gross Profit & Margin */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Gross Profit</span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className={`text-xl sm:text-2xl font-extrabold ${grossProfit >= 0 ? 'text-indigo-600' : 'text-rose-600'}`}>
            {symbol} {grossProfit.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 font-medium flex items-center justify-between">
            <span>Gross Margin</span>
            <span className="text-indigo-600 font-extrabold">{Math.round(grossMarginPct)}%</span>
          </div>
        </div>

        {/* Metric 4: Net Profit */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Net Profit</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className={`text-xl sm:text-2xl font-extrabold ${netProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
            {symbol} {netProfit.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 font-medium flex items-center justify-between">
            <span>Net Profit Margin</span>
            <span className="text-emerald-700 font-extrabold">{Math.round(netMarginPct)}%</span>
          </div>
        </div>
      </div>

      {/* Top Products and Category Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Card: Top Selling Products */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              Top Best-Selling Products of the Month
            </h4>
            <span className="text-[11px] text-slate-500 font-bold">{topProducts.length} Top Items</span>
          </div>

          <div className="space-y-3">
            {topProducts.map((p, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 font-extrabold text-[11px] flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <div>
                    <span className="font-bold text-slate-900 block">{p.name}</span>
                    <span className="text-[10px] text-slate-500 font-semibold">{p.quantity} units sold {p.categoryName ? `• ${p.categoryName}` : ''}</span>
                  </div>
                </div>
                <span className="font-extrabold text-blue-950 text-sm">{symbol} {(p.revenue || 0).toLocaleString()}</span>
              </div>
            ))}
            {topProducts.length === 0 && (
              <p className="text-center py-6 text-slate-400 text-xs">No sales recorded for this month.</p>
            )}
          </div>
        </div>

        {/* Card: Category Breakdown */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-indigo-500" />
              Category Revenue Share
            </h4>
          </div>

          <div className="space-y-3">
            {categoryBreakdown.map((cat, idx) => {
              const pct = cat.percentage ?? (totalSales > 0 ? Math.round((cat.amount / totalSales) * 100) : 0);
              return (
                <div key={idx} className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-slate-800">{cat.name}</span>
                    <span className="text-slate-900">{symbol} {(cat.amount || 0).toLocaleString()} ({pct}%)</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {categoryBreakdown.length === 0 && (
              <p className="text-center py-6 text-slate-400 text-xs">No category sales recorded for this month.</p>
            )}
          </div>
        </div>
      </div>

      {/* Month's Invoices Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-blue-600" />
              All Sales Invoices for {monthLabel}
            </h3>
            <p className="text-[11px] text-slate-500">{filteredInvoices.length} invoice(s) found</p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search invoice or customer..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Customer Name</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4 text-right">Total ({symbol})</th>
                <th className="py-3 px-4 text-right">Paid ({symbol})</th>
                <th className="py-3 px-4 text-right">Due ({symbol})</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredInvoices.map(inv => {
                const isPaid = inv.paymentStatus === 'Paid' || (inv.dueAmount <= 0);
                const isPartial = inv.paymentStatus === 'Partial' || (inv.paidAmount > 0 && inv.dueAmount > 0);
                return (
                  <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-blue-600">{inv.invoiceNumber}</td>
                    <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">{inv.date}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{inv.customerName}</td>
                    <td className="py-3 px-4 text-slate-600">{inv.paymentMethod}</td>
                    <td className="py-3 px-4 text-right font-extrabold text-slate-900">
                      {(inv.grandTotal || 0).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-600">
                      {(inv.paidAmount || 0).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-rose-600">
                      {(inv.dueAmount || 0) > 0 ? (inv.dueAmount || 0).toLocaleString() : '-'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          isPaid
                            ? 'bg-emerald-100 text-emerald-800'
                            : isPartial
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {inv.paymentStatus || (isPaid ? 'Paid' : isPartial ? 'Partial' : 'Unpaid')}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {filteredInvoices.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400 font-medium">
                    No sales invoices recorded for {monthLabel}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
