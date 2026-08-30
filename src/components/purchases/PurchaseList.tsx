import React, { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  Filter,
  Eye,
  Trash2,
  FileText,
  Building,
  Calendar,
  Tag,
  X,
  Download,
  RotateCcw,
  BookOpen,
  DollarSign,
  CheckCircle2,
  Receipt,
  Printer
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { PurchaseInvoice } from '../../types';
import { PaySupplierModal } from '../purchases/PaySupplierModal';
import { printPurchaseBill, printTableReport } from '../../utils/printUtility';

interface PurchaseListProps {
  onOpenCreatePurchase: () => void;
  activeRoute?: string;
}

type PurchaseTab = 'list' | 'returns' | 'ledger';

export const PurchaseList: React.FC<PurchaseListProps> = ({
  onOpenCreatePurchase,
  activeRoute
}) => {
  const getTabFromRoute = (route?: string): PurchaseTab => {
    switch (route) {
      case 'pur-return':
        return 'returns';
      case 'pur-supplier-ledger':
        return 'ledger';
      case 'pur-add':
      case 'pur-list':
      default:
        return 'list';
    }
  };

  const [tab, setTab] = useState<PurchaseTab>(getTabFromRoute(activeRoute));
  const [refreshKey, setRefreshKey] = useState(0);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedPurchase, setSelectedPurchase] = useState<PurchaseInvoice | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isPaySupplierOpen, setIsPaySupplierOpen] = useState(false);

  const [selectedSupplierId, setSelectedSupplierId] = useState<string>('ALL');

  useEffect(() => {
    if (activeRoute) {
      setTab(getTabFromRoute(activeRoute));
      if (activeRoute === 'pur-add') {
        onOpenCreatePurchase();
      }
    }
  }, [activeRoute]);

  const purchases = ERPStore.getPurchaseInvoices();
  const suppliers = ERPStore.getSuppliers();
  const settings = ERPStore.getSettings();

  const handleDelete = (id: string, purchaseNumber: string) => {
    if (confirm(`Are you sure you want to delete purchase bill ${purchaseNumber}?`)) {
      ERPStore.deletePurchaseInvoice(id);
      setRefreshKey(prev => prev + 1);
    }
  };

  const filteredPurchases = purchases.filter(pur => {
    const matchesSearch =
      pur.purchaseNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pur.supplierName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (pur.supplierPhone && pur.supplierPhone.includes(searchTerm));
    const matchesStatus = statusFilter === 'ALL' || pur.paymentStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const selectedSupplier = suppliers.find(s => s.id === selectedSupplierId);
  const supplierPurchases = selectedSupplierId === 'ALL'
    ? purchases
    : purchases.filter(p => p.supplierId === selectedSupplierId || p.supplierName === selectedSupplier?.name);

  return (
    <div key={refreshKey} className="space-y-5 animate-in fade-in duration-200">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <Building className="w-6 h-6 text-indigo-600" />
            Purchase Management & Supplier Bills
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Record inventory purchases, manage vendor bills, supplier ledgers & returns
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => {
              if (tab === 'ledger' && selectedSupplier) {
                printTableReport({
                  title: `Supplier Account Ledger: ${selectedSupplier.name}`,
                  subtitle: `Vendor Statement & Purchase Transactions`,
                  companySettings: settings,
                  metaInfo: [
                    { label: 'Vendor Phone', value: selectedSupplier.phone || 'N/A' },
                    { label: 'Total Purchases', value: `৳ ${selectedSupplier.totalPurchases.toLocaleString()}` },
                    { label: 'Total Disbursed', value: `৳ ${selectedSupplier.totalPaid.toLocaleString()}` },
                    { label: 'Outstanding Balance Due', value: `৳ ${selectedSupplier.totalDue.toLocaleString()}` }
                  ],
                  summaryCards: [
                    { label: 'Total Invoiced', value: `৳ ${selectedSupplier.totalPurchases.toLocaleString()}` },
                    { label: 'Total Paid', value: `৳ ${selectedSupplier.totalPaid.toLocaleString()}` },
                    { label: 'Payable Due', value: `৳ ${selectedSupplier.totalDue.toLocaleString()}` }
                  ],
                  headers: ['PO Bill #', 'Date', 'Warehouse', 'Bill Total', 'Paid Amount', 'Due Amount'],
                  alignments: ['left', 'left', 'left', 'right', 'right', 'right'],
                  rows: supplierPurchases.map(p => [
                    p.purchaseNumber,
                    p.date,
                    p.warehouse || 'Main Hub',
                    `৳ ${p.grandTotal.toLocaleString()}`,
                    `৳ ${p.paidAmount.toLocaleString()}`,
                    `৳ ${p.dueAmount.toLocaleString()}`
                  ]),
                  orientation: 'portrait'
                });
              } else {
                printTableReport({
                  title: 'Purchases & Vendor PO Register',
                  subtitle: `Displaying ${filteredPurchases.length} Purchase Bills`,
                  companySettings: settings,
                  metaInfo: [
                    { label: 'Payment Filter', value: statusFilter },
                    { label: 'Total Records', value: `${filteredPurchases.length}` },
                    { label: 'Printed Date', value: new Date().toLocaleDateString() }
                  ],
                  summaryCards: [
                    { label: 'Total Bills', value: `৳ ${filteredPurchases.reduce((s, p) => s + p.grandTotal, 0).toLocaleString()}` },
                    { label: 'Total Paid', value: `৳ ${filteredPurchases.reduce((s, p) => s + p.paidAmount, 0).toLocaleString()}` },
                    { label: 'Total Due', value: `৳ ${filteredPurchases.reduce((s, p) => s + p.dueAmount, 0).toLocaleString()}` }
                  ],
                  headers: ['PO Bill #', 'Date', 'Supplier Name', 'Phone', 'Items', 'Warehouse', 'Grand Total', 'Paid', 'Due', 'Status'],
                  alignments: ['left', 'left', 'left', 'left', 'center', 'left', 'right', 'right', 'right', 'center'],
                  rows: filteredPurchases.map(p => [
                    p.purchaseNumber,
                    p.date,
                    p.supplierName,
                    p.supplierPhone || '-',
                    `${p.items.length}`,
                    p.warehouse || 'Main Hub',
                    `৳ ${p.grandTotal.toLocaleString()}`,
                    `৳ ${p.paidAmount.toLocaleString()}`,
                    `৳ ${p.dueAmount.toLocaleString()}`,
                    p.paymentStatus
                  ]),
                  orientation: 'landscape'
                });
              }
            }}
            className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            title="Print Purchase Register or Vendor Statement"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">Print Report</span>
          </button>

          <button
            onClick={() => setIsPaySupplierOpen(true)}
            className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-amber-200 transition-colors cursor-pointer"
          >
            <DollarSign className="w-4 h-4 text-amber-600" /> Pay Supplier
          </button>

          <button
            onClick={onOpenCreatePurchase}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-500/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Purchase Bill
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-2 sm:gap-6 text-xs font-bold overflow-x-auto pb-1">
        <button
          onClick={() => {
            setTab('list');
            setSearchTerm('');
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
            tab === 'list'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          Purchase Bills ({purchases.length})
        </button>

        <button
          onClick={() => {
            setTab('returns');
            setSearchTerm('');
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
            tab === 'returns'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <RotateCcw className="w-4 h-4" />
          Purchase Returns & Debit Notes
        </button>

        <button
          onClick={() => {
            setTab('ledger');
            setSearchTerm('');
          }}
          className={`pb-3 px-2 border-b-2 flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
            tab === 'ledger'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Supplier Ledger & Disbursals
        </button>
      </div>

      {/* ================= TAB 1: PURCHASE BILLS ================= */}
      {tab === 'list' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search purchase bill # or vendor name..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="p-1.5 text-xs border border-slate-300 rounded-lg font-medium bg-slate-50"
              >
                <option value="ALL">All Statuses</option>
                <option value="Paid">Paid</option>
                <option value="Partial">Partial</option>
                <option value="Unpaid">Unpaid</option>
              </select>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Purchase Bill #</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Supplier</th>
                    <th className="py-3.5 px-4">Warehouse</th>
                    <th className="py-3.5 px-4 text-right">Grand Total ({settings.currencySymbol})</th>
                    <th className="py-3.5 px-4 text-right">Paid ({settings.currencySymbol})</th>
                    <th className="py-3.5 px-4 text-right">Due ({settings.currencySymbol})</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredPurchases.map(pur => (
                    <tr key={pur.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-indigo-600">{pur.purchaseNumber}</td>
                      <td className="py-3.5 px-4 text-slate-600">{pur.date}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-900 block">{pur.supplierName}</span>
                        <span className="text-[10px] text-slate-400">{pur.supplierPhone}</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-medium">{pur.warehouse}</td>
                      <td className="py-3.5 px-4 text-right font-extrabold text-slate-900 text-sm">
                        ৳ {pur.grandTotal.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-blue-600">
                        ৳ {pur.paidAmount.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-amber-600">
                        ৳ {pur.dueAmount.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${
                            pur.paymentStatus === 'Paid'
                              ? 'bg-emerald-100 text-emerald-800'
                              : pur.paymentStatus === 'Partial'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {pur.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => printPurchaseBill(pur, settings)}
                            className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                            title="Print Purchase Bill"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedPurchase(pur);
                              setIsDetailsOpen(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                            title="View Purchase Bill Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(pur.id, pur.purchaseNumber)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete Bill"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredPurchases.length === 0 && (
                    <tr>
                      <td colSpan={9} className="text-center py-12 text-slate-400 font-medium">
                        No purchase bills recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: PURCHASE RETURNS ================= */}
      {tab === 'returns' && (
        <div className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl text-amber-900 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <span className="font-bold block">Purchase Return & Vendor Debit Note</span>
                <span className="text-amber-700">Select a purchase bill to return damaged or excess goods back to the supplier.</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Purchase #</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Supplier</th>
                    <th className="py-3.5 px-4 text-right">Grand Total ({settings.currencySymbol})</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {purchases.map(pur => (
                    <tr key={pur.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-indigo-600">{pur.purchaseNumber}</td>
                      <td className="py-3.5 px-4 text-slate-600">{pur.date}</td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">{pur.supplierName}</td>
                      <td className="py-3.5 px-4 text-right font-extrabold text-slate-900">
                        ৳ {pur.grandTotal.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                          {pur.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => {
                            if (confirm(`Process purchase return for bill ${pur.purchaseNumber}? Items will be deducted from inventory.`)) {
                              ERPStore.deletePurchaseInvoice(pur.id);
                              alert(`Purchase Return recorded for ${pur.purchaseNumber}. Stock adjusted.`);
                              setRefreshKey(prev => prev + 1);
                            }
                          }}
                          className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 rounded-lg text-xs font-bold border border-rose-200 transition-colors cursor-pointer"
                        >
                          Return to Vendor
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 3: SUPPLIER LEDGER ================= */}
      {tab === 'ledger' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs font-bold text-slate-700 shrink-0">Filter Supplier:</span>
              <select
                value={selectedSupplierId}
                onChange={e => setSelectedSupplierId(e.target.value)}
                className="p-2 text-xs border border-slate-300 rounded-lg font-bold bg-slate-50 min-w-60"
              >
                <option value="ALL">All Suppliers</option>
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.phone}) — Payable: ৳ {s.totalDue.toLocaleString()}
                  </option>
                ))}
              </select>
            </div>

            {selectedSupplier && (
              <div className="flex items-center gap-4 text-xs font-bold">
                <span className="text-slate-600">Total Purchases: ৳ {selectedSupplier.totalPurchases.toLocaleString()}</span>
                <span className="text-blue-600">Total Paid: ৳ {selectedSupplier.totalPaid.toLocaleString()}</span>
                <span className="text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                  Net Payable: ৳ {selectedSupplier.totalDue.toLocaleString()}
                </span>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Purchase Bill #</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Supplier</th>
                    <th className="py-3.5 px-4 text-right">Bill Total</th>
                    <th className="py-3.5 px-4 text-right">Disbursed Paid</th>
                    <th className="py-3.5 px-4 text-right">Payable Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {supplierPurchases.map(pur => (
                    <tr key={pur.id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-4 font-mono font-bold text-indigo-600">{pur.purchaseNumber}</td>
                      <td className="py-3.5 px-4 text-slate-600">{pur.date}</td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">{pur.supplierName}</td>
                      <td className="py-3.5 px-4 text-right font-extrabold text-slate-900">৳ {pur.grandTotal.toLocaleString()}</td>
                      <td className="py-3.5 px-4 text-right font-bold text-blue-600">৳ {pur.paidAmount.toLocaleString()}</td>
                      <td className="py-3.5 px-4 text-right font-bold text-amber-700">৳ {pur.dueAmount.toLocaleString()}</td>
                    </tr>
                  ))}
                  {supplierPurchases.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-slate-400 font-medium">
                        No purchase transactions logged for this vendor.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {isDetailsOpen && selectedPurchase && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150 p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-bold text-base text-slate-800">Purchase Bill Details — {selectedPurchase.purchaseNumber}</h3>
              <button onClick={() => setIsDetailsOpen(false)} className="p-1 text-slate-400 hover:text-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Supplier:</span>
                <span className="font-bold text-slate-900">{selectedPurchase.supplierName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date:</span>
                <span className="font-medium text-slate-800">{selectedPurchase.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Warehouse:</span>
                <span className="font-medium text-slate-800">{selectedPurchase.warehouse}</span>
              </div>
            </div>

            <div className="border-t border-b border-slate-200 py-3 space-y-2">
              <span className="font-bold text-slate-900 block">Items List:</span>
              {selectedPurchase.items.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center text-xs">
                  <span>{item.productName} (x{item.quantity})</span>
                  <span className="font-extrabold text-slate-900">৳ {(item.unitCost * item.quantity).toLocaleString()}</span>
                </div>
              ))}
            </div>

            <div className="flex justify-between text-sm font-black text-slate-900 pt-1">
              <span>Grand Total:</span>
              <span>৳ {selectedPurchase.grandTotal.toLocaleString()}</span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => printPurchaseBill(selectedPurchase, settings)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-md shadow-indigo-500/20"
              >
                <Printer className="w-4 h-4" /> Print Purchase Bill
              </button>
              <button
                onClick={() => setIsDetailsOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pay Supplier Modal */}
      <PaySupplierModal
        isOpen={isPaySupplierOpen}
        onClose={() => setIsPaySupplierOpen(false)}
        onPaymentRecorded={() => setRefreshKey(prev => prev + 1)}
      />
    </div>
  );
};
