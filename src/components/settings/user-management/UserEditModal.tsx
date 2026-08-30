import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  User,
  Shield,
  ShieldCheck,
  CheckCircle2,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  Building,
  Phone,
  Mail,
  Sliders,
  Sparkles,
  AlertCircle,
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
  UserCheck
} from 'lucide-react';
import { User as UserType, UserRole, UserStatus, ModulePermissions, RoleDefinition } from '../../../types';
import { ERPStore } from '../../../db/dataStore';

interface UserEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserType | null;
  availableRoles: RoleDefinition[];
  onSaveSuccess: (userName: string) => void;
  onOpenCreateRoleModal?: () => void;
}

const MODULES: Array<{
  key: keyof ModulePermissions;
  label: string;
  desc: string;
  icon: any;
}> = [
  { key: 'dashboard', label: 'Dashboard KPI', desc: 'Summary metrics & charts', icon: LayoutDashboard },
  { key: 'sales', label: 'Sales & POS Invoicing', desc: 'Invoices, POS billing, EMI, returns', icon: ShoppingCart },
  { key: 'purchase', label: 'Purchases & Suppliers', desc: 'Supplier bills, PO, batch stock-in', icon: Truck },
  { key: 'products', label: 'Product Catalog', desc: 'Items, barcode, pricing', icon: Package },
  { key: 'inventory', label: 'Inventory & Stock', desc: 'Godown transfers, IMEI logs', icon: Boxes },
  { key: 'accounting', label: 'Accounts & Expenses', desc: 'Cash/Bank, ledger journal, P&L', icon: Landmark },
  { key: 'crm', label: 'CRM & Customers', desc: 'Customer cards, KYC documents, leads', icon: Users },
  { key: 'reports', label: 'Reports & Analytics', desc: 'Financial day book, profit report', icon: BarChart3 },
  { key: 'settings', label: 'Store Settings', desc: 'Profile, print setup, SMS gateway', icon: Settings },
  { key: 'backups', label: 'Data Backups', desc: 'Encrypted snapshots, system restore', icon: Database },
  { key: 'userManagement', label: 'Staff & Roles Control', desc: 'Administer accounts & permissions', icon: UserCheck }
];

const DEFAULT_BRANCHES = [
  'Main Showroom (Multiplan Center)',
  'Elephant Road Central Warehouse',
  'Corporate Finance Office',
  'Dhanmondi Branch',
  'Gulshan Outlet',
  'Tejgaon Central Godown',
  'Uttara Hub'
];

export const UserEditModal: React.FC<UserEditModalProps> = ({
  isOpen,
  onClose,
  user,
  availableRoles,
  onSaveSuccess,
  onOpenCreateRoleModal
}) => {
  const [formData, setFormData] = useState<{
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    branch: string;
    status: UserStatus;
    avatar: string;
    pinCode: string;
    password: string;
    isAuthorizedAllFeatures: boolean;
    permissions: ModulePermissions;
    accessNotes: string;
  }>({
    name: '',
    email: '',
    phone: '',
    role: 'Sales Staff',
    branch: DEFAULT_BRANCHES[0],
    status: 'Active',
    avatar: '',
    pinCode: '',
    password: '',
    isAuthorizedAllFeatures: false,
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
    },
    accessNotes: ''
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        role: user.role,
        branch: user.branch || DEFAULT_BRANCHES[0],
        status: user.status || 'Active',
        avatar: user.avatar || '',
        pinCode: user.pinCode || '',
        password: user.password || '',
        isAuthorizedAllFeatures: Boolean(user.isAuthorizedAllFeatures),
        permissions: { ...user.permissions },
        accessNotes: user.accessNotes || ''
      });
    } else {
      // New user default
      const defaultRole = availableRoles.find((r) => r.name === 'Sales Staff') || availableRoles[0];
      setFormData({
        name: '',
        email: '',
        phone: '',
        role: (defaultRole?.name as UserRole) || 'Sales Staff',
        branch: DEFAULT_BRANCHES[0],
        status: 'Active',
        avatar: '',
        pinCode: Math.floor(1000 + Math.random() * 9000).toString(),
        password: 'pass' + Math.floor(100 + Math.random() * 900),
        isAuthorizedAllFeatures: false,
        permissions: defaultRole
          ? { ...defaultRole.permissions }
          : {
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
            },
        accessNotes: ''
      });
    }
    setErrorMessage(null);
  }, [user, isOpen, availableRoles]);

  if (!isOpen) return null;

  const handleRoleChange = (newRoleName: string) => {
    const matchedRole = availableRoles.find((r) => r.name === newRoleName);
    setFormData((prev) => {
      const isSuper = newRoleName === 'Super Admin';
      return {
        ...prev,
        role: newRoleName,
        isAuthorizedAllFeatures: isSuper ? true : prev.isAuthorizedAllFeatures,
        permissions: matchedRole
          ? { ...matchedRole.permissions }
          : prev.permissions
      };
    });
  };

  const togglePermission = (key: keyof ModulePermissions) => {
    if (formData.isAuthorizedAllFeatures) return;
    setFormData((prev) => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [key]: !prev.permissions[key]
      }
    }));
  };

  const handleToggleFullAuthorization = (authorized: boolean) => {
    if (authorized) {
      const allTrue = {} as ModulePermissions;
      MODULES.forEach((m) => {
        allTrue[m.key] = true;
      });
      setFormData((prev) => ({
        ...prev,
        isAuthorizedAllFeatures: true,
        permissions: allTrue
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        isAuthorizedAllFeatures: false
      }));
    }
  };

  const handleGrantAllModules = (enable: boolean) => {
    const updated = {} as ModulePermissions;
    MODULES.forEach((m) => {
      updated[m.key] = enable;
    });
    setFormData((prev) => ({
      ...prev,
      isAuthorizedAllFeatures: enable,
      permissions: updated
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setErrorMessage('User full name is required.');
      return;
    }
    if (!formData.email.trim()) {
      setErrorMessage('User email address is required.');
      return;
    }

    try {
      if (user) {
        ERPStore.updateUser(user.id, {
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          role: formData.role,
          branch: formData.branch,
          status: formData.status,
          avatar: formData.avatar,
          pinCode: formData.pinCode.trim(),
          password: formData.password.trim(),
          isAuthorizedAllFeatures: formData.isAuthorizedAllFeatures,
          permissions: formData.permissions,
          accessNotes: formData.accessNotes.trim()
        });
        onSaveSuccess(formData.name.trim());
      } else {
        ERPStore.addUser({
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          role: formData.role,
          branch: formData.branch,
          status: formData.status,
          avatar: formData.avatar,
          pinCode: formData.pinCode.trim(),
          password: formData.password.trim(),
          isAuthorizedAllFeatures: formData.isAuthorizedAllFeatures,
          permissions: formData.permissions,
          accessNotes: formData.accessNotes.trim()
        });
        onSaveSuccess(formData.name.trim());
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Operation failed');
    }
  };

  const activePermissionsCount = Object.values(formData.permissions).filter(Boolean).length;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full my-6 overflow-hidden flex flex-col max-h-[90vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-5 sm:p-6 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="p-3 rounded-2xl bg-white/10 text-white border border-white/15">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold">
                  {user ? `Edit Staff Profile: ${user.name}` : 'Add New Staff Account'}
                </h2>
                <p className="text-xs text-blue-200 mt-0.5">
                  Configure user credentials, assigned role, branch location, and module access
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-blue-200 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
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

            {/* Profile & Identity Section */}
            <div>
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                1. Staff Identity & Branch Assignment
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mahfuzur Rahman"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm font-semibold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. mahfuz@bismillah.bd"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm font-medium text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Phone / WhatsApp Number
                  </label>
                  <input
                    type="tel"
                    placeholder="e.g. +880 1711-223344"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm text-slate-900"
                  />
                </div>

                {/* Role Selector with dynamic option list */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Assigned Role *
                    </label>
                    {onOpenCreateRoleModal && (
                      <button
                        type="button"
                        onClick={onOpenCreateRoleModal}
                        className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 underline"
                      >
                        + New Role
                      </button>
                    )}
                  </div>
                  <select
                    value={formData.role}
                    onChange={(e) => handleRoleChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm font-bold text-blue-900 bg-white"
                  >
                    {availableRoles.map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.name} {r.status === 'Inactive' ? '(Inactive Role)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Branch selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Assigned Store / Branch
                  </label>
                  <select
                    value={formData.branch}
                    onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm text-slate-900 bg-white"
                  >
                    {DEFAULT_BRANCHES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Account Status */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Account Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as UserStatus })}
                    disabled={user?.id === 'usr-1'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm font-semibold text-slate-900 bg-white disabled:bg-slate-100"
                  >
                    <option value="Active">Active (সক্রিয় - Login Allowed)</option>
                    <option value="Inactive">Inactive (নিষ্ক্রিয় - Login Blocked)</option>
                    <option value="Suspended">Suspended (স্থগিত - Restricted)</option>
                    <option value="Pending Approval">Pending Approval (অপেক্ষমাণ)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Authentication Credentials */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-blue-600" />
                2. Login Credentials & POS Security PIN
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Account Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter login password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm font-mono text-slate-900 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Quick 4-Digit POS Counter PIN
                  </label>
                  <div className="relative">
                    <input
                      type={showPin ? 'text' : 'password'}
                      maxLength={6}
                      placeholder="e.g. 1234"
                      value={formData.pinCode}
                      onChange={(e) => setFormData({ ...formData, pinCode: e.target.value })}
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm font-mono text-slate-900 bg-white tracking-widest"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin(!showPin)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Master Super Authorization Toggle */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-blue-600 text-white flex-shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-blue-950">
                    Master Full-Access Authorization (সুপার অ্যাডমিন অনুমতি)
                  </h4>
                  <p className="text-xs text-blue-700 mt-0.5">
                    When enabled, this user will bypass all module restrictions and have master authorization.
                  </p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                <input
                  type="checkbox"
                  checked={formData.isAuthorizedAllFeatures}
                  onChange={(e) => handleToggleFullAuthorization(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {/* Granular Module Permissions */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-blue-600" />
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    3. Granular Module Permissions ({activePermissionsCount}/11 Active)
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleGrantAllModules(true)}
                    className="text-xs font-bold text-blue-600 hover:text-blue-700"
                  >
                    Select All
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => handleGrantAllModules(false)}
                    className="text-xs font-bold text-slate-500 hover:text-slate-700"
                  >
                    Deselect All
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {MODULES.map((m) => {
                  const Icon = m.icon;
                  const isChecked = Boolean(formData.permissions[m.key]) || formData.isAuthorizedAllFeatures;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => togglePermission(m.key)}
                      disabled={formData.isAuthorizedAllFeatures}
                      className={`p-3 rounded-xl border text-left flex items-start gap-2.5 transition-all ${
                        isChecked
                          ? 'bg-blue-50/70 border-blue-200 shadow-xs'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      } ${formData.isAuthorizedAllFeatures ? 'opacity-80' : ''}`}
                    >
                      <div
                        className={`p-1.5 rounded-lg flex-shrink-0 ${
                          isChecked ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-xs font-bold truncate ${
                              isChecked ? 'text-blue-900' : 'text-slate-700'
                            }`}
                          >
                            {m.label}
                          </span>
                          <span
                            className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
                              isChecked ? 'bg-blue-600 text-white' : 'bg-slate-200 text-transparent'
                            }`}
                          >
                            ✓
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                          {m.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Access notes & Avatar URL */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Profile Photo URL (Optional)
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={formData.avatar}
                  onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Administrative Notes / Access Reason
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sales executive for Multiplan showroom"
                  value={formData.accessNotes}
                  onChange={(e) => setFormData({ ...formData, accessNotes: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-xs text-slate-800"
                />
              </div>
            </div>
          </form>

          {/* Footer */}
          <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
            <div className="text-xs text-slate-500 font-medium">
              {user ? `User ID: ${user.id}` : 'Creating new system credential'}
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
                {user ? 'Save Profile Changes' : 'Create User Account'}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
