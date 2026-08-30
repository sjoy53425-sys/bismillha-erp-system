import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Shield,
  Check,
  Sparkles,
  LayoutDashboard,
  ShoppingCart,
  Truck,
  Package,
  Boxes,
  Landmark,
  Users,
  BarChart3,
  Settings,
  Database,
  UserCheck,
  CheckCircle2,
  Sliders,
  AlertCircle
} from 'lucide-react';
import { RoleDefinition, ModulePermissions, RoleStatus } from '../../../types';
import { ERPStore } from '../../../db/dataStore';

interface RoleEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  role: RoleDefinition | null;
  onSaveSuccess: (roleName: string) => void;
}

const MODULE_DEFINITIONS: Array<{
  key: keyof ModulePermissions;
  label: string;
  bnLabel: string;
  description: string;
  icon: any;
}> = [
  {
    key: 'dashboard',
    label: 'Dashboard & Executive KPI',
    bnLabel: 'ড্যাশবোর্ড ও লাইভ পরিসংখ্যান',
    description: 'Real-time sales KPI, daily cashflow stats, analytics cards',
    icon: LayoutDashboard
  },
  {
    key: 'sales',
    label: 'POS Invoicing & Customer Sales',
    bnLabel: 'পস সেলস ও ইনভয়েস বিলিং',
    description: 'Cash sale, due sales, EMI installments, return notes & quotations',
    icon: ShoppingCart
  },
  {
    key: 'purchase',
    label: 'Vendor Purchases & Replenishment',
    bnLabel: 'সাপ্লায়ার ক্রয় ও স্টক এন্ট্রি',
    description: 'Purchase invoices, supplier bills, PO orders, batch receipts',
    icon: Truck
  },
  {
    key: 'products',
    label: 'Product Catalog & Pricing',
    bnLabel: 'প্রোডাক্ট ক্যাটালগ ও মূল্যতালিকা',
    description: 'Manage items, barcodes, models, wholesale & retail pricing',
    icon: Package
  },
  {
    key: 'inventory',
    label: 'Warehouse & IMEI Stock Control',
    bnLabel: 'গুদাম ও আইএমইআই স্টক কন্ট্রোল',
    description: 'Stock in/out, IMEI track, godown transfers, stock adjustments',
    icon: Boxes
  },
  {
    key: 'accounting',
    label: 'Accounts, Expenses & Ledger',
    bnLabel: 'অ্যাকাউন্টিং, খরচ ও খতিয়ান',
    description: 'Cash/Bank accounts, journal entries, expense vouchers, P&L',
    icon: Landmark
  },
  {
    key: 'crm',
    label: 'CRM, Leads & Customers',
    bnLabel: 'সিআরএম, কাস্টমার ও লিডস',
    description: 'Customer profiles, KYC documents, credit limits & followup pipelines',
    icon: Users
  },
  {
    key: 'reports',
    label: 'Financial & Business Reports',
    bnLabel: 'রিপোর্টস ও অ্যানালিটিক্স',
    description: 'Profit/Loss, Day book, Sales report, Tax summary & IMEI history',
    icon: BarChart3
  },
  {
    key: 'settings',
    label: 'Company Settings & System Config',
    bnLabel: 'কোম্পানি সেটিংস ও সিস্টেম কনফিগ',
    description: 'Store profiles, invoice prints, VAT numbers & SMS gateways',
    icon: Settings
  },
  {
    key: 'backups',
    label: 'Data Backups & Cloud Sync',
    bnLabel: 'ডাটা ব্যাকআপ ও ক্লাউড সিঙ্ক',
    description: 'JSON export, AES-256 cloud snapshots, system restore',
    icon: Database
  },
  {
    key: 'userManagement',
    label: 'Staff Users & Role Administration',
    bnLabel: 'স্টাফ ও রোল ব্যবস্থাপনা',
    description: 'Create staff accounts, assign roles, define permissions & access logs',
    icon: UserCheck
  }
];

const PRESET_TEMPLATES: Array<{
  name: string;
  description: string;
  color: string;
  permissions: ModulePermissions;
}> = [
  {
    name: 'Full Administrator',
    description: 'All 11 modules enabled',
    color: 'blue',
    permissions: {
      dashboard: true,
      sales: true,
      purchase: true,
      products: true,
      inventory: true,
      accounting: true,
      crm: true,
      reports: true,
      settings: true,
      backups: true,
      userManagement: true
    }
  },
  {
    name: 'Sales & POS Team',
    description: 'Sales, POS, Catalog, CRM',
    color: 'emerald',
    permissions: {
      dashboard: true,
      sales: true,
      purchase: false,
      products: true,
      inventory: true,
      accounting: false,
      crm: true,
      reports: false,
      settings: false,
      backups: false,
      userManagement: false
    }
  },
  {
    name: 'Accounts & Finance',
    description: 'Ledger, Expenses, Purchases, Reports',
    color: 'amber',
    permissions: {
      dashboard: true,
      sales: true,
      purchase: true,
      products: true,
      inventory: false,
      accounting: true,
      crm: false,
      reports: true,
      settings: false,
      backups: false,
      userManagement: false
    }
  },
  {
    name: 'Warehouse In-charge',
    description: 'Inventory, Stock Transfer, Products',
    color: 'cyan',
    permissions: {
      dashboard: true,
      sales: false,
      purchase: true,
      products: true,
      inventory: true,
      accounting: false,
      crm: false,
      reports: true,
      settings: false,
      backups: false,
      userManagement: false
    }
  },
  {
    name: 'Auditor (Read-Only)',
    description: 'Reports, Products, Ledger inspection',
    color: 'slate',
    permissions: {
      dashboard: true,
      sales: false,
      purchase: false,
      products: true,
      inventory: true,
      accounting: true,
      crm: false,
      reports: true,
      settings: false,
      backups: false,
      userManagement: false
    }
  }
];

const COLOR_OPTIONS = [
  { id: 'purple', label: 'Purple', bgClass: 'bg-purple-100 text-purple-700 border-purple-300' },
  { id: 'blue', label: 'Blue', bgClass: 'bg-blue-100 text-blue-700 border-blue-300' },
  { id: 'indigo', label: 'Indigo', bgClass: 'bg-indigo-100 text-indigo-700 border-indigo-300' },
  { id: 'emerald', label: 'Emerald', bgClass: 'bg-emerald-100 text-emerald-700 border-emerald-300' },
  { id: 'amber', label: 'Amber', bgClass: 'bg-amber-100 text-amber-700 border-amber-300' },
  { id: 'cyan', label: 'Cyan', bgClass: 'bg-cyan-100 text-cyan-700 border-cyan-300' },
  { id: 'rose', label: 'Rose', bgClass: 'bg-rose-100 text-rose-700 border-rose-300' },
  { id: 'slate', label: 'Slate', bgClass: 'bg-slate-100 text-slate-700 border-slate-300' },
  { id: 'teal', label: 'Teal', bgClass: 'bg-teal-100 text-teal-700 border-teal-300' }
];

export const RoleEditModal: React.FC<RoleEditModalProps> = ({
  isOpen,
  onClose,
  role,
  onSaveSuccess
}) => {
  const [formData, setFormData] = useState<{
    name: string;
    description: string;
    status: RoleStatus;
    color: string;
    permissions: ModulePermissions;
  }>({
    name: '',
    description: '',
    status: 'Active',
    color: 'blue',
    permissions: {
      dashboard: true,
      sales: true,
      purchase: false,
      products: true,
      inventory: true,
      accounting: false,
      crm: true,
      reports: false,
      settings: false,
      backups: false,
      userManagement: false
    }
  });

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (role) {
      setFormData({
        name: role.name,
        description: role.description || '',
        status: role.status || 'Active',
        color: role.color || 'blue',
        permissions: { ...role.permissions }
      });
    } else {
      setFormData({
        name: '',
        description: '',
        status: 'Active',
        color: 'indigo',
        permissions: {
          dashboard: true,
          sales: true,
          purchase: false,
          products: true,
          inventory: true,
          accounting: false,
          crm: true,
          reports: false,
          settings: false,
          backups: false,
          userManagement: false
        }
      });
    }
    setErrorMessage(null);
  }, [role, isOpen]);

  if (!isOpen) return null;

  const togglePermission = (key: keyof ModulePermissions) => {
    setFormData((prev) => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [key]: !prev.permissions[key]
      }
    }));
  };

  const handleSelectAll = (enable: boolean) => {
    const updated = {} as ModulePermissions;
    MODULE_DEFINITIONS.forEach((mod) => {
      updated[mod.key] = enable;
    });
    setFormData((prev) => ({ ...prev, permissions: updated }));
  };

  const applyTemplate = (template: typeof PRESET_TEMPLATES[0]) => {
    setFormData((prev) => ({
      ...prev,
      color: template.color,
      permissions: { ...template.permissions }
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formData.name.trim();
    if (!cleanName) {
      setErrorMessage('Please enter a role name.');
      return;
    }

    try {
      if (role) {
        ERPStore.updateRole(role.id, {
          name: cleanName,
          description: formData.description.trim(),
          status: formData.status,
          color: formData.color,
          permissions: formData.permissions
        });
        onSaveSuccess(cleanName);
      } else {
        ERPStore.addRole({
          name: cleanName,
          description: formData.description.trim(),
          status: formData.status,
          color: formData.color,
          permissions: formData.permissions,
          isSystemRole: false
        });
        onSaveSuccess(cleanName);
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save role');
    }
  };

  const activeCount = Object.values(formData.permissions).filter(Boolean).length;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full my-8 overflow-hidden flex flex-col max-h-[90vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-white/10 text-white border border-white/15">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold">
                  {role ? `Edit Role: ${role.name}` : 'Create New System Role'}
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Define custom access levels, role branding, and module permissions matrix
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form Body */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
            {errorMessage && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm flex items-center gap-2.5">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Basic Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Role Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Service Center Executive"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  disabled={role?.isSystemRole && role.name === 'Super Admin'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm font-medium text-slate-900 disabled:bg-slate-100 disabled:text-slate-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as RoleStatus })}
                  disabled={role?.isSystemRole && role.name === 'Super Admin'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm font-medium text-slate-900 disabled:bg-slate-100"
                >
                  <option value="Active">Active (সক্রিয়)</option>
                  <option value="Inactive">Inactive / Suspended (নিষ্ক্রিয়)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Description & Purpose
                </label>
                <input
                  type="text"
                  placeholder="e.g. Handles POS invoicing, daily cash deposits, customer CRM lookups"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm text-slate-800"
                />
              </div>

              {/* Color Theme */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Role Badge Color Theme
                </label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_OPTIONS.map((c) => {
                    const isSelected = formData.color === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, color: c.id })}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 ${
                          isSelected
                            ? `${c.bgClass} ring-2 ring-blue-600 ring-offset-1`
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span className={`w-2.5 h-2.5 rounded-full ${c.bgClass.split(' ')[0]}`} />
                        {c.label}
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Permission Presets */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Quick Permission Presets</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectAll(true)}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    Grant All (11)
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => handleSelectAll(false)}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-700"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                {PRESET_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.name}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className="p-2.5 bg-white rounded-xl border border-slate-200 text-left hover:border-blue-300 hover:shadow-xs transition-all text-xs group"
                  >
                    <div className="font-bold text-slate-800 group-hover:text-blue-600 truncate">
                      {tpl.name}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      {tpl.description}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Granular Module Matrix */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-blue-600" />
                  Module Access Matrix ({activeCount}/11 Enabled)
                </label>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  {activeCount === 11 ? 'Full Authority' : `${activeCount} Modules Active`}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MODULE_DEFINITIONS.map((mod) => {
                  const Icon = mod.icon;
                  const isEnabled = Boolean(formData.permissions[mod.key]);
                  return (
                    <button
                      key={mod.key}
                      type="button"
                      onClick={() => togglePermission(mod.key)}
                      className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all ${
                        isEnabled
                          ? 'bg-blue-50/70 border-blue-200 shadow-xs'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div
                        className={`p-2 rounded-lg mt-0.5 flex-shrink-0 ${
                          isEnabled
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-sm font-bold truncate ${
                              isEnabled ? 'text-blue-900' : 'text-slate-700'
                            }`}
                          >
                            {mod.label}
                          </span>
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center border text-[10px] font-bold ${
                              isEnabled
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-slate-100 text-slate-300 border-slate-300'
                            }`}
                          >
                            {isEnabled ? '✓' : ''}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                          {mod.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </form>

          {/* Footer */}
          <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
            <div className="text-xs text-slate-500 font-medium">
              {role?.isSystemRole ? (
                <span className="text-amber-700 flex items-center gap-1 font-semibold">
                  <Shield className="w-3.5 h-3.5" /> Predefined System Core Role
                </span>
              ) : (
                'Custom Organization Role'
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-medium hover:bg-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-sm font-bold shadow-md shadow-blue-600/20 flex items-center gap-2 transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                {role ? 'Save Changes' : 'Create Role'}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
