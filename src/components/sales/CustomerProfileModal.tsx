import React, { useState } from 'react';
import {
  X,
  User,
  Phone,
  Mail,
  MapPin,
  Building,
  CreditCard,
  FileText,
  ShieldCheck,
  Calendar,
  Tag,
  ExternalLink,
  MessageSquare,
  Printer,
  Edit,
  Download,
  Eye,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Clock,
  Landmark,
  FileBadge,
  UserCheck,
  Sparkles
} from 'lucide-react';
import { Customer, CustomerDocument } from '../../types';
import { ERPStore } from '../../db/dataStore';
import { printCustomerProfile } from '../../utils/printUtility';

interface CustomerProfileModalProps {
  isOpen: boolean;
  customer: Customer | null;
  onClose: () => void;
  onEdit: (customer: Customer) => void;
}

export const CustomerProfileModal: React.FC<CustomerProfileModalProps> = ({
  isOpen,
  customer,
  onClose,
  onEdit
}) => {
  const [activeTab, setActiveTab] = useState<
    'overview' | 'documents' | 'financial' | 'guarantors' | 'invoices' | 'crm'
  >('overview');
  const [previewDoc, setPreviewDoc] = useState<CustomerDocument | null>(null);
  const [showAddDocModal, setShowAddDocModal] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocType, setNewDocType] = useState<CustomerDocument['type']>('NID Front');
  const [newDocNotes, setNewDocNotes] = useState('');
  const [newDocFile, setNewDocFile] = useState<{ name: string; size: string; dataUrl: string } | null>(null);

  if (!isOpen || !customer) return null;

  const settings = ERPStore.getSettings();
  const allInvoices = ERPStore.getSaleInvoices();
  const customerInvoices = allInvoices.filter(
    inv =>
      inv.customerId === customer.id ||
      inv.customerId === customer.customerId ||
      inv.customerName.toLowerCase() === customer.name.toLowerCase()
  );

  const creditUsedPct = customer.creditLimit > 0
    ? Math.min(100, Math.round(((customer.totalDue || 0) / customer.creditLimit) * 100))
    : 0;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const sizeKb = Math.round(file.size / 1024);
      const sizeStr = sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;
      setNewDocFile({
        name: file.name,
        size: sizeStr,
        dataUrl: reader.result as string
      });
      if (!newDocTitle) {
        setNewDocTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocTitle.trim()) {
      alert('Please enter a document title.');
      return;
    }

    ERPStore.addCustomerDocument(customer.id, {
      title: newDocTitle,
      type: newDocType,
      fileName: newDocFile?.name || `${newDocTitle.replace(/\s+/g, '_')}.pdf`,
      fileSize: newDocFile?.size || '1.1 MB',
      fileUrl: newDocFile?.dataUrl || undefined,
      notes: newDocNotes || undefined
    });

    // Reset form
    setNewDocTitle('');
    setNewDocNotes('');
    setNewDocFile(null);
    setShowAddDocModal(false);
  };

  const handleDeleteDocument = async (docId: string) => {
    if (confirm('Are you sure you want to remove this document attachment?')) {
      ERPStore.deleteCustomerDocument(customer.id, docId);
    }
  };

  const handlePrint = async () => {
    printCustomerProfile(customer, settings, customerInvoices);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-150">
        {/* Header Bar */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center font-bold text-lg shadow-inner">
              {customer.avatarUrl ? (
                <img
                  src={customer.avatarUrl}
                  alt={customer.name}
                  className="w-full h-full object-cover rounded-xl"
                />
              ) : (
                customer.name.charAt(0).toUpperCase()
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-base text-white">{customer.name}</h3>
                <span className="px-2 py-0.5 bg-blue-500/20 border border-blue-400/30 text-blue-300 rounded-md text-[10px] font-mono font-bold">
                  {customer.customerId}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                    customer.customerGroup === 'VIP'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : customer.customerGroup === 'Wholesale'
                      ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                      : customer.customerGroup === 'Corporate'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {customer.customerGroup || 'Retail Customer'}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                    customer.status === 'Inactive'
                      ? 'bg-amber-500/20 text-amber-300'
                      : customer.status === 'Blocked'
                      ? 'bg-red-500/20 text-red-300'
                      : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  {customer.status || 'Active'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {customer.company ? `${customer.company} • ` : ''}
                {customer.designation || 'Client Profile & KYC Dossier'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onEdit(customer)}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border border-slate-700"
              title="Edit Customer"
            >
              <Edit className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden sm:inline">Edit Details</span>
            </button>

            <button
              onClick={handlePrint}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg transition-colors border border-slate-700"
              title="Print Customer Profile"
            >
              <Printer className="w-4 h-4" />
            </button>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Quick Communication & Status Banner */}
        <div className="bg-slate-800/90 px-6 py-2.5 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 shrink-0">
          <div className="flex items-center gap-4 flex-wrap">
            <a
              href={`tel:${customer.phone}`}
              className="flex items-center gap-1.5 text-blue-300 hover:text-blue-200 font-medium"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{customer.phone}</span>
            </a>

            {customer.whatsapp && (
              <a
                href={`https://wa.me/${customer.whatsapp.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 font-medium"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            )}

            {customer.email && (
              <a
                href={`mailto:${customer.email}`}
                className="flex items-center gap-1.5 text-slate-300 hover:text-white"
              >
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>{customer.email}</span>
              </a>
            )}
          </div>

          <div className="text-[11px] text-slate-400">
            Registered on:{' '}
            <span className="text-slate-200 font-semibold">{customer.createdAt}</span>
          </div>
        </div>

        {/* Financial KPI Banner */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-3 grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-2xs">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">
              Total Invoiced Sales
            </span>
            <span className="text-sm font-extrabold text-slate-900">
              {settings.currencySymbol} {(customer.totalSales || 0).toLocaleString()}
            </span>
          </div>

          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-2xs">
            <span className="text-[10px] font-bold uppercase text-emerald-600 block">
              Total Paid Amount
            </span>
            <span className="text-sm font-extrabold text-emerald-700">
              {settings.currencySymbol} {(customer.totalPaid || 0).toLocaleString()}
            </span>
          </div>

          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-2xs">
            <span className="text-[10px] font-bold uppercase text-red-600 block">
              Current Outstanding Due
            </span>
            <span
              className={`text-sm font-extrabold ${
                (customer.totalDue || 0) > 0 ? 'text-red-600' : 'text-slate-700'
              }`}
            >
              {settings.currencySymbol} {(customer.totalDue || 0).toLocaleString()}
            </span>
          </div>

          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 mb-1">
              <span>Credit Limit</span>
              <span>{creditUsedPct}% Used</span>
            </div>
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  creditUsedPct > 85
                    ? 'bg-red-500'
                    : creditUsedPct > 50
                    ? 'bg-amber-500'
                    : 'bg-blue-600'
                }`}
                style={{ width: `${creditUsedPct}%` }}
              />
            </div>
            <span className="text-[11px] font-bold text-slate-700 block mt-1">
              Max: {settings.currencySymbol} {(customer.creditLimit || 0).toLocaleString()}
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-6 border-b border-slate-200 bg-white overflow-x-auto shrink-0">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'overview'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            General & Address
          </button>

          <button
            onClick={() => setActiveTab('documents')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'documents'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            KYC & Documents ({customer.documents?.length || 0})
          </button>

          <button
            onClick={() => setActiveTab('financial')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'financial'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            Financial & Tax
          </button>

          <button
            onClick={() => setActiveTab('guarantors')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'guarantors'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Guarantors & References
          </button>

          <button
            onClick={() => setActiveTab('invoices')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'invoices'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Sales History ({customerInvoices.length})
          </button>

          <button
            onClick={() => setActiveTab('crm')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'crm'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            CRM & Notes
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="p-6 overflow-y-auto grow space-y-6 text-xs text-slate-700">
          {/* TAB 1: OVERVIEW & ADDRESS */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Contact Information Card */}
                <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                  <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-xs uppercase tracking-wider">
                    <Phone className="w-4 h-4 text-blue-600" />
                    Contact Details
                  </h4>
                  <dl className="space-y-2.5">
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <dt className="text-slate-500 font-medium">Primary Mobile:</dt>
                      <dd className="font-bold text-slate-900">{customer.phone}</dd>
                    </div>
                    {customer.alternativePhone && (
                      <div className="flex justify-between py-1 border-b border-slate-200/60">
                        <dt className="text-slate-500 font-medium">Alternative Mobile:</dt>
                        <dd className="font-semibold text-slate-800">{customer.alternativePhone}</dd>
                      </div>
                    )}
                    {customer.whatsapp && (
                      <div className="flex justify-between py-1 border-b border-slate-200/60">
                        <dt className="text-slate-500 font-medium">WhatsApp Number:</dt>
                        <dd className="font-semibold text-emerald-700">{customer.whatsapp}</dd>
                      </div>
                    )}
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <dt className="text-slate-500 font-medium">Email Address:</dt>
                      <dd className="font-semibold text-slate-800">{customer.email || 'Not Provided'}</dd>
                    </div>
                    {customer.company && (
                      <div className="flex justify-between py-1 border-b border-slate-200/60">
                        <dt className="text-slate-500 font-medium">Organization / Shop:</dt>
                        <dd className="font-bold text-slate-900">{customer.company}</dd>
                      </div>
                    )}
                    {customer.designation && (
                      <div className="flex justify-between py-1">
                        <dt className="text-slate-500 font-medium">Designation / Title:</dt>
                        <dd className="font-semibold text-slate-800">{customer.designation}</dd>
                      </div>
                    )}
                  </dl>
                </div>

                {/* Billing Address Card */}
                <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                  <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-xs uppercase tracking-wider">
                    <MapPin className="w-4 h-4 text-emerald-600" />
                    Billing & Physical Address
                  </h4>
                  <dl className="space-y-2.5">
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <dt className="text-slate-500 font-medium">Street / Area:</dt>
                      <dd className="font-semibold text-slate-900 text-right">{customer.address || 'N/A'}</dd>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <dt className="text-slate-500 font-medium">City / District:</dt>
                      <dd className="font-semibold text-slate-800">{customer.city || 'Dhaka'}</dd>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <dt className="text-slate-500 font-medium">Division / State:</dt>
                      <dd className="font-semibold text-slate-800">{customer.division || 'Dhaka'}</dd>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <dt className="text-slate-500 font-medium">Postal / ZIP Code:</dt>
                      <dd className="font-mono font-semibold text-slate-800">{customer.postalCode || 'N/A'}</dd>
                    </div>
                    <div className="flex justify-between py-1">
                      <dt className="text-slate-500 font-medium">Country:</dt>
                      <dd className="font-semibold text-slate-800">{customer.country || 'Bangladesh'}</dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Loyalty Points & Rewards Program Card */}
              {(() => {
                const points = customer.loyaltyPoints ?? Math.floor((customer.totalSales || 0) / 100);
                const tier = points >= 5000 ? 'Platinum Member' : points >= 2000 ? 'Gold VIP Member' : points >= 500 ? 'Silver Member' : 'Bronze Member';
                const tierColor = points >= 5000 ? 'bg-purple-100 text-purple-800 border-purple-200' : points >= 2000 ? 'bg-amber-100 text-amber-800 border-amber-200' : points >= 500 ? 'bg-blue-100 text-blue-800 border-blue-200' : 'bg-slate-100 text-slate-700 border-slate-200';
                const nextTierGoal = points < 500 ? 500 : points < 2000 ? 2000 : points < 5000 ? 5000 : 10000;
                const progressPct = Math.min(100, Math.round((points / nextTierGoal) * 100));

                return (
                  <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 rounded-2xl shadow-md border border-slate-800 relative overflow-hidden">
                    <div className="absolute right-3 -bottom-6 text-slate-800/40 pointer-events-none">
                      <Sparkles className="w-36 h-36" />
                    </div>
                    <div className="relative z-10">
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                        <div className="flex items-center gap-2.5">
                          <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-400/30">
                            <Sparkles className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="font-bold text-sm text-white flex items-center gap-2">
                              Loyalty Points & Rewards Program
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide border ${tierColor}`}>
                                {tier}
                              </span>
                            </h4>
                            <p className="text-[11px] text-slate-300">
                              Automatically earned based on total invoice sales (1 point per {settings.currencySymbol}100 spent)
                            </p>
                          </div>
                        </div>
                        <div className="bg-white/10 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/10 text-right">
                          <span className="text-[10px] font-bold uppercase text-slate-300 block">Total Points Balance</span>
                          <span className="text-xl font-black text-amber-300 font-mono">
                            {points.toLocaleString()} <span className="text-xs font-normal text-white">pts</span>
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-slate-800">
                        <div className="flex justify-between text-[11px] text-slate-300 font-medium">
                          <span>Next Tier Milestone: {nextTierGoal.toLocaleString()} Points</span>
                          <span>{progressPct}% Completed</span>
                        </div>
                        <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden border border-slate-700">
                          <div className="bg-gradient-to-r from-amber-500 to-yellow-400 h-full rounded-full transition-all" style={{ width: `${progressPct}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Shipping Address if distinct */}
              {customer.shippingAddress && (
                <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-100">
                  <h4 className="font-bold text-blue-900 mb-1 flex items-center gap-2 text-xs">
                    <MapPin className="w-4 h-4 text-blue-600" />
                    Separate Delivery / Shipping Destination
                  </h4>
                  <p className="text-slate-700 font-medium mt-1">{customer.shippingAddress}</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: KYC & DOCUMENTS */}
          {activeTab === 'documents' && (
            <div className="space-y-5">
              {/* KYC Identification Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                    National ID (NID) Number
                  </span>
                  <div className="flex items-center gap-2">
                    <FileBadge className="w-4 h-4 text-blue-600" />
                    <span className="font-mono font-bold text-slate-900 text-xs">
                      {customer.nidNumber || 'Not Registered'}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                    Trade License Number
                  </span>
                  <div className="flex items-center gap-2">
                    <Building className="w-4 h-4 text-purple-600" />
                    <span className="font-mono font-bold text-slate-900 text-xs">
                      {customer.tradeLicenseNumber || 'N/A (Individual)'}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                    Tax / VAT / BIN Number
                  </span>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span className="font-mono font-bold text-slate-900 text-xs">
                      {customer.binTaxNumber || 'Not Provided'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Upload Document Button */}
              <div className="flex items-center justify-between pt-2">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" />
                  Attached KYC & Verification Documents
                </h4>
                <button
                  onClick={() => setShowAddDocModal(true)}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> Attach Document
                </button>
              </div>

              {/* Document Cards List */}
              {customer.documents && customer.documents.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {customer.documents.map(doc => (
                    <div
                      key={doc.id}
                      className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div>
                            <h5 className="font-bold text-slate-900 text-xs line-clamp-1">
                              {doc.title}
                            </h5>
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md text-[10px] font-semibold inline-block mt-0.5">
                              {doc.type}
                            </span>
                            <p className="text-[11px] text-slate-400 font-mono mt-1">
                              {doc.fileName} {doc.fileSize ? `• ${doc.fileSize}` : ''}
                            </p>
                            {doc.notes && (
                              <p className="text-[11px] text-slate-500 mt-1 italic">
                                "{doc.notes}"
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          onClick={() => handleDeleteDocument(doc.id)}
                          className="p-1 text-slate-300 hover:text-red-600 transition-colors"
                          title="Delete Document"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Uploaded: {doc.uploadedAt}</span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setPreviewDoc(doc)}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5 text-blue-600" /> Preview
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
                  <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-slate-600 font-semibold text-xs">No documents attached yet</p>
                  <p className="text-slate-400 text-[11px] mt-0.5">
                    Attach NID cards, trade licenses, cheque copies, or customer warranty contracts
                  </p>
                  <button
                    onClick={() => setShowAddDocModal(true)}
                    className="mt-3 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" /> Upload Document Now
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: FINANCIAL & TAX */}
          {activeTab === 'financial' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Credit & Terms Card */}
                <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                  <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-xs uppercase tracking-wider">
                    <CreditCard className="w-4 h-4 text-blue-600" />
                    Credit & Payment Terms
                  </h4>
                  <dl className="space-y-2.5">
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <dt className="text-slate-500 font-medium">Approved Credit Limit:</dt>
                      <dd className="font-bold text-slate-900">
                        {settings.currencySymbol} {(customer.creditLimit || 0).toLocaleString()}
                      </dd>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <dt className="text-slate-500 font-medium">Standard Payment Terms:</dt>
                      <dd className="font-bold text-blue-700">
                        {customer.paymentTerms || 'Immediate Payment'}
                      </dd>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <dt className="text-slate-500 font-medium">Default Discount Rate:</dt>
                      <dd className="font-bold text-emerald-700">
                        {customer.defaultDiscount || 0}%
                      </dd>
                    </div>
                    <div className="flex justify-between py-1">
                      <dt className="text-slate-500 font-medium">Opening Balance (Ledger):</dt>
                      <dd className="font-bold text-slate-800">
                        {settings.currencySymbol} {(customer.openingBalance || 0).toLocaleString()} (
                        {customer.openingBalanceType || 'Receivable (Due)'})
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Bank Account Details */}
                <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                  <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-xs uppercase tracking-wider">
                    <Landmark className="w-4 h-4 text-purple-600" />
                    Settlement Bank Information
                  </h4>
                  <dl className="space-y-2.5">
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <dt className="text-slate-500 font-medium">Bank Name:</dt>
                      <dd className="font-bold text-slate-900">{customer.bankName || 'N/A'}</dd>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <dt className="text-slate-500 font-medium">Account Number:</dt>
                      <dd className="font-mono font-bold text-slate-900">
                        {customer.bankAccountNo || 'N/A'}
                      </dd>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <dt className="text-slate-500 font-medium">Branch Location:</dt>
                      <dd className="font-semibold text-slate-800">{customer.bankBranch || 'N/A'}</dd>
                    </div>
                    <div className="flex justify-between py-1">
                      <dt className="text-slate-500 font-medium">Tax / BIN No:</dt>
                      <dd className="font-mono font-semibold text-slate-800">
                        {customer.binTaxNumber || 'N/A'}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: GUARANTORS & REFERENCES */}
          {activeTab === 'guarantors' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Guarantor 1 */}
                <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200">
                  <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-xs uppercase tracking-wider">
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                    Primary Guarantor / Reference 1
                  </h4>
                  {customer.guarantor1?.name ? (
                    <dl className="space-y-2.5">
                      <div className="flex justify-between py-1 border-b border-slate-200/60">
                        <dt className="text-slate-500 font-medium">Guarantor Name:</dt>
                        <dd className="font-bold text-slate-900">{customer.guarantor1.name}</dd>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200/60">
                        <dt className="text-slate-500 font-medium">Relation to Customer:</dt>
                        <dd className="font-semibold text-slate-800">
                          {customer.guarantor1.relation || 'N/A'}
                        </dd>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200/60">
                        <dt className="text-slate-500 font-medium">Mobile Phone:</dt>
                        <dd className="font-bold text-blue-600">{customer.guarantor1.phone}</dd>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200/60">
                        <dt className="text-slate-500 font-medium">Guarantor NID:</dt>
                        <dd className="font-mono font-semibold text-slate-800">
                          {customer.guarantor1.nid || 'N/A'}
                        </dd>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200/60">
                        <dt className="text-slate-500 font-medium">Occupation:</dt>
                        <dd className="font-semibold text-slate-800">
                          {customer.guarantor1.occupation || 'N/A'}
                        </dd>
                      </div>
                      <div className="flex justify-between py-1">
                        <dt className="text-slate-500 font-medium">Address:</dt>
                        <dd className="font-medium text-slate-800 text-right">
                          {customer.guarantor1.address || 'N/A'}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <div className="p-6 text-center text-slate-400">
                      <p>No primary guarantor registered.</p>
                    </div>
                  )}
                </div>

                {/* Guarantor 2 */}
                <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200">
                  <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-xs uppercase tracking-wider">
                    <UserCheck className="w-4 h-4 text-purple-600" />
                    Secondary Guarantor / Reference 2
                  </h4>
                  {customer.guarantor2?.name ? (
                    <dl className="space-y-2.5">
                      <div className="flex justify-between py-1 border-b border-slate-200/60">
                        <dt className="text-slate-500 font-medium">Guarantor Name:</dt>
                        <dd className="font-bold text-slate-900">{customer.guarantor2.name}</dd>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200/60">
                        <dt className="text-slate-500 font-medium">Relation to Customer:</dt>
                        <dd className="font-semibold text-slate-800">
                          {customer.guarantor2.relation || 'N/A'}
                        </dd>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200/60">
                        <dt className="text-slate-500 font-medium">Mobile Phone:</dt>
                        <dd className="font-bold text-blue-600">{customer.guarantor2.phone}</dd>
                      </div>
                      <div className="flex justify-between py-1">
                        <dt className="text-slate-500 font-medium">Address:</dt>
                        <dd className="font-medium text-slate-800 text-right">
                          {customer.guarantor2.address || 'N/A'}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <div className="p-6 text-center text-slate-400">
                      <p>No secondary guarantor registered.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: SALES & INVOICE HISTORY */}
          {activeTab === 'invoices' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  Transaction Invoices ({customerInvoices.length})
                </h4>
              </div>

              {customerInvoices.length > 0 ? (
                <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200">
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Invoice No</th>
                        <th className="py-2.5 px-3 text-right">Grand Total</th>
                        <th className="py-2.5 px-3 text-right">Paid</th>
                        <th className="py-2.5 px-3 text-right">Due</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {customerInvoices.map(inv => (
                        <tr key={inv.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 text-slate-600">{inv.date}</td>
                          <td className="py-2.5 px-3 font-bold text-blue-600 font-mono">
                            {inv.invoiceNumber}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                            {settings.currencySymbol} {inv.grandTotal.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-emerald-600">
                            {settings.currencySymbol} {inv.paidAmount.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-red-600">
                            {settings.currencySymbol} {inv.dueAmount.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                inv.paymentStatus === 'Paid'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : inv.paymentStatus === 'Partial'
                                  ? 'bg-amber-100 text-amber-700'
                                  : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {inv.paymentStatus}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 text-slate-400">
                  <p>No invoices recorded for this customer yet.</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 6: CRM, DATES & NOTES */}
          {activeTab === 'crm' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                  <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-xs uppercase tracking-wider">
                    <Calendar className="w-4 h-4 text-purple-600" />
                    Important Dates & CRM
                  </h4>
                  <dl className="space-y-2.5">
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <dt className="text-slate-500 font-medium">Date of Birth:</dt>
                      <dd className="font-semibold text-slate-900">
                        {customer.dateOfBirth || 'Not Specified'}
                      </dd>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <dt className="text-slate-500 font-medium">Anniversary Date:</dt>
                      <dd className="font-semibold text-slate-900">
                        {customer.anniversaryDate || 'Not Specified'}
                      </dd>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <dt className="text-slate-500 font-medium">Acquisition Channel / Source:</dt>
                      <dd className="font-semibold text-blue-700">
                        {customer.source || 'Walk-in Retail'}
                      </dd>
                    </div>
                    <div className="flex justify-between py-1">
                      <dt className="text-slate-500 font-medium">Assigned Sales Executive:</dt>
                      <dd className="font-bold text-slate-900">
                        {customer.assignedSalesperson || 'Store Manager'}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                  <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2 text-xs uppercase tracking-wider">
                    <Tag className="w-4 h-4 text-blue-600" />
                    Customer Tags & Classifications
                  </h4>
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {customer.tags && customer.tags.length > 0 ? (
                      customer.tags.map((tg, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 bg-blue-100/80 text-blue-800 rounded-lg font-semibold text-[11px]"
                        >
                          #{tg}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-400 italic">No tags assigned</span>
                    )}
                  </div>

                  <h4 className="font-bold text-slate-900 mb-1 text-xs uppercase tracking-wider pt-2 border-t border-slate-200">
                    Internal Notes & Preferences
                  </h4>
                  <p className="text-slate-700 font-medium bg-white p-2.5 rounded-lg border border-slate-200 mt-1 min-h-[60px]">
                    {customer.notes || 'No special internal instructions recorded.'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-100 border-t border-slate-200 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-slate-400 font-mono">
            System ID: {customer.id}
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold text-xs shadow-xs"
          >
            Close Dossier
          </button>
        </div>
      </div>

      {/* DOCUMENT PREVIEW MODAL */}
      {previewDoc && (
        <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-400" />
                <div>
                  <h4 className="font-bold text-sm">{previewDoc.title}</h4>
                  <span className="text-[11px] text-slate-400">
                    {previewDoc.type} • {previewDoc.fileName}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setPreviewDoc(null)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 bg-slate-50 flex items-center justify-center min-h-[300px]">
              {previewDoc.fileUrl ? (
                <img
                  src={previewDoc.fileUrl}
                  alt={previewDoc.title}
                  className="max-h-[450px] max-w-full rounded-xl object-contain border border-slate-200 shadow-md"
                />
              ) : (
                <div className="text-center p-8 bg-white rounded-2xl border border-slate-200 max-w-md w-full shadow-xs">
                  <FileBadge className="w-16 h-16 text-blue-500 mx-auto mb-3 opacity-80" />
                  <h5 className="font-bold text-slate-800 text-sm mb-1">{previewDoc.fileName}</h5>
                  <p className="text-slate-500 text-xs mb-3">
                    Document securely archived in customer KYC vault.
                  </p>
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-lg text-slate-700 text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Verified & Sealed
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3 bg-white border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-500">Uploaded: {previewDoc.uploadedAt}</span>
              <button
                onClick={() => setPreviewDoc(null)}
                className="px-4 py-1.5 bg-slate-800 text-white rounded-lg font-bold"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD DOCUMENT MODAL */}
      {showAddDocModal && (
        <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h4 className="font-bold text-sm flex items-center gap-2">
                <Plus className="w-4 h-4 text-blue-400" />
                Attach Customer KYC Document
              </h4>
              <button
                onClick={() => setShowAddDocModal(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDocument} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Document Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. National Smart NID Card (Front)"
                  value={newDocTitle}
                  onChange={e => setNewDocTitle(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-medium"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Document Category / Type *
                </label>
                <select
                  value={newDocType}
                  onChange={e => setNewDocType(e.target.value as any)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl bg-white font-medium"
                >
                  <option value="NID Front">National ID Card (Front)</option>
                  <option value="NID Back">National ID Card (Back)</option>
                  <option value="Trade License">Trade License Certificate</option>
                  <option value="Passport">Passport Copy</option>
                  <option value="Driving License">Driving License</option>
                  <option value="Bank Cheque">Signed Bank Security Cheque</option>
                  <option value="Photo / Avatar">Customer Photo / Portrait</option>
                  <option value="Warranty / Contract Agreement">EMI / Warranty Agreement</option>
                  <option value="Tax / BIN Certificate">Tax / BIN Certificate</option>
                  <option value="Other Document">Other Supporting Document</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Upload File / Photo (Image or PDF)
                </label>
                <div className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-4 text-center cursor-pointer bg-slate-50 transition-colors">
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="customer-doc-upload"
                  />
                  <label htmlFor="customer-doc-upload" className="cursor-pointer block">
                    <Download className="w-6 h-6 text-slate-400 mx-auto mb-1 rotate-180" />
                    {newDocFile ? (
                      <div>
                        <p className="font-bold text-blue-600">{newDocFile.name}</p>
                        <p className="text-[11px] text-slate-400">{newDocFile.size}</p>
                      </div>
                    ) : (
                      <div>
                        <span className="font-bold text-blue-600 hover:underline">
                          Click to select file
                        </span>
                        <span className="text-slate-500"> or drag & drop</span>
                        <p className="text-[10px] text-slate-400 mt-0.5">JPG, PNG, PDF up to 10MB</p>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Verification Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Verified with original smart card on spot"
                  value={newDocNotes}
                  onChange={e => setNewDocNotes(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddDocModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md shadow-blue-500/20"
                >
                  Attach to Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
