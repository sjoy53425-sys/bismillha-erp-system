import React, { useState, useEffect } from 'react';
import {
  Wrench,
  Plus,
  Search,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  User,
  Phone,
  Filter,
  Eye,
  MessageSquare,
  Sparkles
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { ServiceJobTicket, ServiceStage } from '../../types';
import { CreateServiceTicketModal } from './CreateServiceTicketModal';
import { ServiceTicketDetailModal } from './ServiceTicketDetailModal';

const STAGES: ServiceStage[] = [
  'Received',
  'Diagnosis',
  'Sent to Technician',
  'Awaiting Parts',
  'Repaired',
  'Ready for Delivery',
  'Delivered'
];

export const ServiceWarrantyView: React.FC = () => {
  const [tickets, setTickets] = useState<ServiceJobTicket[]>([]);
  const [analytics, setAnalytics] = useState<any>({
    totalTickets: 0,
    activeJobs: 0,
    readyForDelivery: 0,
    deliveredJobs: 0,
    totalServiceRevenue: 0
  });

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStage, setSelectedStage] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'LIST' | 'KANBAN'>('LIST');

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [selectedTicket, setSelectedTicket] = useState<ServiceJobTicket | null>(null);

  const loadData = () => {
    const list = ERPStore.getServiceTickets();
    setTickets(list);
    setAnalytics(ERPStore.getServiceAnalytics());
  };

  useEffect(() => {
    loadData();
    window.addEventListener('erp_database_updated', loadData);
    return () => window.removeEventListener('erp_database_updated', loadData);
  }, []);

  const filteredTickets = tickets.filter(t => {
    const matchesSearch =
      t.ticketNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.customerPhone.includes(searchQuery) ||
      t.modelName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.serialOrImei && t.serialOrImei.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;
    if (selectedStage !== 'ALL' && t.stage !== selectedStage) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Wrench className="w-7 h-7 text-cyan-700" />
            Warranty & After-Sales Repair Service
          </h1>
          <p className="text-sm text-slate-500">
            Track customer warranty claims, diagnostic tickets, spare parts billing, and technician workflows
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode(viewMode === 'LIST' ? 'KANBAN' : 'LIST')}
            className="px-3.5 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-xl transition"
          >
            {viewMode === 'LIST' ? 'Switch to Pipeline Kanban' : 'Switch to Table List'}
          </button>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-cyan-700 hover:bg-cyan-800 text-white text-sm font-semibold rounded-xl shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            New Service Ticket
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-500 block">Active Service Jobs</span>
          <span className="text-xl font-bold text-cyan-700 mt-1 block">{analytics.activeJobs} In Progress</span>
          <span className="text-[11px] text-slate-400 mt-0.5 block">{analytics.totalTickets} Lifetime Tickets</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-emerald-600 block">Ready for Customer Pickup</span>
          <span className="text-xl font-bold text-emerald-600 mt-1 block">{analytics.readyForDelivery} Units</span>
          <span className="text-[11px] text-emerald-700/80 mt-0.5 block">Repaired & Tested</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-blue-600 block">Completed Deliveries</span>
          <span className="text-xl font-bold text-blue-600 mt-1 block">{analytics.deliveredJobs} Delivered</span>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Successfully Handed Over</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-indigo-600 block">Service Revenue Collected</span>
          <span className="text-xl font-bold text-indigo-600 mt-1 block">
            ৳{analytics.totalServiceRevenue.toLocaleString()}
          </span>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Labor & Spare Parts</span>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search Ticket #, Customer, Phone, Model or Serial/IMEI..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-cyan-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 self-start md:self-auto overflow-x-auto w-full md:w-auto">
          <button
            onClick={() => setSelectedStage('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 transition ${
              selectedStage === 'ALL'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Stages
          </button>
          {STAGES.map(st => (
            <button
              key={st}
              onClick={() => setSelectedStage(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 transition ${
                selectedStage === st
                  ? 'bg-cyan-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Main View: List or Kanban */}
      {viewMode === 'LIST' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Ticket #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Device / Item</th>
                  <th className="px-4 py-3">Reported Problem</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3">Warranty</th>
                  <th className="px-4 py-3">Bill (Total / Due)</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTickets.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-10 text-slate-400">
                      No service tickets found.
                    </td>
                  </tr>
                ) : (
                  filteredTickets.map(t => (
                    <tr key={t.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3 font-mono font-bold text-cyan-800">
                        {t.ticketNumber}
                        <span className="block text-[10px] text-slate-400 font-normal">
                          {t.receivedDate}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{t.customerName}</div>
                        <div className="text-slate-500 text-[11px]">{t.customerPhone}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">{t.modelName}</div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {t.serialOrImei ? `IMEI: ${t.serialOrImei}` : t.brand || 'Electronics'}
                        </div>
                      </td>
                      <td className="px-4 py-3 max-w-xs truncate text-slate-600">
                        {t.reportedIssue}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            t.stage === 'Delivered'
                              ? 'bg-blue-100 text-blue-800'
                              : t.stage === 'Ready for Delivery'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-cyan-100 text-cyan-800'
                          }`}
                        >
                          {t.stage}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-semibold ${
                            t.warrantyStatus === 'Valid' ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {t.warrantyStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">৳{t.totalCost.toLocaleString()}</div>
                        {t.dueAmount > 0 && (
                          <div className="text-[10px] text-amber-600 font-semibold">
                            Due: ৳{t.dueAmount.toLocaleString()}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setSelectedTicket(t)}
                          className="px-3 py-1.5 bg-cyan-50 hover:bg-cyan-100 text-cyan-800 rounded-lg text-xs font-semibold border border-cyan-200 transition inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> Manage
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Kanban Pipeline View */
        <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-7 gap-3 overflow-x-auto pb-4">
          {STAGES.map(stage => {
            const stageTickets = filteredTickets.filter(t => t.stage === stage);

            return (
              <div
                key={stage}
                className="bg-slate-100/70 rounded-2xl p-3 flex flex-col min-w-[220px] max-h-[70vh] border border-slate-200"
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-xs text-slate-800 uppercase tracking-wider">
                    {stage}
                  </h3>
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-700 border border-slate-200">
                    {stageTickets.length}
                  </span>
                </div>

                <div className="space-y-2 overflow-y-auto flex-1 pr-1">
                  {stageTickets.map(t => (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTicket(t)}
                      className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs hover:shadow-xs cursor-pointer transition space-y-1.5"
                    >
                      <div className="flex justify-between items-start">
                        <span className="font-mono font-bold text-[11px] text-cyan-800">
                          {t.ticketNumber}
                        </span>
                        <span className="text-[10px] text-slate-400">{t.receivedDate}</span>
                      </div>
                      <div className="font-semibold text-xs text-slate-900 truncate">{t.modelName}</div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-400" /> {t.customerName}
                      </div>
                      <div className="text-[10px] text-slate-600 line-clamp-2 bg-slate-50 p-1.5 rounded-lg border border-slate-100">
                        {t.reportedIssue}
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[11px]">
                        <span className="font-bold text-slate-800">৳{t.totalCost.toLocaleString()}</span>
                        <span
                          className={`font-semibold ${
                            t.warrantyStatus === 'Valid' ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {t.warrantyStatus}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <CreateServiceTicketModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={loadData}
      />

      {selectedTicket && (
        <ServiceTicketDetailModal
          isOpen={true}
          onClose={() => setSelectedTicket(null)}
          onSuccess={loadData}
          ticket={selectedTicket}
        />
      )}
    </div>
  );
};
