import React, { useState, useMemo, useCallback } from 'react';
import { Plus, User, Settings, Printer, Trash2, Download, CheckSquare, X, Receipt, DollarSign, FileText } from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { useLanguage } from '../../context/LanguageContext';
import { printTableReport, printInvoice } from '../../utils/printUtility';

interface InvoiceListProps {
  onOpenCreateInvoice: (mode?: 'cash' | 'due' | 'collection') => void;
  onSelectInvoice: (invoiceId: string) => void;
}

interface InvoiceRowProps {
  invoice: any;
  isSelected: boolean;
  currencySymbol: string;
  onSelect: (id: string) => void;
  onView: (id: string) => void;
  onDelete: (id: string) => void;
}

const InvoiceRow = React.memo<InvoiceRowProps>(({
  invoice: inv,
  isSelected,
  currencySymbol,
  onSelect,
  onView,
  onDelete
}) => {
  return (
    <tr className="hover:bg-slate-50/80 transition-colors">
      <td className="py-3.5 px-4">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => onSelect(inv.id)}
          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
        />
      </td>
      <td className="py-3.5 px-4 font-bold text-blue-600">
        {inv.invoiceNumber}
      </td>
      <td className="py-3.5 px-4">
        <span className="font-bold text-slate-900 block">{inv.customerName}</span>
        {inv.customerPhone && (
          <span className="text-[11px] text-slate-500">{inv.customerPhone}</span>
        )}
      </td>
      <td className="py-3.5 px-4 text-slate-600 font-medium">
        {inv.date}
      </td>
      <td className="py-3.5 px-4 font-bold text-slate-900">
        {currencySymbol}{inv.grandTotal.toLocaleString()}
      </td>
      <td className="py-3.5 px-4 font-bold text-red-600">
        {currencySymbol}{inv.dueAmount.toLocaleString()}
      </td>
      <td className="py-3.5 px-4">
        <span
          className={`inline-block px-3 py-1 rounded-full font-bold text-[11px] ${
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
      <td className="py-3.5 px-4 text-right">
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={() => onView(inv.id)}
            className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition-colors cursor-pointer"
            title="View / Print Invoice"
          >
            <Printer className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDelete(inv.id)}
            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
            title="Delete Invoice"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </td>
    </tr>
  );
});
InvoiceRow.displayName = 'InvoiceRow';

export const InvoiceList: React.FC<InvoiceListProps> = ({
  onOpenCreateInvoice,
  onSelectInvoice
}) => {
  const { language } = useLanguage();
  const invoices = ERPStore.getSaleInvoices();
  const customers = ERPStore.getCustomers();
  const settings = ERPStore.getSettings();

  const [statusFilter, setStatusFilter] = useState<'All' | 'Unpaid' | 'Partial' | 'Paid' | 'Overdue'>('All');
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [invoiceIdSearch, setInvoiceIdSearch] = useState('');
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  // Filter logic with useMemo
  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      // Status match
      let matchesStatus = true;
      if (statusFilter === 'Paid') {
        matchesStatus = inv.paymentStatus === 'Paid';
      } else if (statusFilter === 'Partial') {
        matchesStatus = inv.paymentStatus === 'Partial';
      } else if (statusFilter === 'Unpaid') {
        matchesStatus = inv.paymentStatus === 'Unpaid';
      } else if (statusFilter === 'Overdue') {
        matchesStatus = inv.dueAmount > 0;
      }

      // Customer match
      let matchesCustomer = true;
      if (selectedCustomer) {
        matchesCustomer = inv.customerId === selectedCustomer || inv.customerName.toLowerCase().includes(selectedCustomer.toLowerCase());
      }

      // Invoice ID match
      let matchesInvoiceId = true;
      if (invoiceIdSearch.trim()) {
        const q = invoiceIdSearch.trim().toLowerCase();
        matchesInvoiceId =
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.customerName.toLowerCase().includes(q) ||
          inv.customerPhone.includes(q);
      }

      // Date range match
      let matchesFromDate = true;
      if (fromDate) {
        matchesFromDate = new Date(inv.date) >= new Date(fromDate);
      }
      let matchesToDate = true;
      if (toDate) {
        matchesToDate = new Date(inv.date) <= new Date(toDate);
      }

      return matchesStatus && matchesCustomer && matchesInvoiceId && matchesFromDate && matchesToDate;
    });
  }, [invoices, statusFilter, selectedCustomer, invoiceIdSearch, fromDate, toDate]);

  const toggleSelectAll = useCallback(() => {
    setSelectedInvoices(prev => {
      if (prev.length === filteredInvoices.length && filteredInvoices.length > 0) {
        return [];
      } else {
        return filteredInvoices.map(i => i.id);
      }
    });
  }, [filteredInvoices]);

  const toggleSelectInvoice = useCallback((id: string) => {
    setSelectedInvoices(prev => {
      if (prev.includes(id)) {
        return prev.filter(i => i !== id);
      } else {
        return [...prev, id];
      }
    });
  }, []);

  const handleDeleteInvoice = useCallback((id: string) => {
    const inv = invoices.find(i => i.id === id);
    const invNo = inv ? inv.invoiceNumber : id;
    if (confirm(`Are you sure you want to delete sale invoice ${invNo}? Stock will be restored.`)) {
      ERPStore.deleteSaleInvoice(id);
      setRefreshKey(prev => prev + 1);
    }
  }, [invoices]);

  // Bulk Actions
  const handleBulkDelete = () => {
    if (selectedInvoices.length === 0) return;
    if (confirm(`Are you sure you want to delete ${selectedInvoices.length} selected invoice(s)? Stock will be restored.`)) {
      selectedInvoices.forEach(id => {
        ERPStore.deleteSaleInvoice(id);
      });
      setSelectedInvoices([]);
      setRefreshKey(prev => prev + 1);
    }
  };

  const handleBulkExportCSV = () => {
    const selectedData = filteredInvoices.filter(inv => selectedInvoices.includes(inv.id));
    if (selectedData.length === 0) return;

    const headers = ['Invoice Number', 'Customer Name', 'Customer Phone', 'Date', 'Grand Total', 'Paid Amount', 'Due Amount', 'Payment Status'];
    const rows = selectedData.map(inv => [
      inv.invoiceNumber,
      inv.customerName,
      inv.customerPhone || '',
      inv.date,
      inv.grandTotal,
      inv.paidAmount,
      inv.dueAmount,
      inv.paymentStatus
    ]);

    const csvContent = [
      headers.map(h => `"${h.replace(/"/g, '""')}"`).join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `invoices_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBulkPrint = () => {
    const selectedData = filteredInvoices.filter(inv => selectedInvoices.includes(inv.id));
    if (selectedData.length === 0) return;

    const totalGrand = selectedData.reduce((sum, i) => sum + i.grandTotal, 0);
    const totalPaid = selectedData.reduce((sum, i) => sum + i.paidAmount, 0);
    const totalDue = selectedData.reduce((sum, i) => sum + i.dueAmount, 0);

    printTableReport({
      title: 'Sales Invoices Summary Report',
      subtitle: `Selected ${selectedData.length} Sale Invoices`,
      companySettings: settings,
      metaInfo: [
        { label: 'Filter Status', value: statusFilter },
        { label: 'Total Invoices', value: `${selectedData.length}` },
        { label: 'Date Range', value: `${fromDate || 'Beginning'} to ${toDate || 'Today'}` }
      ],
      summaryCards: [
        { label: 'Total Invoiced', value: `${settings.currencySymbol} ${totalGrand.toLocaleString()}` },
        { label: 'Total Collected', value: `${settings.currencySymbol} ${totalPaid.toLocaleString()}` },
        { label: 'Total Outstanding Due', value: `${settings.currencySymbol} ${totalDue.toLocaleString()}` }
      ],
      headers: ['Invoice #', 'Customer Name & Phone', 'Date', 'Salesperson', 'Grand Total', 'Paid Amount', 'Due Amount', 'Status'],
      alignments: ['left', 'left', 'left', 'left', 'right', 'right', 'right', 'center'],
      rows: selectedData.map(inv => [
        inv.invoiceNumber,
        `${inv.customerName} (${inv.customerPhone || 'N/A'})`,
        inv.date,
        inv.salesperson || 'Staff',
        `${settings.currencySymbol} ${inv.grandTotal.toLocaleString()}`,
        `${settings.currencySymbol} ${inv.paidAmount.toLocaleString()}`,
        `${settings.currencySymbol} ${inv.dueAmount.toLocaleString()}`,
        inv.paymentStatus
      ]),
      orientation: 'landscape'
    });
  };

  const handlePrintFilteredList = () => {
    const targetData = filteredInvoices;
    if (targetData.length === 0) return;

    const totalGrand = targetData.reduce((sum, i) => sum + i.grandTotal, 0);
    const totalPaid = targetData.reduce((sum, i) => sum + i.paidAmount, 0);
    const totalDue = targetData.reduce((sum, i) => sum + i.dueAmount, 0);

    printTableReport({
      title: 'Sales Register & Invoices Directory',
      subtitle: `Displaying ${targetData.length} Invoices (${statusFilter} Status)`,
      companySettings: settings,
      metaInfo: [
        { label: 'Filter Status', value: statusFilter },
        { label: 'Total Records', value: `${targetData.length}` },
        { label: 'Printed By', value: 'Authorized Sales Desk' }
      ],
      summaryCards: [
        { label: 'Grand Total Sales', value: `${settings.currencySymbol} ${totalGrand.toLocaleString()}` },
        { label: 'Disbursed/Paid', value: `${settings.currencySymbol} ${totalPaid.toLocaleString()}` },
        { label: 'Net Receivables', value: `${settings.currencySymbol} ${totalDue.toLocaleString()}` }
      ],
      headers: ['Invoice #', 'Customer Name & Phone', 'Date', 'Payment Mode', 'Grand Total', 'Paid Amount', 'Due Amount', 'Status'],
      alignments: ['left', 'left', 'left', 'left', 'right', 'right', 'right', 'center'],
      rows: targetData.map(inv => [
        inv.invoiceNumber,
        `${inv.customerName} (${inv.customerPhone || 'N/A'})`,
        inv.date,
        inv.paymentMethod,
        `${settings.currencySymbol} ${inv.grandTotal.toLocaleString()}`,
        `${settings.currencySymbol} ${inv.paidAmount.toLocaleString()}`,
        `${settings.currencySymbol} ${inv.dueAmount.toLocaleString()}`,
        inv.paymentStatus
      ]),
      orientation: 'landscape'
    });
  };

  const statusOptions: Array<'All' | 'Unpaid' | 'Partial' | 'Paid' | 'Overdue'> = [
    'All',
    'Unpaid',
    'Partial',
    'Paid',
    'Overdue'
  ];

  return (
    <div key={refreshKey} className="space-y-6">
      {/* Top Bar: Title, Pill Status Filter, and Create Button */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Title */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Invoice
          </h1>
        </div>

        {/* Status Pill Tabs & Action Button */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Blue Gradient Pill Filter Container */}
          <div className="bg-gradient-to-r from-sky-400 via-sky-500 to-blue-600 p-1 rounded-full flex items-center shadow-md">
            {statusOptions.map(opt => {
              const isActive = statusFilter === opt;
              return (
                <button
                  key={opt}
                  onClick={() => setStatusFilter(opt)}
                  className={`px-4 sm:px-5 py-1.5 text-xs sm:text-sm font-bold rounded-full transition-all cursor-pointer ${
                    isActive
                      ? 'bg-white text-blue-900 shadow-sm scale-100'
                      : 'text-white hover:text-white/90 hover:bg-white/10'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {/* Print Filtered List Button */}
          <button
            onClick={handlePrintFilteredList}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold text-xs rounded-xl shadow-xs transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            title="Print currently filtered invoices list"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">Print List</span>
          </button>

          {/* Quick Cash Sale Button */}
          <button
            onClick={() => onOpenCreateInvoice('cash')}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            title="Create Cash Sale Invoice"
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>{language === 'BN' ? 'নগদ বিক্রয়' : 'Cash Sale'}</span>
          </button>

          {/* Quick Due / EMI Sale Button */}
          <button
            onClick={() => onOpenCreateInvoice('due')}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            title="Create Due / Installment Sale Invoice"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{language === 'BN' ? 'বাকিতে/কিস্তি' : 'Due/Installment'}</span>
          </button>

          {/* Collect Installment Voucher Button */}
          <button
            onClick={() => onOpenCreateInvoice('collection')}
            className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            title="Collect Installment Payment"
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>{language === 'BN' ? 'কিস্তি আদায়' : 'Collect EMI'}</span>
          </button>
        </div>
      </div>

      {/* Filters Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Customer Select */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Customer
          </label>
          <div className="flex items-center gap-2.5 border border-slate-200 rounded-2xl px-3 py-2 bg-white shadow-2xs hover:border-slate-300 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all">
            <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200/80 flex items-center justify-center shrink-0">
              <User className="w-4 h-4 text-slate-400" />
            </div>
            <select
              value={selectedCustomer}
              onChange={e => setSelectedCustomer(e.target.value)}
              className="w-full text-xs font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="">Select Customer</option>
              {customers.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone || 'No phone'})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* From Date */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            From
          </label>
          <div className="border border-slate-200 rounded-2xl px-3 py-2.5 bg-white shadow-2xs hover:border-slate-300 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all">
            <input
              type="date"
              value={fromDate}
              onChange={e => setFromDate(e.target.value)}
              placeholder="Select From Date"
              className="w-full text-xs font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer placeholder-slate-400"
            />
          </div>
        </div>

        {/* To Date */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            To
          </label>
          <div className="border border-slate-200 rounded-2xl px-3 py-2.5 bg-white shadow-2xs hover:border-slate-300 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all">
            <input
              type="date"
              value={toDate}
              onChange={e => setToDate(e.target.value)}
              placeholder="Select To Date"
              className="w-full text-xs font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer placeholder-slate-400"
            />
          </div>
        </div>

        {/* Invoice ID */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Invoice ID
          </label>
          <div className="border border-slate-200 rounded-2xl px-3 py-2.5 bg-white shadow-2xs hover:border-slate-300 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all">
            <input
              type="text"
              value={invoiceIdSearch}
              onChange={e => setInvoiceIdSearch(e.target.value)}
              placeholder="Invoice ID"
              className="w-full text-xs font-semibold text-slate-700 bg-transparent focus:outline-none placeholder-slate-400"
            />
          </div>
        </div>
      </div>

      {/* Bulk Actions Menu Bar */}
      {selectedInvoices.length > 0 && (
        <div className="bg-indigo-900 text-white p-3.5 rounded-2xl shadow-lg flex flex-wrap items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2 font-bold text-xs">
            <CheckSquare className="w-4 h-4 text-indigo-300" />
            <span>{selectedInvoices.length} invoice(s) selected</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleBulkExportCSV}
              className="px-3 py-1.5 bg-indigo-800 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <button
              onClick={handleBulkPrint}
              className="px-3 py-1.5 bg-indigo-800 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print Selected
            </button>
            <button
              onClick={handleBulkDelete}
              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Selected
            </button>
            <button
              onClick={() => setSelectedInvoices([])}
              className="p-1.5 hover:bg-indigo-800 rounded-lg text-indigo-300 hover:text-white transition-colors cursor-pointer"
              title="Deselect All"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Table Card */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 text-slate-800 font-extrabold text-xs sm:text-sm">
                <th className="py-4 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={
                      filteredInvoices.length > 0 &&
                      selectedInvoices.length === filteredInvoices.length
                    }
                    onChange={toggleSelectAll}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                </th>
                <th className="py-4 px-4">Invoice No</th>
                <th className="py-4 px-4">Customer</th>
                <th className="py-4 px-4">Date</th>
                <th className="py-4 px-4">Total Amount</th>
                <th className="py-4 px-4">Due Amount</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-4 text-right">
                  <Settings className="w-4 h-4 text-slate-400 inline-block cursor-pointer hover:text-slate-600" />
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm font-medium">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-400 font-semibold text-sm">
                    No Invoice Found
                  </td>
                </tr>
              ) : (
                filteredInvoices.map(inv => (
                  <InvoiceRow
                    key={inv.id}
                    invoice={inv}
                    isSelected={selectedInvoices.includes(inv.id)}
                    currencySymbol={settings.currencySymbol}
                    onSelect={toggleSelectInvoice}
                    onView={onSelectInvoice}
                    onDelete={handleDeleteInvoice}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

