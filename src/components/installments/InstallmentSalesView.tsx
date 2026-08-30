import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Plus,
  Search,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Clock,
  User,
  Phone,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  DollarSign,
  Send,
  FileSpreadsheet,
  FileText,
  Printer
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { InstallmentSale, InstallmentSchedule } from '../../types';
import { CreateInstallmentModal } from './CreateInstallmentModal';
import { CollectInstallmentModal } from './CollectInstallmentModal';
import { printInstallmentAgreement, printInstallmentReceipt } from '../../utils/printUtility';

export const InstallmentSalesView: React.FC = () => {
  const [sales, setSales] = useState<InstallmentSale[]>([]);
  const [analytics, setAnalytics] = useState<any>({
    totalEmiValue: 0,
    totalCollected: 0,
    totalOutstanding: 0,
    overdueCount: 0,
    activeAgreements: 0
  });

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Active' | 'Overdue' | 'Completed'>('ALL');
  const [expandedSaleId, setExpandedSaleId] = useState<string | null>(null);

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [collectTarget, setCollectTarget] = useState<{
    sale: InstallmentSale;
    schedule: InstallmentSchedule;
  } | null>(null);

  const loadData = () => {
    const list = ERPStore.getInstallmentSales();
    setSales(list);
    setAnalytics(ERPStore.getInstallmentAnalytics());
  };

  useEffect(() => {
    loadData();
    window.addEventListener('erp_database_updated', loadData);
    return () => window.removeEventListener('erp_database_updated', loadData);
  }, []);

  const todayStr = new Date().toISOString().split('T')[0];

  const filteredSales = sales.filter(s => {
    const matchesSearch =
      s.agreementNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.customerPhone.includes(searchQuery) ||
      s.productDetails.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'Active') return s.status === 'Active';
    if (statusFilter === 'Completed') return s.status === 'Completed';
    if (statusFilter === 'Overdue') {
      return s.schedules.some(sc => sc.status !== 'Paid' && sc.dueDate < todayStr);
    }
    return true;
  });

  const handleSendReminder = (sale: InstallmentSale, sc: InstallmentSchedule) => {
    const msg = `Dear ${sale.customerName}, your EMI installment #${sc.installmentNo} of ৳${sc.amount.toLocaleString()} for agreement #${sale.agreementNo} is due on ${sc.dueDate}. Please visit Bismillah Electronics or pay via bKash/Bank to maintain a good credit record. Thank you!`;
    ERPStore.dispatchSmsOrWhatsApp({
      phone: sale.customerPhone,
      customerName: sale.customerName,
      message: msg,
      messageType: 'Installment Reminder',
      channel: 'WhatsApp'
    });
    alert(`WhatsApp reminder message prepared for ${sale.customerName} (${sale.customerPhone})!`);
  };

  return (
    <div className="space-y-6">
      {/* Header & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <CreditCard className="w-7 h-7 text-blue-600" />
            EMI & Installment Sales (Hire Purchase)
          </h1>
          <p className="text-sm text-slate-500">
            Manage long-term consumer finance, payment schedules, down payments, and defaulter collections
          </p>
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          New EMI Agreement
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-500 block">Total EMI Portfolio</span>
          <span className="text-xl font-bold text-slate-900 mt-1 block">
            ৳{analytics.totalEmiValue.toLocaleString()}
          </span>
          <span className="text-[11px] text-slate-400 mt-0.5 block">{analytics.totalAgreements} Total Agreements</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-emerald-600 block">Total Principal & Interest Collected</span>
          <span className="text-xl font-bold text-emerald-600 mt-1 block">
            ৳{analytics.totalCollected.toLocaleString()}
          </span>
          <span className="text-[11px] text-emerald-700/80 mt-0.5 block">Recovered Payments</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-amber-600 block">Outstanding Receivable</span>
          <span className="text-xl font-bold text-amber-600 mt-1 block">
            ৳{analytics.totalOutstanding.toLocaleString()}
          </span>
          <span className="text-[11px] text-slate-400 mt-0.5 block">{analytics.activeAgreements} Active Plans</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-rose-600 block">Overdue Installments</span>
          <span className="text-xl font-bold text-rose-600 mt-1 block">
            {analytics.overdueCount} Overdue
          </span>
          <span className="text-[11px] text-rose-500 mt-0.5 block">Needs Collection / Follow-up</span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by Agreement #, Customer, Phone or Item..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Tab Filters */}
        <div className="flex items-center gap-1.5 self-start md:self-auto overflow-x-auto">
          {(['ALL', 'Active', 'Overdue', 'Completed'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                statusFilter === tab
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab === 'ALL' ? 'All Plans' : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Agreements List */}
      <div className="space-y-3">
        {filteredSales.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 text-slate-400 text-sm">
            No EMI agreements found matching your search.
          </div>
        ) : (
          filteredSales.map(sale => {
            const isExpanded = expandedSaleId === sale.id;
            const progressPercent = Math.round((sale.totalPaid / (sale.totalPayable || 1)) * 100);

            return (
              <div
                key={sale.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden transition"
              >
                {/* Main Card Header Row */}
                <div
                  onClick={() => setExpandedSaleId(isExpanded ? null : sale.id)}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/80 select-none"
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-100 text-blue-700 shrink-0">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{sale.agreementNo}</span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                            sale.status === 'Completed'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-blue-50 text-blue-700 border border-blue-200'
                          }`}
                        >
                          {sale.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 font-medium mt-0.5">{sale.productDetails}</p>
                      <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                        <span className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5" /> {sale.customerName}
                        </span>
                        <span className="flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5" /> {sale.customerPhone}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Financial metrics preview */}
                  <div className="flex items-center gap-6 md:text-right justify-between md:justify-end">
                    <div>
                      <span className="text-[11px] text-slate-400 block">Total Payable</span>
                      <span className="text-sm font-bold text-slate-900">
                        ৳{sale.totalPayable.toLocaleString()}
                      </span>
                    </div>

                    <div>
                      <span className="text-[11px] text-slate-400 block">Remaining Due</span>
                      <span className="text-sm font-bold text-amber-600">
                        ৳{sale.remainingDue.toLocaleString()}
                      </span>
                    </div>

                    <div className="w-24 hidden sm:block">
                      <div className="flex justify-between text-[10px] text-slate-500 mb-1">
                        <span>Paid</span>
                        <span className="font-semibold">{progressPercent}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                    </div>

                    <div className="p-1 rounded-lg text-slate-400">
                      {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </div>
                  </div>
                </div>

                {/* Expanded Schedule Drawer */}
                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50 p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                          Installment Breakdown & Collection Timeline
                        </h4>
                        {sale.guarantorName && (
                          <span className="text-xs text-slate-500">
                            Guarantor: <strong className="text-slate-700">{sale.guarantorName}</strong> ({sale.guarantorPhone})
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const settings = ERPStore.getSettings();
                            printInstallmentAgreement(sale, settings);
                          }}
                          className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition"
                          title="Print Official Hire Purchase Agreement Contract (A4)"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print Agreement (A4)</span>
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left bg-white rounded-xl border border-slate-200 overflow-hidden">
                        <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                          <tr>
                            <th className="px-3 py-2">#</th>
                            <th className="px-3 py-2">Due Date</th>
                            <th className="px-3 py-2">Scheduled Amount</th>
                            <th className="px-3 py-2">Paid Amount</th>
                            <th className="px-3 py-2">Status</th>
                            <th className="px-3 py-2">Paid Date / Mode</th>
                            <th className="px-3 py-2 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {sale.schedules.map(sc => {
                            const isOverdue = sc.status !== 'Paid' && sc.dueDate < todayStr;

                            return (
                              <tr key={sc.installmentNo} className={isOverdue ? 'bg-rose-50/50' : ''}>
                                <td className="px-3 py-2 font-mono font-medium text-slate-500">
                                  #{sc.installmentNo}
                                </td>
                                <td className="px-3 py-2 font-mono text-slate-700">{sc.dueDate}</td>
                                <td className="px-3 py-2 font-bold text-slate-800">
                                  ৳{sc.amount.toLocaleString()}
                                </td>
                                <td className="px-3 py-2 font-semibold text-emerald-700">
                                  ৳{(sc.paidAmount || 0).toLocaleString()}
                                </td>
                                <td className="px-3 py-2">
                                  {sc.status === 'Paid' ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                                      <CheckCircle2 className="w-3 h-3" /> Paid
                                    </span>
                                  ) : isOverdue ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-800">
                                      <AlertTriangle className="w-3 h-3" /> Overdue
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                                      <Clock className="w-3 h-3" /> Pending
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-2 text-slate-500">
                                  {sc.paidDate ? `${sc.paidDate} (${sc.paymentMethod || 'Cash'})` : '—'}
                                </td>
                                <td className="px-3 py-2 text-right">
                                  <div className="flex items-center justify-end gap-1.5">
                                    {sc.status === 'Paid' ? (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const settings = ERPStore.getSettings();
                                          printInstallmentReceipt(sale, sc, settings, '80mm');
                                        }}
                                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold flex items-center gap-1 border border-slate-300 transition"
                                        title="Print 80mm POS Thermal Slip"
                                      >
                                        <Printer className="w-3 h-3 text-slate-600" />
                                        <span>Slip</span>
                                      </button>
                                    ) : (
                                      <>
                                        <button
                                          onClick={() => setCollectTarget({ sale, schedule: sc })}
                                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-semibold shadow-xs flex items-center gap-1"
                                        >
                                          <DollarSign className="w-3 h-3" /> Collect
                                        </button>
                                        <button
                                          onClick={() => handleSendReminder(sale, sc)}
                                          className="p-1 border border-slate-300 hover:bg-slate-100 text-emerald-600 rounded-lg"
                                          title="Send WhatsApp Reminder"
                                        >
                                          <MessageSquare className="w-3.5 h-3.5" />
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modals */}
      <CreateInstallmentModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={loadData}
      />

      {collectTarget && (
        <CollectInstallmentModal
          isOpen={true}
          onClose={() => setCollectTarget(null)}
          onSuccess={loadData}
          installmentSale={collectTarget.sale}
          schedule={collectTarget.schedule}
        />
      )}
    </div>
  );
};
