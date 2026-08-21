import React, { useState } from 'react';
import {
  Plus,
  Search,
  Users,
  Phone,
  Mail,
  MapPin,
  FileText,
  Eye,
  Edit,
  Trash2,
  Download,
  Printer,
  Filter,
  ShieldCheck,
  Building,
  CreditCard,
  MessageSquare,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Clock,
  UserCheck
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { Customer, CustomerGroup } from '../../types';
import { CreateCustomerModal } from './CreateCustomerModal';
import { CustomerProfileModal } from './CustomerProfileModal';
import { printTableReport } from '../../utils/printUtility';

interface CustomerListProps {
  onOpenCreateCustomer?: () => void;
}

export const CustomerList: React.FC<CustomerListProps> = ({ onOpenCreateCustomer }) => {
  const customers = ERPStore.getCustomers();
  const settings = ERPStore.getSettings();

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [selectedDueStatus, setSelectedDueStatus] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  // Modal states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [viewingCustomer, setViewingCustomer] = useState<Customer | null>(null);

  // Force re-render key
  const [refreshKey, setRefreshKey] = useState(0);

  const handleOpenCreate = () => {
    setEditingCustomer(null);
    if (onOpenCreateCustomer) {
      onOpenCreateCustomer();
    } else {
      setIsCreateOpen(true);
    }
  };

  const handleEditCustomer = (customer: Customer) => {
    setViewingCustomer(null);
    setEditingCustomer(customer);
    setIsCreateOpen(true);
  };

  const handleDeleteCustomer = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete customer "${name}"? This action cannot be undone.`)) {
      ERPStore.deleteCustomer(id);
      setRefreshKey(prev => prev + 1);
    }
  };

  // Filter calculations
  const filtered = customers.filter(c => {
    const query = search.toLowerCase().trim();
    const matchesSearch =
      !query ||
      c.name.toLowerCase().includes(query) ||
      c.phone.includes(query) ||
      c.customerId.toLowerCase().includes(query) ||
      (c.email && c.email.toLowerCase().includes(query)) ||
      (c.company && c.company.toLowerCase().includes(query)) ||
      (c.nidNumber && c.nidNumber.includes(query)) ||
      (c.city && c.city.toLowerCase().includes(query));

    const matchesGroup = selectedGroup === 'all' || c.customerGroup === selectedGroup;

    const matchesDue =
      selectedDueStatus === 'all' ||
      (selectedDueStatus === 'due' && (c.totalDue || 0) > 0) ||
      (selectedDueStatus === 'paid' && (c.totalDue || 0) <= 0);

    const matchesStatus =
      selectedStatus === 'all' || (c.status || 'Active') === selectedStatus;

    return matchesSearch && matchesGroup && matchesDue && matchesStatus;
  });

  // KPI Calculations
  const totalCustomersCount = customers.length;
  const totalDueAmount = customers.reduce((sum, c) => sum + (c.totalDue || 0), 0);
  const totalSalesAmount = customers.reduce((sum, c) => sum + (c.totalSales || 0), 0);
  const wholesaleCorporateCount = customers.filter(
    c => c.customerGroup === 'Wholesale' || c.customerGroup === 'Corporate' || c.customerGroup === 'VIP'
  ).length;
  const lastCustomer = ERPStore.getLastCustomer();
  const nextAutoId = ERPStore.getNextCustomerId();

  // Export to CSV
  const handleExportCSV = () => {
    const headers = [
      'Customer ID',
      'Name',
      'Phone',
      'Alternative Phone',
      'WhatsApp',
      'Email',
      'Company',
      'Designation',
      'Group',
      'Status',
      'Address',
      'City',
      'Division',
      'NID Number',
      'Trade License',
      'Credit Limit',
      'Opening Balance',
      'Total Sales',
      'Total Paid',
      'Current Due',
      'Documents Count',
      'Registration Date'
    ];

    const rows = filtered.map(c => [
      c.customerId,
      `"${c.name.replace(/"/g, '""')}"`,
      c.phone,
      c.alternativePhone || '',
      c.whatsapp || '',
      c.email || '',
      `"${(c.company || '').replace(/"/g, '""')}"`,
      `"${(c.designation || '').replace(/"/g, '""')}"`,
      c.customerGroup || 'Retail',
      c.status || 'Active',
      `"${(c.address || '').replace(/"/g, '""')}"`,
      c.city || 'Dhaka',
      c.division || 'Dhaka',
      c.nidNumber || '',
      c.tradeLicenseNumber || '',
      c.creditLimit || 0,
      c.openingBalance || 0,
      c.totalSales || 0,
      c.totalPaid || 0,
      c.totalDue || 0,
      c.documents?.length || 0,
      c.createdAt
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map(e => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Customer_Directory_Export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintCustomerList = () => {
    printTableReport({
      title: 'Customer Directory & KYC Ledger',
      subtitle: `Displaying ${filtered.length} Customer Accounts`,
      companySettings: settings,
      metaInfo: [
        { label: 'Customer Group', value: selectedGroup },
        { label: 'Due Status', value: selectedDueStatus },
        { label: 'Account Status', value: selectedStatus },
        { label: 'Total Records', value: `${filtered.length}` }
      ],
      summaryCards: [
        { label: 'Total Registered', value: `${totalCustomersCount} Clients` },
        { label: 'Total Sales Revenue', value: `${settings.currencySymbol} ${totalSalesAmount.toLocaleString()}` },
        { label: 'Outstanding Receivables', value: `${settings.currencySymbol} ${totalDueAmount.toLocaleString()}` }
      ],
      headers: ['Customer ID', 'Customer Name', 'Phone / WhatsApp', 'Company / City', 'Group', 'Credit Limit', 'Total Due', 'Status'],
      alignments: ['left', 'left', 'left', 'left', 'center', 'right', 'right', 'center'],
      rows: filtered.map(c => [
        c.customerId,
        c.name,
        `${c.phone} ${c.whatsapp ? `(WA: ${c.whatsapp})` : ''}`,
        `${c.company ? `${c.company}, ` : ''}${c.city || 'Dhaka'}`,
        c.customerGroup || 'Retail',
        `${settings.currencySymbol} ${(c.creditLimit || 0).toLocaleString()}`,
        `${settings.currencySymbol} ${(c.totalDue || 0).toLocaleString()}`,
        c.status || 'Active'
      ]),
      orientation: 'landscape'
    });
  };

  return (
    <div className="space-y-5" key={refreshKey}>
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            Customer Management & KYC Directory
          </h2>
          <p className="text-xs text-slate-500">
            Maintain customer ledger balances, credit limits, document attachments, and verification dossiers
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            title="Export CSV"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>

          <button
            onClick={handlePrintCustomerList}
            className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Print Customer List"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">Print Directory</span>
          </button>

          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02]"
          >
            <Plus className="w-4 h-4" /> Add New Customer
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-slate-400">Total Customers</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-extrabold text-slate-900 mt-1">
            {totalCustomersCount}
          </p>
          <span className="text-[10px] text-slate-500 font-medium">Registered in ERP store</span>
        </div>

        <div className="bg-amber-50/80 p-4 rounded-2xl border border-amber-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-amber-800">Last Customer ID</span>
            <div className="w-8 h-8 rounded-lg bg-amber-200/70 text-amber-900 flex items-center justify-center font-black text-xs">
              <Sparkles className="w-4 h-4 text-amber-700" />
            </div>
          </div>
          <p className="text-lg font-black text-amber-950 mt-1 font-mono tracking-tight">
            {lastCustomer ? (lastCustomer.customerId || lastCustomer.id) : 'None'}
          </p>
          <span className="text-[10px] text-amber-800 font-bold block truncate">
            {lastCustomer ? lastCustomer.name : 'No customers'}
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-slate-400">Wholesale / VIP</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Building className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-extrabold text-purple-700 mt-1">
            {wholesaleCorporateCount}
          </p>
          <span className="text-[10px] text-purple-600 font-medium">Corporate & Dealer Accounts</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-slate-400">Total Invoiced Sales</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-extrabold text-emerald-700 mt-1">
            {settings.currencySymbol} {totalSalesAmount.toLocaleString()}
          </p>
          <span className="text-[10px] text-emerald-600 font-medium">Lifetime revenue generated</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs col-span-2 md:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-red-500">Customer Due Balance</span>
            <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-extrabold text-red-600 mt-1">
            {settings.currencySymbol} {totalDueAmount.toLocaleString()}
          </p>
          <span className="text-[10px] text-red-600 font-medium">Total outstanding receivables</span>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by ID, name, phone, NID, company..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
          {/* Customer Group Filter */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] font-semibold text-slate-400 hidden sm:inline">Group:</span>
            <select
              value={selectedGroup}
              onChange={e => setSelectedGroup(e.target.value)}
              className="py-1.5 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700"
            >
              <option value="all">All Groups</option>
              <option value="Retail">Retail</option>
              <option value="Wholesale">Wholesale</option>
              <option value="Corporate">Corporate</option>
              <option value="VIP">VIP</option>
              <option value="Dealer">Dealer</option>
              <option value="Regular">Regular</option>
            </select>
          </div>

          {/* Due Status Filter */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] font-semibold text-slate-400 hidden sm:inline">Due:</span>
            <select
              value={selectedDueStatus}
              onChange={e => setSelectedDueStatus(e.target.value)}
              className="py-1.5 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700"
            >
              <option value="all">All Balances</option>
              <option value="due">Has Due (&gt; 0)</option>
              <option value="paid">Zero Due (Settled)</option>
            </select>
          </div>

          {/* Account Status Filter */}
          <select
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value)}
            className="py-1.5 px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700"
          >
            <option value="all">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Blocked">Blocked</option>
          </select>

          {/* Reset button if active filters */}
          {(search || selectedGroup !== 'all' || selectedDueStatus !== 'all' || selectedStatus !== 'all') && (
            <button
              onClick={() => {
                setSearch('');
                setSelectedGroup('all');
                setSelectedDueStatus('all');
                setSelectedStatus('all');
              }}
              className="text-[11px] font-bold text-blue-600 hover:underline px-1"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Customer Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100/90 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider">
                <th className="py-3.5 px-4">Customer ID</th>
                <th className="py-3.5 px-4">Customer Details</th>
                <th className="py-3.5 px-4">Contact Info</th>
                <th className="py-3.5 px-4">KYC & Documents</th>
                <th className="py-3.5 px-4">Address</th>
                <th className="py-3.5 px-4">Loyalty Pts</th>
                <th className="py-3.5 px-4 text-right">Total Sales</th>
                <th className="py-3.5 px-4 text-right">Total Paid</th>
                <th className="py-3.5 px-4 text-right">Current Due</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filtered.map(c => (
                <tr key={c.id} className="hover:bg-slate-50/90 transition-colors group">
                  {/* ID */}
                  <td className="py-3.5 px-4">
                    <span className="font-mono font-bold text-blue-600 block">
                      {c.customerId}
                    </span>
                    <span
                      className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        c.customerGroup === 'VIP'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : c.customerGroup === 'Wholesale'
                          ? 'bg-purple-100 text-purple-800 border border-purple-200'
                          : c.customerGroup === 'Corporate'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {c.customerGroup || 'Retail'}
                    </span>
                  </td>

                  {/* Customer Details */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                        {c.avatarUrl ? (
                          <img src={c.avatarUrl} alt={c.name} className="w-full h-full object-cover" />
                        ) : (
                          c.name.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div>
                        <button
                          onClick={() => setViewingCustomer(c)}
                          className="font-bold text-slate-900 hover:text-blue-600 text-left transition-colors block"
                        >
                          {c.name}
                        </button>
                        {c.company && (
                          <span className="text-[11px] text-slate-500 font-medium block">
                            {c.company}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Contact Info */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-900 font-bold">{c.phone}</span>
                      {c.whatsapp && (
                        <a
                          href={`https://wa.me/${c.whatsapp.replace(/[^0-9]/g, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-emerald-600 hover:text-emerald-700"
                          title="WhatsApp Chat"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                    {c.email && (
                      <span className="text-[11px] text-slate-400 block">{c.email}</span>
                    )}
                  </td>

                  {/* KYC & Documents Badge */}
                  <td className="py-3.5 px-4">
                    <div className="space-y-1">
                      {c.nidNumber ? (
                        <div className="flex items-center gap-1 text-[11px] text-slate-700 font-mono">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>NID: {c.nidNumber.slice(0, 8)}...</span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">No NID recorded</span>
                      )}

                      {c.documents && c.documents.length > 0 ? (
                        <button
                          onClick={() => setViewingCustomer(c)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md text-[10px] font-bold transition-colors border border-blue-200/60"
                        >
                          <FileText className="w-3 h-3" />
                          <span>{c.documents.length} KYC {c.documents.length === 1 ? 'Doc' : 'Docs'}</span>
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-400 block">0 Docs</span>
                      )}
                    </div>
                  </td>

                  {/* Address */}
                  <td className="py-3.5 px-4 text-slate-600 max-w-[160px]">
                    <span className="truncate block font-medium">{c.address || 'N/A'}</span>
                    <span className="text-[10px] text-slate-400 block">{c.city || 'Dhaka'}</span>
                  </td>

                  {/* Loyalty Points */}
                  <td className="py-3.5 px-4">
                    {(() => {
                      const pts = c.loyaltyPoints ?? Math.floor((c.totalSales || 0) / 100);
                      return (
                        <div className="flex items-center gap-1 font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/80 w-fit shadow-2xs">
                          <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span>{pts.toLocaleString()} pts</span>
                        </div>
                      );
                    })()}
                  </td>

                  {/* Financials */}
                  <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                    {settings.currencySymbol} {(c.totalSales || 0).toLocaleString()}
                  </td>

                  <td className="py-3.5 px-4 text-right text-emerald-600 font-bold">
                    {settings.currencySymbol} {(c.totalPaid || 0).toLocaleString()}
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <span
                      className={`font-extrabold ${
                        (c.totalDue || 0) > 0 ? 'text-red-600' : 'text-slate-400'
                      }`}
                    >
                      {settings.currencySymbol} {(c.totalDue || 0).toLocaleString()}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 px-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => setViewingCustomer(c)}
                        className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="View Full Profile & KYC Dossier"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleEditCustomer(c)}
                        className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                        title="Edit Customer"
                      >
                        <Edit className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleDeleteCustomer(c.id, c.name)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Customer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    <Users className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                    <p className="font-semibold text-slate-600">No customers found</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Try adjusting your search criteria or add a new customer
                    </p>
                    <button
                      onClick={handleOpenCreate}
                      className="mt-3 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Customer
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Internal Modals */}
      <CreateCustomerModal
        isOpen={isCreateOpen}
        onClose={() => {
          setIsCreateOpen(false);
          setEditingCustomer(null);
        }}
        customerToEdit={editingCustomer}
        onCustomerCreated={() => {
          setRefreshKey(prev => prev + 1);
        }}
      />

      <CustomerProfileModal
        isOpen={!!viewingCustomer}
        customer={viewingCustomer}
        onClose={() => setViewingCustomer(null)}
        onEdit={(cust) => {
          handleEditCustomer(cust);
        }}
      />
    </div>
  );
};
