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
  ArrowDownRight,
  ArrowUpRight,
  Sparkles,
  ShoppingBag
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { printTableReport } from '../../utils/printUtility';

export const DailyReportTab: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [searchTerm, setSearchTerm] = useState('');
  const settings = ERPStore.getSettings();
  const symbol = settings.currencySymbol || '৳';

  const report = useMemo(() => {
    return ERPStore.getDailyReport(selectedDate);
  }, [selectedDate]);

  const {
    totalSales,
    totalDiscount,
    invoicePaidCash,
    invoiceDueAmount,
    invoiceCount,
    previousDueCollections,
    totalCashInflow,
    totalPurchases,
    purchasePaidCash,
    purchaseDueAmount,
    totalExpenses,
    totalCashOutflow,
    netCashFlow,
    dailyCogs,
    totalItemsSold,
    grossProfit,
    netProfit,
    grossMarginPct,
    netMarginPct,
    paymentMethods,
    invoices,
    purchases,
    expenses
  } = report;

  const setQuickDate = (offsetDays: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const isToday = selectedDate === new Date().toISOString().split('T')[0];

  const filteredSales = useMemo(() => {
    return invoices.filter(s => {
      const term = searchTerm.toLowerCase();
      return (
        s.invoiceNumber.toLowerCase().includes(term) ||
        s.customerName.toLowerCase().includes(term) ||
        (s.customerPhone && s.customerPhone.includes(term))
      );
    });
  }, [invoices, searchTerm]);

  const handlePrintDailySheet = () => {
    const headers = ['Invoice #', 'Customer', 'Grand Total', 'Paid', 'Due', 'Method', 'Status'];
    const rows = invoices.map(s => [
      s.invoiceNumber,
      s.customerName,
      `${symbol} ${(s.grandTotal || 0).toLocaleString()}`,
      `${symbol} ${(s.paidAmount || 0).toLocaleString()}`,
      `${symbol} ${(s.dueAmount || 0).toLocaleString()}`,
      s.paymentMethod || 'Cash',
      s.paymentStatus || 'Paid'
    ]);

    printTableReport({
      title: `Daily Business & Financial Audit Report`,
      subtitle: `Audit Date: ${selectedDate} | Company: ${settings.companyName || 'ERP Business'}`,
      companySettings: settings,
      metaInfo: [
        { label: 'Gross Sales', value: `${symbol} ${totalSales.toLocaleString()}` },
        { label: 'Cash Collected', value: `${symbol} ${invoicePaidCash.toLocaleString()}` },
        { label: 'Net Profit', value: `${symbol} ${netProfit.toLocaleString()}` },
        { label: 'Total Invoices', value: `${invoices.length}` }
      ],
      headers,
      rows,
      alignments: ['left', 'left', 'right', 'right', 'right', 'center', 'center']
    });
  };

  const handleExportCSV = () => {
    const headers = ['Invoice #', 'Date', 'Customer Name', 'Grand Total', 'Paid Amount', 'Due Amount', 'Payment Method', 'Status'];
    const rows = invoices.map(s => [
      s.invoiceNumber,
      s.date,
      s.customerName,
      s.grandTotal,
      s.paidAmount,
      s.dueAmount,
      s.paymentMethod,
      s.paymentStatus
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Daily_Report_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Date Selection Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
            <Calendar className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-bold text-slate-700">Select Date:</span>
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="text-xs font-extrabold text-slate-900 bg-white px-2 py-1 rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500 cursor-pointer"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setQuickDate(0)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isToday ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => setQuickDate(-1)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all cursor-pointer"
            >
              Yesterday
            </button>
            <button
              onClick={() => setQuickDate(-2)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all cursor-pointer"
            >
              2 Days Ago
            </button>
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
            onClick={handlePrintDailySheet}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
          >
            <Printer className="w-4 h-4 text-amber-400" />
            <span>Print Daily Audit</span>
          </button>
        </div>
      </div>

      {/* KPI Metric Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Daily Revenue */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Gross Sales</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-slate-900">
            {symbol} {totalSales.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 font-medium flex items-center justify-between">
            <span>{invoices.length} Invoices Generated</span>
            <span className="text-emerald-600 font-bold">Paid: {symbol} {invoicePaidCash.toLocaleString()}</span>
          </div>
        </div>

        {/* Card 2: Cash Inflow vs Outflow */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Net Cash Flow</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className={`text-xl sm:text-2xl font-extrabold ${netCashFlow >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {netCashFlow >= 0 ? `+${symbol} ${netCashFlow.toLocaleString()}` : `-${symbol} ${Math.abs(netCashFlow).toLocaleString()}`}
          </div>
          <div className="text-[11px] text-slate-500 font-medium flex items-center justify-between">
            <span>In: {symbol} {totalCashInflow.toLocaleString()}</span>
            <span>Out: {symbol} {totalCashOutflow.toLocaleString()}</span>
          </div>
        </div>

        {/* Card 3: Gross Profit */}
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
            <span>COGS: {symbol} {dailyCogs.toLocaleString()}</span>
            <span className="text-slate-700 font-bold">
              {totalSales > 0 ? `${Math.round(grossMarginPct)}% Margin` : '0%'}
            </span>
          </div>
        </div>

        {/* Card 4: Net Profit */}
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
            <span>Expenses: {symbol} {totalExpenses.toLocaleString()}</span>
            <span>Purchases: {symbol} {totalPurchases.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Payment Method Breakdown Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <h4 className="font-bold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-slate-400" />
          Today's Collections by Payment Channel
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-slate-500 font-semibold block text-[11px]">Cash on Hand</span>
            <span className="text-base font-extrabold text-slate-900">{symbol} {(paymentMethods['Cash'] || 0).toLocaleString()}</span>
          </div>
          <div className="p-3 bg-pink-50/50 rounded-xl border border-pink-100">
            <span className="text-pink-600 font-semibold block text-[11px]">bKash / MFS</span>
            <span className="text-base font-extrabold text-pink-900">{symbol} {((paymentMethods['bKash'] || 0) + (paymentMethods['Nagad'] || 0)).toLocaleString()}</span>
          </div>
          <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100">
            <span className="text-blue-600 font-semibold block text-[11px]">Bank Transfer</span>
            <span className="text-base font-extrabold text-blue-900">{symbol} {(paymentMethods['Bank Transfer'] || 0).toLocaleString()}</span>
          </div>
          <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-100">
            <span className="text-purple-600 font-semibold block text-[11px]">POS Card / Other</span>
            <span className="text-base font-extrabold text-purple-900">{symbol} {((paymentMethods['Card'] || 0) + (paymentMethods['Credit'] || 0)).toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Today's Invoices Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-blue-600" />
              Sales Invoices for {selectedDate}
            </h3>
            <p className="text-[11px] text-slate-500">{filteredSales.length} invoice(s) found</p>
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
                <th className="py-3 px-4">Customer Name</th>
                <th className="py-3 px-4">Payment Method</th>
                <th className="py-3 px-4 text-right">Grand Total ({symbol})</th>
                <th className="py-3 px-4 text-right">Paid ({symbol})</th>
                <th className="py-3 px-4 text-right">Due ({symbol})</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredSales.map(inv => {
                const isPaid = inv.paymentStatus === 'Paid' || (inv.dueAmount <= 0);
                const isPartial = inv.paymentStatus === 'Partial' || (inv.paidAmount > 0 && inv.dueAmount > 0);
                return (
                  <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-blue-600">{inv.invoiceNumber}</td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 block">{inv.customerName}</span>
                      {inv.customerPhone && <span className="text-[10px] text-slate-400">{inv.customerPhone}</span>}
                    </td>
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
              {filteredSales.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400 font-medium">
                    No sales invoices recorded for {selectedDate}.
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
