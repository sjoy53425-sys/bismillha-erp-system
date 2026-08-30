import React, { useState, useMemo } from 'react';
import { X, History, Search, Download, Printer, ArrowUpRight, ArrowDownRight, Layers } from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { printTableReport } from '../../utils/printUtility';

interface StockAdjustmentLogsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const StockAdjustmentLogsModal: React.FC<StockAdjustmentLogsModalProps> = ({
  isOpen,
  onClose
}) => {
  const [search, setSearch] = useState('');
  const settings = ERPStore.getSettings();
  const db = ERPStore.getDB();
  const logs = db.stockAdjustments || [];

  const filteredLogs = useMemo(() => {
    return logs.filter(l => {
      const term = search.toLowerCase();
      return (
        l.productName.toLowerCase().includes(term) ||
        l.sku.toLowerCase().includes(term) ||
        l.reason.toLowerCase().includes(term) ||
        (l.adjustedBy && l.adjustedBy.toLowerCase().includes(term))
      );
    });
  }, [logs, search]);

  if (!isOpen) return null;

  const handlePrint = () => {
    const headers = ['Date', 'SKU', 'Product Name', 'Previous', 'New', 'Delta', 'Reason', 'Adjusted By'];
    const rows = filteredLogs.map(l => [
      l.date,
      l.sku,
      l.productName,
      l.previousStock,
      l.newStock,
      l.quantityChange > 0 ? `+${l.quantityChange}` : l.quantityChange,
      l.reason,
      l.adjustedBy
    ]);

    printTableReport({
      title: 'Stock Adjustment Audit Log',
      subtitle: `Total Adjustment Records: ${filteredLogs.length} | Generated: ${new Date().toLocaleDateString()}`,
      companySettings: settings,
      metaInfo: [{ label: 'Audit Scope', value: 'Physical Adjustments & Inflow/Outflow Discrepancies' }],
      headers,
      rows,
      alignments: ['left', 'left', 'left', 'center', 'center', 'center', 'left', 'left']
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl border border-indigo-400/20">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white">Stock Adjustment History & Audit Trail</h3>
              <p className="text-[11px] text-slate-400">Complete log of manual corrections, counts, and stock updates</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Actions Bar */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search product, SKU, reason, admin..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-slate-500" />
              Print Audit Log
            </button>
          </div>
        </div>

        {/* Table Body */}
        <div className="flex-1 overflow-y-auto p-4">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">SKU</th>
                <th className="py-2.5 px-3">Product Name</th>
                <th className="py-2.5 px-3 text-center">Prev Stock</th>
                <th className="py-2.5 px-3 text-center">New Stock</th>
                <th className="py-2.5 px-3 text-center">Change</th>
                <th className="py-2.5 px-3">Reason</th>
                <th className="py-2.5 px-3">Adjusted By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredLogs.map(log => (
                <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">{log.date}</td>
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-600">{log.sku}</td>
                  <td className="py-2.5 px-3 font-bold text-slate-900">{log.productName}</td>
                  <td className="py-2.5 px-3 text-center font-semibold text-slate-600">{log.previousStock}</td>
                  <td className="py-2.5 px-3 text-center font-extrabold text-slate-900">{log.newStock}</td>
                  <td className="py-2.5 px-3 text-center">
                    <span
                      className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full font-bold text-[10px] ${
                        log.quantityChange > 0
                          ? 'bg-emerald-100 text-emerald-800'
                          : log.quantityChange < 0
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {log.quantityChange > 0 ? (
                        <ArrowUpRight className="w-3 h-3" />
                      ) : log.quantityChange < 0 ? (
                        <ArrowDownRight className="w-3 h-3" />
                      ) : null}
                      {log.quantityChange > 0 ? `+${log.quantityChange}` : log.quantityChange}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-700">{log.reason}</td>
                  <td className="py-2.5 px-3 text-slate-500 text-[11px]">{log.adjustedBy || 'Admin'}</td>
                </tr>
              ))}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 font-medium">
                    No stock adjustments recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 font-medium">
          <span>Showing {filteredLogs.length} adjustment records</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
