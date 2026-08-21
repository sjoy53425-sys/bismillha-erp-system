import React, { useState } from 'react';
import { Search, Smartphone, ShieldCheck, CheckCircle2, Clock, AlertCircle, RefreshCw } from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { ImeiRecord } from '../../types';

export const ImeiTrackingView: React.FC = () => {
  const imeiRecords = ERPStore.getImeiRecords();
  const settings = ERPStore.getSettings();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedImei, setSelectedImei] = useState<ImeiRecord | null>(null);

  const filteredRecords = imeiRecords.filter(r => {
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      r.imei1.toLowerCase().includes(q) ||
      (r.imei2 && r.imei2.toLowerCase().includes(q)) ||
      (r.serialNumber && r.serialNumber.toLowerCase().includes(q)) ||
      r.productName.toLowerCase().includes(q) ||
      (r.customerName && r.customerName.toLowerCase().includes(q)) ||
      (r.supplierName && r.supplierName.toLowerCase().includes(q)) ||
      r.purchaseInvoiceId.toLowerCase().includes(q) ||
      (r.saleInvoiceId && r.saleInvoiceId.toLowerCase().includes(q));

    const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;

    return matchesQuery && matchesStatus;
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <Smartphone className="w-6 h-6 text-blue-600" />
            IMEI & Serial Number Tracking Engine
          </h2>
          <p className="text-xs text-slate-500">
            Track full lifecycle of mobile phones (In Stock, Sold, Returned, Damaged)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-bold">
            {imeiRecords.filter(r => r.status === 'IN_STOCK').length} In Stock
          </span>
          <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-lg text-xs font-bold">
            {imeiRecords.filter(r => r.status === 'SOLD').length} Sold
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search IMEI 1, IMEI 2, Serial, Model, Customer, Bill..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <span className="text-xs font-semibold text-slate-600">Status:</span>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="text-xs p-2 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:outline-hidden"
          >
            <option value="ALL">All Statuses</option>
            <option value="IN_STOCK">IN STOCK</option>
            <option value="SOLD">SOLD</option>
            <option value="RETURNED">RETURNED</option>
            <option value="DAMAGED">DAMAGED</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                <th className="py-3 px-4">Phone Model / Specs</th>
                <th className="py-3 px-4">IMEI 1 / IMEI 2</th>
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-4">Purchase Date</th>
                <th className="py-3 px-4 text-right">Cost Price</th>
                <th className="py-3 px-4">Sold Info</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No IMEI records found matching query.
                  </td>
                </tr>
              ) : (
                filteredRecords.map(rec => (
                  <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-bold text-slate-900 block">{rec.productName}</span>
                      <span className="text-[10px] text-slate-500 font-semibold">
                        {rec.brandName} | {rec.color || 'Std'} | {rec.ram || ''} {rec.storage || ''}
                      </span>
                    </td>

                    <td className="py-3 px-4 font-mono">
                      <span className="font-bold text-blue-700 block">IMEI 1: {rec.imei1}</span>
                      {rec.imei2 && (
                        <span className="text-slate-500 block text-[10px]">IMEI 2: {rec.imei2}</span>
                      )}
                      {rec.serialNumber && (
                        <span className="text-slate-400 block text-[10px]">S/N: {rec.serialNumber}</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-slate-700">
                      <span className="block font-semibold">{rec.supplierName}</span>
                      <span className="text-[10px] text-slate-400">{rec.purchaseInvoiceId}</span>
                    </td>

                    <td className="py-3 px-4 text-slate-600">{rec.purchaseDate}</td>

                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      {settings.currencySymbol} {rec.purchasePrice.toLocaleString()}
                    </td>

                    <td className="py-3 px-4">
                      {rec.status === 'SOLD' ? (
                        <div>
                          <span className="font-bold text-slate-900 block">{rec.customerName}</span>
                          <span className="text-[10px] text-blue-600 font-semibold">{rec.saleInvoiceId}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">— Not Sold —</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full font-extrabold text-[10px] uppercase ${
                          rec.status === 'IN_STOCK'
                            ? 'bg-emerald-100 text-emerald-800'
                            : rec.status === 'SOLD'
                            ? 'bg-blue-100 text-blue-800'
                            : rec.status === 'RETURNED'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {rec.status.replace('_', ' ')}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => setSelectedImei(rec)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-bold"
                      >
                        View Timeline
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* IMEI History Timeline Modal */}
      {selectedImei && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">IMEI Lifecycle Timeline</h3>
                <p className="text-xs text-blue-600 font-mono font-bold mt-0.5">
                  IMEI: {selectedImei.imei1}
                </p>
              </div>
              <button
                onClick={() => setSelectedImei(null)}
                className="p-1 rounded hover:bg-slate-100 text-slate-400"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="font-bold text-slate-800 text-sm block">{selectedImei.productName}</span>
                <p className="text-slate-500 mt-0.5">
                  Brand: {selectedImei.brandName} | Color: {selectedImei.color || 'N/A'} | RAM/Storage: {selectedImei.ram} {selectedImei.storage}
                </p>
              </div>

              {/* Timeline Steps */}
              <div className="relative border-l-2 border-blue-500 pl-4 space-y-4 ml-2">
                {/* Step 1: Purchase */}
                <div className="relative">
                  <div className="absolute -left-[21px] top-0.5 w-3 h-3 bg-blue-600 rounded-full ring-4 ring-white" />
                  <span className="font-bold text-slate-800 block text-xs">Stock Purchased & Received</span>
                  <p className="text-slate-500 mt-0.5">Supplier: {selectedImei.supplierName}</p>
                  <p className="text-slate-400 text-[10px]">Bill #: {selectedImei.purchaseInvoiceId} | Date: {selectedImei.purchaseDate}</p>
                  <p className="text-slate-600 font-semibold mt-1">Cost: {settings.currencySymbol} {selectedImei.purchasePrice.toLocaleString()}</p>
                </div>

                {/* Step 2: Sale if sold */}
                {selectedImei.status === 'SOLD' && (
                  <div className="relative">
                    <div className="absolute -left-[21px] top-0.5 w-3 h-3 bg-emerald-600 rounded-full ring-4 ring-white" />
                    <span className="font-bold text-emerald-700 block text-xs">Sold to Customer</span>
                    <p className="text-slate-700 font-bold mt-0.5">Customer: {selectedImei.customerName}</p>
                    <p className="text-slate-400 text-[10px]">Invoice #: {selectedImei.saleInvoiceId} | Date: {selectedImei.saleDate}</p>
                    <p className="text-emerald-800 font-bold mt-1">Sale Price: {settings.currencySymbol} {selectedImei.sellingPrice?.toLocaleString()}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 text-right">
              <button
                onClick={() => setSelectedImei(null)}
                className="px-4 py-2 bg-slate-800 text-white rounded-lg text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
