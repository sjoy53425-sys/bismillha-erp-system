import React, { useState, useEffect } from 'react';
import {
  Building2,
  ArrowLeftRight,
  Plus,
  Search,
  MapPin,
  Phone,
  User,
  CheckCircle2,
  Clock,
  Truck,
  Printer,
  ChevronRight,
  PackageCheck
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { Warehouse, StockTransfer, StockTransferStatus } from '../../types';
import { CreateStockTransferModal } from './CreateStockTransferModal';

export const WarehouseTransferView: React.FC = () => {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [transfers, setTransfers] = useState<StockTransfer[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);

  const loadData = () => {
    setWarehouses(ERPStore.getWarehouses());
    setTransfers(ERPStore.getStockTransfers());
  };

  useEffect(() => {
    loadData();
    window.addEventListener('erp_database_updated', loadData);
    return () => window.removeEventListener('erp_database_updated', loadData);
  }, []);

  const handleUpdateStatus = (transferId: string, status: StockTransferStatus) => {
    ERPStore.updateTransferStatus(transferId, status, 'Shoyaiv Ahmed');
    loadData();
  };

  const filteredTransfers = transfers.filter(t => {
    return (
      (t.transferNo || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.fromWarehouseName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.toWarehouseName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.notes && t.notes.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Building2 className="w-7 h-7 text-indigo-600" />
            Multi-Warehouse & Stock Transfers
          </h1>
          <p className="text-sm text-slate-500">
            Track inventory distribution across central godowns, retail showrooms, and branch outlets
          </p>
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          New Stock Transfer
        </button>
      </div>

      {/* Warehouse Location Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {warehouses.map(wh => (
          <div
            key={wh.id}
            className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-100">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">{wh.name}</h3>
                  <span className="font-mono text-[10px] text-slate-400 font-bold bg-slate-100 px-1.5 py-0.5 rounded">
                    {wh.code}
                  </span>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  wh.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {wh.status || 'Active'}
              </span>
            </div>

            <div className="space-y-1 text-xs text-slate-600">
              <p className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{wh.address}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>In-charge: <strong>{wh.contactPerson}</strong></span>
              </p>
              <p className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{wh.contactPhone}</span>
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Transfers Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Stock Transfer Logs & Gate Passes</h3>
            <p className="text-xs text-slate-500">Challans issued for inter-warehouse inventory movements</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search Transfer #, Godown, Driver..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Transfer #</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Source & Destination</th>
                <th className="px-4 py-3">Transferred Items</th>
                <th className="px-4 py-3">Transport / Driver</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTransfers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-400">
                    No stock transfer records found.
                  </td>
                </tr>
              ) : (
                filteredTransfers.map(tr => {
                  const totalUnits = tr.items.reduce((sum, i) => sum + i.quantity, 0);

                  return (
                    <tr key={tr.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3 font-mono font-bold text-indigo-700">
                        {tr.transferNo}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{tr.date}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                          <span>{tr.fromWarehouseName}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-indigo-700">{tr.toWarehouseName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{totalUnits} Units Total</div>
                        <div className="text-[10px] text-slate-500 truncate max-w-xs">
                          {tr.items.map(i => `${i.productName} (${i.quantity})`).join(', ')}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {tr.notes || 'Direct Handover'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                            tr.status === 'Received'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : tr.status === 'In-Transit'
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : tr.status === 'Pending'
                              ? 'bg-blue-100 text-blue-800 border border-blue-300'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {tr.status === 'Received' && <CheckCircle2 className="w-3 h-3" />}
                          {tr.status === 'In-Transit' && <Truck className="w-3 h-3" />}
                          {tr.status === 'Pending' && <Clock className="w-3 h-3" />}
                          {tr.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {tr.status === 'Pending' && (
                            <button
                              onClick={() => handleUpdateStatus(tr.id, 'In-Transit')}
                              className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold text-[11px] transition flex items-center gap-1"
                            >
                              <Truck className="w-3 h-3" /> Mark In-Transit
                            </button>
                          )}
                          {tr.status === 'In-Transit' && (
                            <button
                              onClick={() => handleUpdateStatus(tr.id, 'Received')}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-[11px] transition flex items-center gap-1"
                            >
                              <PackageCheck className="w-3 h-3" /> Confirm Received
                            </button>
                          )}
                          <button
                            onClick={() => window.print()}
                            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg border border-slate-200"
                            title="Print Transfer Gate Pass Challan"
                          >
                            <Printer className="w-3.5 h-3.5" />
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
      </div>

      {/* Create Modal */}
      <CreateStockTransferModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={loadData}
      />
    </div>
  );
};
