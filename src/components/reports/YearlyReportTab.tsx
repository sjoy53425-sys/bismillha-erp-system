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
  Award,
  ArrowUpRight
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { printTableReport } from '../../utils/printUtility';

export const YearlyReportTab: React.FC = () => {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);

  const settings = ERPStore.getSettings();
  const symbol = settings.currencySymbol || '৳';

  const report = useMemo(() => {
    return ERPStore.getYearlyReport(selectedYear);
  }, [selectedYear]);

  const {
    year,
    annualSales,
    annualPaid,
    annualDue,
    annualPurchases,
    annualExpenses,
    annualCogs,
    annualGrossProfit,
    annualNetProfit,
    annualGrossMarginPct,
    annualNetMarginPct,
    totalInvoices,
    avgMonthlyRevenue,
    bestMonth,
    quarters,
    monthlyBreakdown
  } = report;

  const handlePrintYearlySheet = () => {
    const headers = ['Month', 'Sales Revenue', 'COGS', 'Purchases', 'Expenses', 'Net Profit', 'Invoices'];
    const rows = monthlyBreakdown.map(m => [
      m.monthName,
      `${symbol} ${(m.sales || 0).toLocaleString()}`,
      `${symbol} ${(m.cogs || 0).toLocaleString()}`,
      `${symbol} ${(m.purchases || 0).toLocaleString()}`,
      `${symbol} ${(m.expenses || 0).toLocaleString()}`,
      `${symbol} ${(m.netProfit || 0).toLocaleString()}`,
      (m.invoiceCount || 0).toString()
    ]);

    printTableReport({
      title: `Annual Audit Statement & Executive Yearly P&L`,
      subtitle: `Financial Fiscal Year: ${selectedYear} | Company: ${settings.companyName || 'ERP Business'}`,
      companySettings: settings,
      metaInfo: [
        { label: 'Annual Gross Revenue', value: `${symbol} ${annualSales.toLocaleString()}` },
        { label: 'Annual Gross Profit', value: `${symbol} ${annualGrossProfit.toLocaleString()} (${Math.round(annualGrossMarginPct)}%)` },
        { label: 'Annual Operating Expenses', value: `${symbol} ${annualExpenses.toLocaleString()}` },
        { label: 'Annual Net Profit', value: `${symbol} ${annualNetProfit.toLocaleString()} (${Math.round(annualNetMarginPct)}%)` }
      ],
      headers,
      rows,
      alignments: ['left', 'right', 'right', 'right', 'right', 'right', 'center']
    });
  };

  const handleExportCSV = () => {
    const headers = ['Month', 'Sales Revenue', 'COGS', 'Purchases', 'Expenses', 'Gross Profit', 'Net Profit', 'Invoice Count'];
    const rows = monthlyBreakdown.map(m => [
      m.monthName,
      m.sales,
      m.cogs,
      m.purchases,
      m.expenses,
      m.grossProfit,
      m.netProfit,
      m.invoiceCount
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Yearly_Financial_Report_${selectedYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Year Selector Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
            <Calendar className="w-4 h-4 text-emerald-600" />
            <span className="text-xs font-bold text-slate-700">Fiscal Year:</span>
            
            <select
              value={selectedYear}
              onChange={e => setSelectedYear(parseInt(e.target.value))}
              className="text-xs font-extrabold text-slate-900 bg-white px-3 py-1 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value={2026}>2026</option>
              <option value={2025}>2025</option>
              <option value={2024}>2024</option>
              <option value={2023}>2023</option>
            </select>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold border border-emerald-100">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Annual Fiscal Audit Summary</span>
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
            onClick={handlePrintYearlySheet}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
          >
            <Printer className="w-4 h-4 text-amber-400" />
            <span>Print Annual P&L</span>
          </button>
        </div>
      </div>

      {/* KPI Metric Banners */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Annual Revenue */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Annual Revenue</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-slate-900">
            {symbol} {annualSales.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 font-medium flex items-center justify-between">
            <span>{totalInvoices} Total Invoices</span>
            <span className="text-emerald-600 font-bold">Avg: {symbol} {avgMonthlyRevenue.toLocaleString()}/mo</span>
          </div>
        </div>

        {/* Metric 2: Annual COGS & Purchases */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">COGS & Outflows</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-slate-900">
            {symbol} {annualCogs.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 font-medium flex items-center justify-between">
            <span>Purchases: {symbol} {annualPurchases.toLocaleString()}</span>
            <span>Expenses: {symbol} {annualExpenses.toLocaleString()}</span>
          </div>
        </div>

        {/* Metric 3: Annual Gross Profit */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Gross Profit</span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className={`text-xl sm:text-2xl font-extrabold ${annualGrossProfit >= 0 ? 'text-indigo-600' : 'text-rose-600'}`}>
            {symbol} {annualGrossProfit.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 font-medium flex items-center justify-between">
            <span>Gross Margin</span>
            <span className="text-indigo-600 font-extrabold">{annualGrossMarginPct}%</span>
          </div>
        </div>

        {/* Metric 4: Annual Net Profit */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Net Profit</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className={`text-xl sm:text-2xl font-extrabold ${annualNetProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
            {symbol} {annualNetProfit.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 font-medium flex items-center justify-between">
            <span>Net Profit Margin</span>
            <span className="text-emerald-700 font-extrabold">{annualNetMarginPct}%</span>
          </div>
        </div>
      </div>

      {/* 4 Quarters Performance Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {quarters.map((q, idx) => (
          <div key={idx} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">{q.label}</span>
              <span className="text-[10px] font-extrabold px-2 py-0.5 bg-slate-100 rounded-full text-slate-600">
                Q{idx + 1}
              </span>
            </div>
            <div className="space-y-1">
              <div className="text-sm font-extrabold text-slate-900 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 font-semibold">Sales:</span>
                <span>{symbol} {q.sales.toLocaleString()}</span>
              </div>
              <div className="text-xs font-bold text-emerald-600 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 font-semibold">Net Profit:</span>
                <span>{symbol} {q.profit.toLocaleString()}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 12-Month Table & Comparison */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-600" />
            12-Month Comparative Financial Statement ({selectedYear})
          </h3>
          {bestMonth && bestMonth.sales > 0 && (
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" />
              Peak Month: {bestMonth.monthName} ({symbol} {bestMonth.sales.toLocaleString()})
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                <th className="py-3 px-4">Month</th>
                <th className="py-3 px-4 text-right">Sales ({symbol})</th>
                <th className="py-3 px-4 text-right">COGS ({symbol})</th>
                <th className="py-3 px-4 text-right">Purchases ({symbol})</th>
                <th className="py-3 px-4 text-right">Expenses ({symbol})</th>
                <th className="py-3 px-4 text-right">Gross Profit ({symbol})</th>
                <th className="py-3 px-4 text-right">Net Profit ({symbol})</th>
                <th className="py-3 px-4 text-center">Invoices</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {monthlyBreakdown.map(m => (
                <tr key={m.monthIndex} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900">{m.monthName}</td>
                  <td className="py-3 px-4 text-right font-extrabold text-blue-950">{m.sales.toLocaleString()}</td>
                  <td className="py-3 px-4 text-right text-slate-600">{m.cogs.toLocaleString()}</td>
                  <td className="py-3 px-4 text-right text-slate-600">{m.purchases.toLocaleString()}</td>
                  <td className="py-3 px-4 text-right text-slate-600">{m.expenses.toLocaleString()}</td>
                  <td className="py-3 px-4 text-right font-bold text-indigo-600">{m.grossProfit.toLocaleString()}</td>
                  <td className={`py-3 px-4 text-right font-extrabold ${m.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {m.netProfit.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-slate-600">{m.invoiceCount}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-900 text-white font-extrabold text-xs">
                <td className="py-3 px-4">TOTAL ({selectedYear})</td>
                <td className="py-3 px-4 text-right text-blue-300">{symbol} {annualSales.toLocaleString()}</td>
                <td className="py-3 px-4 text-right text-slate-300">{symbol} {annualCogs.toLocaleString()}</td>
                <td className="py-3 px-4 text-right text-slate-300">{symbol} {annualPurchases.toLocaleString()}</td>
                <td className="py-3 px-4 text-right text-slate-300">{symbol} {annualExpenses.toLocaleString()}</td>
                <td className="py-3 px-4 text-right text-indigo-300">{symbol} {annualGrossProfit.toLocaleString()}</td>
                <td className="py-3 px-4 text-right text-emerald-300">{symbol} {annualNetProfit.toLocaleString()}</td>
                <td className="py-3 px-4 text-center text-slate-300">{totalInvoices}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
