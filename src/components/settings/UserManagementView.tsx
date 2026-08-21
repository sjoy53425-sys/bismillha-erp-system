import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  Shield,
  ShieldCheck,
  ShieldAlert,
  UserX,
  UserCheck,
  Search,
  Filter,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Building,
  Phone,
  Mail,
  Sliders,
  Check,
  X,
  AlertCircle,
  HelpCircle,
  Eye,
  EyeOff,
  ShoppingCart,
  Package,
  Landmark,
  RotateCcw,
  Sparkles,
  History,
  Lock,
  KeyRound,
  FileSpreadsheet,
  Layers,
  Power
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { User, UserRole, UserStatus, ModulePermissions, UserAccessLog } from '../../types';
import { useLanguage } from '../../context/LanguageContext';

const DEFAULT_PERMISSIONS: Record<UserRole, ModulePermissions> = {
  'Super Admin': {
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
  },
  'Admin': {
    dashboard: true,
    sales: true,
    purchase: true,
    products: true,
    inventory: true,
    accounting: true,
    crm: true,
    reports: true,
    settings: true,
    backups: false,
    userManagement: true
  },
  'Manager': {
    dashboard: true,
    sales: true,
    purchase: true,
    products: true,
    inventory: true,
    accounting: false,
    crm: true,
    reports: true,
    settings: false,
    backups: false,
    userManagement: false
  },
  'Sales Staff': {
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
  'Accountant': {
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
  },
  'Inventory Manager': {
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
  },
  'Auditor / Viewer': {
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
  },
  'Custom': {
    dashboard: true,
    sales: true,
    purchase: false,
    products: true,
    inventory: false,
    accounting: false,
    crm: false,
    reports: false,
    settings: false,
    backups: false,
    userManagement: false
  }
};

const BRANCHES = [
  'Main Showroom (Multiplan Center)',
  'Elephant Road Central Warehouse',
  'Dhanmondi Branch',
  'Uttara Branch',
  'Corporate Finance Office',
  'All Branches / Multi-Branch'
];

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=150',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=150',
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150'
];

export const UserManagementView: React.FC = () => {
  const { language } = useLanguage();
  const isBN = language === 'BN';

  const [users, setUsers] = useState<User[]>(() => ERPStore.getUsers());
  const [accessLogs, setAccessLogs] = useState<UserAccessLog[]>(() => ERPStore.getUserAccessLogs());
  const [activeViewTab, setActiveViewTab] = useState<'users' | 'audit'>('users');

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [moduleFilter, setModuleFilter] = useState<string>('ALL');

  // Modals & UI states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [permissionModalUser, setPermissionModalUser] = useState<User | null>(null);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'Sales Staff' as UserRole,
    branch: BRANCHES[0],
    status: 'Active' as UserStatus,
    avatar: PRESET_AVATARS[1],
    pinCode: '2233',
    password: 'sales',
    isAuthorizedAllFeatures: false,
    accessNotes: '',
    permissions: { ...DEFAULT_PERMISSIONS['Sales Staff'] }
  });

  const refreshData = () => {
    setUsers(ERPStore.getUsers());
    setAccessLogs(ERPStore.getUserAccessLogs());
  };

  const showToast = (msg: string) => {
    setFeedbackNotice(msg);
    setTimeout(() => setFeedbackNotice(null), 3500);
  };

  // Stats calculation
  const totalUsersCount = users.length;
  const activeUsersCount = users.filter(u => u.status === 'Active').length;
  const deactivatedUsersCount = users.filter(u => u.status === 'Inactive' || u.status === 'Suspended').length;
  const authorizedCount = users.filter(u => u.isAuthorizedAllFeatures || u.role === 'Super Admin').length;

  const handleOpenAdd = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      role: 'Sales Staff',
      branch: BRANCHES[0],
      status: 'Active',
      avatar: PRESET_AVATARS[Math.floor(Math.random() * PRESET_AVATARS.length)],
      pinCode: String(Math.floor(1000 + Math.random() * 9000)),
      password: 'password123',
      isAuthorizedAllFeatures: false,
      accessNotes: '',
      permissions: { ...DEFAULT_PERMISSIONS['Sales Staff'] }
    });
    setEditingUser(null);
    setShowPassword(false);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (user: User) => {
    setEditingUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      role: user.role,
      branch: user.branch || BRANCHES[0],
      status: user.status,
      avatar: user.avatar || PRESET_AVATARS[0],
      pinCode: user.pinCode || '1234',
      password: user.password || 'password123',
      isAuthorizedAllFeatures: user.isAuthorizedAllFeatures,
      accessNotes: user.accessNotes || '',
      permissions: { ...user.permissions }
    });
    setShowPassword(false);
    setIsAddModalOpen(true);
  };

  const handleRolePresetApply = (selectedRole: UserRole) => {
    const preset = DEFAULT_PERMISSIONS[selectedRole] || DEFAULT_PERMISSIONS['Custom'];
    setFormData(prev => ({
      ...prev,
      role: selectedRole,
      isAuthorizedAllFeatures: selectedRole === 'Super Admin',
      permissions: { ...preset }
    }));
  };

  const handleTogglePermission = (key: keyof ModulePermissions) => {
    setFormData(prev => {
      const nextPerms = {
        ...prev.permissions,
        [key]: !prev.permissions[key]
      };
      const allTrue = Object.values(nextPerms).every(Boolean);
      return {
        ...prev,
        permissions: nextPerms,
        isAuthorizedAllFeatures: allTrue
      };
    });
  };

  const handleToggleAllPermissions = (grantAll: boolean) => {
    setFormData(prev => ({
      ...prev,
      isAuthorizedAllFeatures: grantAll,
      permissions: {
        dashboard: grantAll,
        sales: grantAll,
        purchase: grantAll,
        products: grantAll,
        inventory: grantAll,
        accounting: grantAll,
        crm: grantAll,
        reports: grantAll,
        settings: grantAll,
        backups: grantAll,
        userManagement: grantAll
      }
    }));
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      alert(isBN ? 'অনুগ্রহ করে নাম এবং ইমেইল প্রদান করুন।' : 'Please provide user name and email.');
      return;
    }

    try {
      if (editingUser) {
        ERPStore.updateUser(editingUser.id, {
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
          accessNotes: formData.accessNotes
        });
        showToast(
          isBN
            ? `ব্যবহারকারী "${formData.name}" এর তথ্য ও পারমিশন সফলভাবে আপডেট হয়েছে!`
            : `User "${formData.name}" updated successfully!`
        );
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
          accessNotes: formData.accessNotes
        });
        showToast(
          isBN
            ? `নতুন ব্যবহারকারী "${formData.name}" সফলভাবে যুক্ত করা হয়েছে!`
            : `New user "${formData.name}" added successfully!`
        );
      }
      refreshData();
      setIsAddModalOpen(false);
      setEditingUser(null);
    } catch (err: any) {
      alert(err.message || 'Operation failed');
    }
  };

  // Toggle user activation / deactivation
  const handleToggleDeactivate = (user: User) => {
    if (user.id === 'usr-1' || user.role === 'Super Admin') {
      alert(
        isBN
          ? 'সুপার অ্যাডমিনের অ্যাকাউন্ট নিষ্ক্রিয় বা সাসপেন্ড করা যাবে না।'
          : 'Cannot deactivate the primary Super Administrator account.'
      );
      return;
    }

    const nextStatus: UserStatus = user.status === 'Active' ? 'Inactive' : 'Active';
    const actionLabel = nextStatus === 'Active' ? (isBN ? 'পুনরায় সক্রিয়' : 'activate') : (isBN ? 'নিষ্ক্রিয়' : 'deactivate');

    if (
      confirm(
        isBN
          ? `আপনি কি নিশ্চিত যে "${user.name}" এর অ্যাকাউন্টটি ${actionLabel} করতে চান?`
          : `Are you sure you want to ${actionLabel} the account for "${user.name}"?`
      )
    ) {
      try {
        ERPStore.setUserStatus(user.id, nextStatus);
        refreshData();
        showToast(
          nextStatus === 'Active'
            ? isBN
              ? `ব্যবহারকারী "${user.name}" সফলভাবে সক্রিয় করা হয়েছে!`
              : `User "${user.name}" is now Active.`
            : isBN
              ? `ব্যবহারকারী "${user.name}" সফলভাবে নিষ্ক্রিয় (Deactivated) করা হয়েছে!`
              : `User "${user.name}" has been Deactivated.`
        );
      } catch (err: any) {
        alert(err.message || 'Status update failed');
      }
    }
  };

  const handleDeleteUser = (user: User) => {
    if (user.id === 'usr-1' || user.role === 'Super Admin') {
      alert(
        isBN
          ? 'সিস্টেমের প্রধান সুপার অ্যাডমিনের অ্যাকাউন্ট মোছা যাবে না।'
          : 'Cannot delete the primary Super Administrator account.'
      );
      return;
    }

    if (
      confirm(
        isBN
          ? `আপনি কি নিশ্চিত যে "${user.name}" এর অ্যাকাউন্ট ও সকল এক্সেস স্থায়ীভাবে মুছে ফেলতে চান?`
          : `Are you sure you want to permanently delete user "${user.name}" and revoke all access?`
      )
    ) {
      try {
        ERPStore.deleteUser(user.id);
        refreshData();
        showToast(
          isBN
            ? `ব্যবহারকারী "${user.name}" মুছে ফেলা হয়েছে।`
            : `User "${user.name}" deleted successfully.`
        );
      } catch (err: any) {
        alert(err.message || 'Deletion failed');
      }
    }
  };

  const handleQuickToggleModule = (user: User, moduleKey: 'sales' | 'inventory' | 'accounting' | 'crm') => {
    const updatedPermissions: ModulePermissions = {
      ...user.permissions,
      [moduleKey]: !user.permissions[moduleKey]
    };
    ERPStore.updateUserPermissions(user.id, updatedPermissions);
    refreshData();
    showToast(
      isBN
        ? `${user.name} এর জন্য ${moduleKey.toUpperCase()} পারমিশন পরিবর্তিত হয়েছে`
        : `Updated ${moduleKey.toUpperCase()} permission for ${user.name}`
    );
  };

  const handleToggleFullAuthorization = (user: User) => {
    const newState = !user.isAuthorizedAllFeatures;
    ERPStore.authorizeUserAllFeatures(user.id, newState);
    refreshData();
    showToast(
      newState
        ? isBN
          ? `${user.name} কে সকল ফিচার এক্সেস অনুমোদন দেওয়া হয়েছে!`
          : `Full System Access granted to ${user.name}!`
        : isBN
          ? `${user.name} এর সম্পূর্ণ এক্সেস সীমাবদ্ধ করা হয়েছে।`
          : `Full access revoked for ${user.name}.`
    );
  };

  // Filtered list
  const filteredUsers = users.filter(u => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.phone && u.phone.includes(searchTerm)) ||
      u.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.branch.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    const matchesStatus = statusFilter === 'ALL' || u.status === statusFilter;

    let matchesModule = true;
    if (moduleFilter === 'sales') matchesModule = !!u.permissions.sales || u.isAuthorizedAllFeatures;
    if (moduleFilter === 'inventory') matchesModule = !!u.permissions.inventory || u.isAuthorizedAllFeatures;
    if (moduleFilter === 'accounting') matchesModule = !!u.permissions.accounting || u.isAuthorizedAllFeatures;
    if (moduleFilter === 'crm') matchesModule = !!u.permissions.crm || u.isAuthorizedAllFeatures;

    return matchesSearch && matchesRole && matchesStatus && matchesModule;
  });

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Top Header & Overview */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            {isBN ? 'ইউজার ও এক্সেস ম্যানেজমেন্ট' : 'User Management & Role Permissions'}
          </h2>
          <p className="text-xs text-slate-500">
            {isBN
              ? 'সিস্টেমের নতুন ইউজার যোগ করুন, তথ্য এডিট করুন, ডিঅ্যাক্টিভ করুন এবং সেলস, ইনভেন্টরি ও একাউন্টিং মডিউলে রোল-বেসড পারমিশন নিয়ন্ত্রণ করুন।'
              : 'Add, edit, deactivate system users, and configure granular role-based permissions for Sales, Inventory, Accounting, CRM, and other modules.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {feedbackNotice && (
            <div className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-1.5 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{feedbackNotice}</span>
            </div>
          )}

          <div className="flex items-center gap-1.5 p-1 bg-slate-100/90 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveViewTab('users')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeViewTab === 'users'
                  ? 'bg-white text-blue-700 shadow-xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>{isBN ? 'ইউজার তালিকা' : 'User List'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveViewTab('audit')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeViewTab === 'audit'
                  ? 'bg-white text-blue-700 shadow-xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>{isBN ? 'এক্সেস লগ' : 'Access Logs'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs flex items-center gap-2 transition-all cursor-pointer hover:shadow-md"
          >
            <UserPlus className="w-4 h-4" />
            <span>{isBN ? 'নতুন ইউজার যোগ করুন' : 'Add System User'}</span>
          </button>
        </div>
      </div>

      {/* Metric Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
              {isBN ? 'মোট ব্যবহারকারী' : 'Total Users'}
            </span>
            <span className="text-2xl font-bold text-slate-800 mt-0.5 block">{totalUsersCount}</span>
            <span className="text-[10px] text-slate-400">{isBN ? 'সিস্টেমে রেজিস্টার্ড স্টাফ' : 'Registered staff profiles'}</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
              {isBN ? 'সক্রিয় ব্যবহারকারী' : 'Active Users'}
            </span>
            <span className="text-2xl font-bold text-emerald-600 mt-0.5 block">{activeUsersCount}</span>
            <span className="text-[10px] text-emerald-600/80">{isBN ? 'লগইন ও কার্যক্রম সচল' : 'Granted live system access'}</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
              {isBN ? 'নিষ্ক্রিয় / ডিঅ্যাক্টিভেটেড' : 'Deactivated / Inactive'}
            </span>
            <span className="text-2xl font-bold text-rose-600 mt-0.5 block">{deactivatedUsersCount}</span>
            <span className="text-[10px] text-slate-400">{isBN ? 'এক্সেস ব্লক করা আছে' : 'Login temporarily suspended'}</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <UserX className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
              {isBN ? 'সম্পূর্ণ এক্সেস প্রাপ্ত' : 'Full Authorized Access'}
            </span>
            <span className="text-2xl font-bold text-purple-600 mt-0.5 block">{authorizedCount}</span>
            <span className="text-[10px] text-purple-600/80">{isBN ? 'সকল মডিউলে পূর্ণ ক্ষমতা' : 'Master administrator rights'}</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {activeViewTab === 'users' ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-5 text-xs">
          {/* Quick Access Module Badges Legend */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
            <div className="flex items-center gap-2.5 bg-white p-2.5 rounded-lg border border-slate-200/60">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                <ShoppingCart className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-slate-800 text-[11px] block">{isBN ? 'সেলস (Sales)' : 'Sales Access'}</span>
                <span className="text-[10px] text-slate-500">{isBN ? 'ইনভয়েস, পেমেন্ট, কোটেশন' : 'POS, Invoices, Customers'}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 bg-white p-2.5 rounded-lg border border-slate-200/60">
              <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                <Package className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-slate-800 text-[11px] block">{isBN ? 'ইনভেন্টরি (Inventory)' : 'Inventory Access'}</span>
                <span className="text-[10px] text-slate-500">{isBN ? 'স্টক, আইএমইআই, অ্যালার্ট' : 'Stock, IMEI/Serial, Low Alert'}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 bg-white p-2.5 rounded-lg border border-slate-200/60">
              <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                <Landmark className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-slate-800 text-[11px] block">{isBN ? 'হিসাববিজ্ঞান (Accounting)' : 'Accounting Access'}</span>
                <span className="text-[10px] text-slate-500">{isBN ? 'ক্যাশ ও ব্যাংক, খরচ, লেজার' : 'Cash/Bank, Expenses, Journal'}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 bg-white p-2.5 rounded-lg border border-slate-200/60">
              <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-slate-800 text-[11px] block">{isBN ? 'সিআরএম (CRM)' : 'CRM Access'}</span>
                <span className="text-[10px] text-slate-500">{isBN ? 'লিডস পাইপলাইন, যোগাযোগ' : 'Leads Pipeline, Contacts'}</span>
              </div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={isBN ? 'নাম, ইমেইল, মোবাইল বা শাখা দিয়ে খুঁজুন...' : 'Search users by name, email, phone, branch or role...'}
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 bg-slate-50/50 focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Role Filter */}
              <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 border border-slate-300 rounded-xl">
                <Filter className="w-3.5 h-3.5 text-slate-500" />
                <select
                  value={roleFilter}
                  onChange={e => setRoleFilter(e.target.value)}
                  className="bg-transparent border-0 text-xs font-semibold text-slate-700 focus:ring-0 cursor-pointer"
                >
                  <option value="ALL">{isBN ? 'সকল রোল (All Roles)' : 'All Roles'}</option>
                  <option value="Super Admin">Super Admin</option>
                  <option value="Admin">Admin</option>
                  <option value="Manager">Manager</option>
                  <option value="Sales Staff">Sales Staff</option>
                  <option value="Accountant">Accountant</option>
                  <option value="Inventory Manager">Inventory Manager</option>
                  <option value="Auditor / Viewer">Auditor / Viewer</option>
                  <option value="Custom">Custom</option>
                </select>
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 border border-slate-300 rounded-xl">
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  className="bg-transparent border-0 text-xs font-semibold text-slate-700 focus:ring-0 cursor-pointer"
                >
                  <option value="ALL">{isBN ? 'সকল স্ট্যাটাস' : 'All Status'}</option>
                  <option value="Active">{isBN ? 'সক্রিয় (Active)' : 'Active'}</option>
                  <option value="Inactive">{isBN ? 'নিষ্ক্রিয় (Inactive)' : 'Inactive'}</option>
                  <option value="Suspended">{isBN ? 'স্থগিত (Suspended)' : 'Suspended'}</option>
                  <option value="Pending Approval">{isBN ? 'অনুমোদন অপেক্ষমাণ' : 'Pending'}</option>
                </select>
              </div>

              {/* Module Filter */}
              <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 border border-slate-300 rounded-xl">
                <select
                  value={moduleFilter}
                  onChange={e => setModuleFilter(e.target.value)}
                  className="bg-transparent border-0 text-xs font-semibold text-slate-700 focus:ring-0 cursor-pointer"
                >
                  <option value="ALL">{isBN ? 'সকল মডিউল এক্সেস' : 'All Modules'}</option>
                  <option value="sales">{isBN ? 'সেলস এক্সেস আছে' : 'Has Sales Access'}</option>
                  <option value="inventory">{isBN ? 'ইনভেন্টরি এক্সেস আছে' : 'Has Inventory Access'}</option>
                  <option value="accounting">{isBN ? 'একাউন্টিং এক্সেস আছে' : 'Has Accounting Access'}</option>
                  <option value="crm">{isBN ? 'সিআরএম এক্সেস আছে' : 'Has CRM Access'}</option>
                </select>
              </div>
            </div>
          </div>

          {/* User Table & List */}
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">{isBN ? 'ব্যবহারকারী ও রোল' : 'User & Role'}</th>
                  <th className="py-3 px-3">{isBN ? 'শাখা ও যোগাযোগ' : 'Branch & Contact'}</th>
                  <th className="py-3 px-3 text-center">{isBN ? 'মডিউল পারমিশন (Sales, Inv, Acc, CRM)' : 'Module Access Toggles (Sales / Inv / Acc / CRM)'}</th>
                  <th className="py-3 px-3 text-center">{isBN ? 'স্ট্যাটাস / এক্টিভেশন' : 'Status / Activation'}</th>
                  <th className="py-3 px-4 text-right">{isBN ? 'অ্যাকশন' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-400">
                      <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      <p className="font-semibold">{isBN ? 'কোনো ব্যবহারকারী পাওয়া যায়নি।' : 'No users match the search and filter criteria.'}</p>
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map(user => {
                    const isSuper = user.role === 'Super Admin' || user.id === 'usr-1';
                    const isActive = user.status === 'Active';

                    return (
                      <tr
                        key={user.id}
                        className={`hover:bg-slate-50/70 transition-colors ${
                          !isActive ? 'bg-slate-50/40 opacity-75' : ''
                        }`}
                      >
                        {/* User & Role */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 border border-slate-200 bg-slate-100 relative">
                              {user.avatar ? (
                                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center font-bold text-slate-600 bg-slate-200">
                                  {user.name.charAt(0)}
                                </div>
                              )}
                              <div
                                className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${
                                  isActive ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                                title={user.status}
                              />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-900 text-xs">{user.name}</span>
                                {isSuper && (
                                  <span className="px-1.5 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 text-[9px] font-bold rounded">
                                    MASTER
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1 mt-0.5">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    user.role === 'Super Admin'
                                      ? 'bg-purple-50 text-purple-700 border-purple-200'
                                      : user.role === 'Admin'
                                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                                      : user.role === 'Sales Staff'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : user.role === 'Accountant'
                                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                                      : user.role === 'Inventory Manager'
                                      ? 'bg-cyan-50 text-cyan-700 border-cyan-200'
                                      : 'bg-slate-100 text-slate-700 border-slate-200'
                                  }`}
                                >
                                  {user.role}
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono">PIN: {user.pinCode || '••••'}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Branch & Contact */}
                        <td className="py-3.5 px-3">
                          <div className="text-[11px] text-slate-800 font-medium flex items-center gap-1">
                            <Building className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate max-w-[150px]">{user.branch || 'Main Showroom'}</span>
                          </div>
                          <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{user.email}</span>
                          </div>
                          {user.phone && (
                            <div className="text-[10px] text-slate-500 flex items-center gap-1">
                              <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>{user.phone}</span>
                            </div>
                          )}
                        </td>

                        {/* Quick Module Permission Toggles */}
                        <td className="py-3.5 px-3">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Sales */}
                            <button
                              type="button"
                              disabled={isSuper}
                              onClick={() => handleQuickToggleModule(user, 'sales')}
                              title={`Toggle Sales Module (${user.permissions.sales ? 'Enabled' : 'Disabled'})`}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all flex items-center gap-1 cursor-pointer ${
                                user.permissions.sales || user.isAuthorizedAllFeatures
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                                  : 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200'
                              } ${isSuper ? 'opacity-90 cursor-default' : ''}`}
                            >
                              <ShoppingCart className="w-3 h-3" />
                              <span>Sales</span>
                            </button>

                            {/* Inventory */}
                            <button
                              type="button"
                              disabled={isSuper}
                              onClick={() => handleQuickToggleModule(user, 'inventory')}
                              title={`Toggle Inventory Module (${user.permissions.inventory ? 'Enabled' : 'Disabled'})`}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all flex items-center gap-1 cursor-pointer ${
                                user.permissions.inventory || user.isAuthorizedAllFeatures
                                  ? 'bg-blue-50 text-blue-700 border-blue-300 hover:bg-blue-100'
                                  : 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200'
                              } ${isSuper ? 'opacity-90 cursor-default' : ''}`}
                            >
                              <Package className="w-3 h-3" />
                              <span>Inventory</span>
                            </button>

                            {/* Accounting */}
                            <button
                              type="button"
                              disabled={isSuper}
                              onClick={() => handleQuickToggleModule(user, 'accounting')}
                              title={`Toggle Accounting Module (${user.permissions.accounting ? 'Enabled' : 'Disabled'})`}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all flex items-center gap-1 cursor-pointer ${
                                user.permissions.accounting || user.isAuthorizedAllFeatures
                                  ? 'bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100'
                                  : 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200'
                              } ${isSuper ? 'opacity-90 cursor-default' : ''}`}
                            >
                              <Landmark className="w-3 h-3" />
                              <span>Accounting</span>
                            </button>

                            {/* CRM */}
                            <button
                              type="button"
                              disabled={isSuper}
                              onClick={() => handleQuickToggleModule(user, 'crm')}
                              title={`Toggle CRM Module (${user.permissions.crm ? 'Enabled' : 'Disabled'})`}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all flex items-center gap-1 cursor-pointer ${
                                user.permissions.crm || user.isAuthorizedAllFeatures
                                  ? 'bg-purple-50 text-purple-700 border-purple-300 hover:bg-purple-100'
                                  : 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200'
                              } ${isSuper ? 'opacity-90 cursor-default' : ''}`}
                            >
                              <Users className="w-3 h-3" />
                              <span>CRM</span>
                            </button>
                          </div>
                        </td>

                        {/* Status & Deactivate/Activate Quick Button */}
                        <td className="py-3.5 px-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                user.status === 'Active'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : user.status === 'Pending Approval'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {user.status}
                            </span>

                            {!isSuper && (
                              <button
                                type="button"
                                onClick={() => handleToggleDeactivate(user)}
                                title={
                                  isActive
                                    ? isBN
                                      ? 'ইউজার ডিঅ্যাক্টিভ করুন (লগইন ব্লক)'
                                      : 'Deactivate user (block login)'
                                    : isBN
                                    ? 'ইউজার পুনরায় সক্রিয় করুন'
                                    : 'Activate user account'
                                }
                                className={`p-1 rounded-lg border transition-colors cursor-pointer text-[10px] font-bold flex items-center gap-1 ${
                                  isActive
                                    ? 'border-rose-200 text-rose-600 hover:bg-rose-50'
                                    : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                                }`}
                              >
                                {isActive ? (
                                  <>
                                    <Power className="w-3 h-3 text-rose-500" />
                                    <span>{isBN ? 'ডিঅ্যাক্টিভ' : 'Deactivate'}</span>
                                  </>
                                ) : (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-500" />
                                    <span>{isBN ? 'সক্রিয় করুন' : 'Activate'}</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </td>

                        {/* Action Buttons */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPermissionModalUser(user)}
                              className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-indigo-200"
                              title={isBN ? 'সম্পূর্ণ পারমিশন কনফিগারেশন' : 'Configure full permissions'}
                            >
                              <Sliders className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(user)}
                              className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-blue-200"
                              title={isBN ? 'ব্যবহারকারী এডিট করুন' : 'Edit user details & role'}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            {!isSuper && (
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(user)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-rose-200"
                                title={isBN ? 'ব্যবহারকারী মুছুন' : 'Delete user'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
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
      ) : (
        /* Audit & Activity Logs Tab */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-600" />
                {isBN ? 'সিস্টেম ইউজার এক্সেস ও অডিট হিস্টোরি' : 'User Access & Permission Audit Trail'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {isBN
                  ? 'ইউজার তৈরি, পারমিশন পরিবর্তন, সক্রিয়করণ ও ডিঅ্যাক্টিভেশনের সম্পূর্ণ লগ'
                  : 'Real-time record of all account creations, permission adjustments, activations and status modifications.'}
              </p>
            </div>
            <button
              type="button"
              onClick={refreshData}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isBN ? 'রিফ্রেশ' : 'Refresh Logs'}</span>
            </button>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                  <th className="py-2.5 px-3">{isBN ? 'সময়' : 'Timestamp'}</th>
                  <th className="py-2.5 px-3">{isBN ? 'স্টাফ নাম' : 'User'}</th>
                  <th className="py-2.5 px-3">{isBN ? 'অ্যাকশন টাইপ' : 'Action'}</th>
                  <th className="py-2.5 px-3">{isBN ? 'বিস্তারিত বিবরণ' : 'Details'}</th>
                  <th className="py-2.5 px-3">{isBN ? 'আইপি ও ডিভাইস' : 'IP & Device'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {accessLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      {isBN ? 'কোনো লগ রেকর্ড পাওয়া যায়নি।' : 'No audit log records found.'}
                    </td>
                  </tr>
                ) : (
                  accessLogs.slice(0, 50).map(log => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">{log.timestamp}</td>
                      <td className="py-2.5 px-3">
                        <span className="font-bold text-slate-800">{log.userName}</span>
                        <span className="text-[10px] text-slate-400 block">{log.userRole}</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                            log.action === 'ACCESS_GRANTED' || log.action === 'AUTHORIZED_ALL'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : log.action === 'ACCESS_RESTRICTED' || log.action === 'REVOKED_ALL'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-blue-50 text-blue-700 border-blue-200'
                          }`}
                        >
                          {log.action}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{log.details}</td>
                      <td className="py-2.5 px-3 font-mono text-[10px] text-slate-400">
                        {log.ipAddress} • {log.device}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Add or Edit User */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[92vh] overflow-y-auto text-xs">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-200">
                  {editingUser ? <Edit2 className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">
                    {editingUser
                      ? isBN
                        ? `ব্যবহারকারী এডিট করুন: ${editingUser.name}`
                        : `Edit User Account: ${editingUser.name}`
                      : isBN
                      ? 'নতুন ব্যবহারকারী ও রোল যোগ করুন'
                      : 'Add New System User & Assign Role'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {isBN
                      ? 'ব্যক্তিগত বিবরণ, রোল এবং মডিউলভিত্তিক এক্সেস পারমিশন কনফিগার করুন'
                      : 'Configure account credentials, status, role templates, and granular module permissions.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-4">
              {/* Basic Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isBN ? 'পূর্ণ নাম *' : 'Full Name *'}</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Tanvir Hasan"
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isBN ? 'ইমেইল অ্যাড্রেস *' : 'Email Address *'}</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    placeholder="e.g. tanvir@bismillah.bd"
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isBN ? 'মোবাইল নম্বর' : 'Phone Number'}</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+880 1711-XXXXXX"
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isBN ? 'শাখা / পোস্টিং' : 'Branch / Location'}</label>
                  <select
                    value={formData.branch}
                    onChange={e => setFormData({ ...formData, branch: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    {BRANCHES.map(b => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isBN ? 'অ্যাকাউন্ট স্ট্যাটাস' : 'Account Status'}</label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value as UserStatus })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 bg-white font-bold"
                  >
                    <option value="Active">{isBN ? 'সক্রিয় (Active)' : 'Active'}</option>
                    <option value="Inactive">{isBN ? 'নিষ্ক্রিয় (Inactive / Deactivated)' : 'Inactive / Deactivated'}</option>
                    <option value="Suspended">{isBN ? 'স্থগিত (Suspended)' : 'Suspended'}</option>
                    <option value="Pending Approval">{isBN ? 'অনুমোদনের অপেক্ষায়' : 'Pending Approval'}</option>
                  </select>
                </div>
              </div>

              {/* Role Selection & Quick Presets */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/90 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block font-bold text-slate-800 flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-blue-600" />
                    <span>{isBN ? 'রোল নির্ধারণ ও প্রিসেট নির্বাচন' : 'User Role & Permission Template'}</span>
                  </label>
                  <span className="text-[10px] text-slate-400">
                    {isBN ? 'প্রিসেট সিলেক্ট করলে পারমিশনগুলো অটো-সেট হবে' : 'Selecting a role automatically sets default permissions'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  {(['Super Admin', 'Admin', 'Manager', 'Sales Staff', 'Accountant', 'Inventory Manager', 'Auditor / Viewer', 'Custom'] as UserRole[]).map(r => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleRolePresetApply(r)}
                      className={`p-2 rounded-lg border text-left transition-all cursor-pointer flex flex-col ${
                        formData.role === r
                          ? 'bg-blue-50 border-blue-400 text-blue-900 shadow-xs'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="font-bold text-[11px]">{r}</span>
                      <span className="text-[9px] text-slate-400 mt-0.5">
                        {r === 'Accountant'
                          ? 'Accounting + Sales'
                          : r === 'Sales Staff'
                          ? 'Sales + POS'
                          : r === 'Inventory Manager'
                          ? 'Stock + IMEI'
                          : r === 'Super Admin'
                          ? 'Full Control'
                          : 'Custom Setup'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Master Feature Authorization Switch */}
              <div className="p-3 rounded-xl border border-purple-200 bg-purple-50/50 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-purple-600 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-900 block">
                      {isBN ? 'সম্পূর্ণ সিস্টেম এক্সেস অনুমোদন (Full System Authorization)' : 'Full System Access Authorization'}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {isBN
                        ? 'এটি অন করলে ইউজার কোনো বাধা ছাড়াই সব মডিউল ব্যবহার করতে পারবেন'
                        : 'Grants unrestricted master access to all financial, inventory, settings, and backup modules.'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleAllPermissions(!formData.isAuthorizedAllFeatures)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                    formData.isAuthorizedAllFeatures
                      ? 'bg-purple-600 text-white border-purple-700 shadow-xs'
                      : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {formData.isAuthorizedAllFeatures ? (isBN ? 'অনুমোদিত (Enabled)' : 'Authorized') : (isBN ? 'সীমাবদ্ধ করুন' : 'Restricted')}
                </button>
              </div>

              {/* Granular Module Permission Toggles */}
              <div className="space-y-2 border border-slate-200 rounded-xl p-3.5 bg-slate-50/40">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="font-bold text-slate-800 text-[11px]">
                    {isBN ? 'মডিউলভিত্তিক এক্সেস পারমিশন নির্বাচন' : 'Module-by-Module Permissions Matrix'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleAllPermissions(true)}
                      className="text-[10px] text-blue-600 hover:underline font-bold"
                    >
                      {isBN ? 'সব অন করুন' : 'Grant All'}
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => handleToggleAllPermissions(false)}
                      className="text-[10px] text-slate-500 hover:underline font-bold"
                    >
                      {isBN ? 'সব অফ করুন' : 'Revoke All'}
                    </button>
                  </div>
                </div>

                {/* Primary 4 Modules: Sales, Inventory, Accounting, CRM */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {/* Sales */}
                  <label className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between cursor-pointer hover:border-emerald-300">
                    <div className="flex items-center gap-2">
                      <div className="p-1 rounded bg-emerald-100 text-emerald-700">
                        <ShoppingCart className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <span className="font-bold text-slate-800 block">{isBN ? 'সেলস (Sales)' : 'Sales & POS'}</span>
                        <span className="text-[9px] text-slate-400">{isBN ? 'ইনভয়েস, কোটেশন, গ্রাহক' : 'Invoices, POS & Quotations'}</span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={formData.permissions.sales}
                      onChange={() => handleTogglePermission('sales')}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </label>

                  {/* Inventory */}
                  <label className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between cursor-pointer hover:border-blue-300">
                    <div className="flex items-center gap-2">
                      <div className="p-1 rounded bg-blue-100 text-blue-700">
                        <Package className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <span className="font-bold text-slate-800 block">{isBN ? 'ইনভেন্টরি (Inventory)' : 'Inventory & IMEI'}</span>
                        <span className="text-[9px] text-slate-400">{isBN ? 'স্টক, আইএমইআই, লো স্টক' : 'Stock, IMEI Scan & Adjustments'}</span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={formData.permissions.inventory}
                      onChange={() => handleTogglePermission('inventory')}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </label>

                  {/* Accounting */}
                  <label className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between cursor-pointer hover:border-amber-300">
                    <div className="flex items-center gap-2">
                      <div className="p-1 rounded bg-amber-100 text-amber-700">
                        <Landmark className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <span className="font-bold text-slate-800 block">{isBN ? 'হিসাববিজ্ঞান (Accounting)' : 'Accounting & Cash'}</span>
                        <span className="text-[9px] text-slate-400">{isBN ? 'ক্যাশ/ব্যাংক, খরচ, লেজার' : 'Cash/Bank, Expenses, Journal'}</span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={formData.permissions.accounting}
                      onChange={() => handleTogglePermission('accounting')}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </label>

                  {/* CRM */}
                  <label className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between cursor-pointer hover:border-purple-300">
                    <div className="flex items-center gap-2">
                      <div className="p-1 rounded bg-purple-100 text-purple-700">
                        <Users className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <span className="font-bold text-slate-800 block">{isBN ? 'সিআরএম (CRM)' : 'CRM & Pipeline'}</span>
                        <span className="text-[9px] text-slate-400">{isBN ? 'লিডস, ফলো-আপ, যোগাযোগ' : 'Leads, Contacts & Activities'}</span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={formData.permissions.crm}
                      onChange={() => handleTogglePermission('crm')}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </label>

                  {/* Purchase */}
                  <label className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between cursor-pointer hover:border-slate-300">
                    <span className="font-semibold text-slate-700">{isBN ? 'ক্রয় ও ভেন্ডর (Purchase)' : 'Purchase & Vendors'}</span>
                    <input
                      type="checkbox"
                      checked={formData.permissions.purchase}
                      onChange={() => handleTogglePermission('purchase')}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </label>

                  {/* Products */}
                  <label className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between cursor-pointer hover:border-slate-300">
                    <span className="font-semibold text-slate-700">{isBN ? 'পণ্য ও সেবা (Products)' : 'Product Catalog'}</span>
                    <input
                      type="checkbox"
                      checked={formData.permissions.products}
                      onChange={() => handleTogglePermission('products')}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </label>

                  {/* Reports */}
                  <label className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between cursor-pointer hover:border-slate-300">
                    <span className="font-semibold text-slate-700">{isBN ? 'রিপোর্ট ও বিশ্লেষণ (Reports)' : 'Financial Reports & P&L'}</span>
                    <input
                      type="checkbox"
                      checked={formData.permissions.reports}
                      onChange={() => handleTogglePermission('reports')}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </label>

                  {/* Settings & Backups */}
                  <label className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between cursor-pointer hover:border-slate-300">
                    <span className="font-semibold text-slate-700">{isBN ? 'সেটিংস ও ইউজার কন্ট্রোল' : 'Settings & Admin Controls'}</span>
                    <input
                      type="checkbox"
                      checked={formData.permissions.settings}
                      onChange={() => handleTogglePermission('settings')}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              {/* Login PIN & Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{isBN ? 'দ্রুত লগইন পিন (PIN)' : 'Terminal Quick PIN'}</span>
                  </label>
                  <input
                    type="text"
                    value={formData.pinCode}
                    onChange={e => setFormData({ ...formData, pinCode: e.target.value })}
                    placeholder="2233"
                    maxLength={8}
                    className="w-full p-2.5 border border-slate-300 rounded-xl font-mono font-bold text-slate-900"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    {isBN ? 'পস কাউন্টার ও টাচ টার্মিনালে সহজে লগইন করতে' : '4-digit quick pin for POS and attendance'}
                  </p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5 text-blue-600" />
                      <span>{isBN ? 'লগইন পাসওয়ার্ড' : 'Password'}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-[10px] text-blue-600 hover:underline"
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full p-2.5 border border-slate-300 rounded-xl font-mono text-slate-900"
                  />
                </div>
              </div>

              {/* Avatar Selector */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">{isBN ? 'প্রোফাইল ছবি' : 'Profile Picture'}</label>
                <div className="flex items-center gap-2">
                  {PRESET_AVATARS.map((av, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setFormData({ ...formData, avatar: av })}
                      className={`w-9 h-9 rounded-full overflow-hidden border-2 transition-all cursor-pointer ${
                        formData.avatar === av ? 'border-blue-600 scale-110 shadow-sm' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={av} alt="avatar" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Modal Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  {isBN ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingUser ? (isBN ? 'আপডেট সংরক্ষণ করুন' : 'Update User') : (isBN ? 'ব্যবহারকারী যোগ করুন' : 'Save User Account')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Granular Permission Matrix for Individual User */}
      {permissionModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in text-xs">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full overflow-hidden border border-slate-200">
                  <img
                    src={permissionModalUser.avatar || PRESET_AVATARS[0]}
                    alt={permissionModalUser.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                    {permissionModalUser.name}
                    <span className="text-[10px] font-normal text-slate-500">({permissionModalUser.role})</span>
                  </h3>
                  <p className="text-[11px] text-slate-500">{isBN ? 'মডিউলভিত্তিক এক্সেস পারমিশন কনফিগারেশন' : 'Granular Module Access Matrix'}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPermissionModalUser(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
              {/* Sales */}
              <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/40 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <ShoppingCart className="w-4 h-4 text-emerald-600" />
                  <div>
                    <span className="font-bold text-slate-900 block">{isBN ? 'বিক্রয় ও কাস্টমার (Sales Module)' : 'Sales & POS Invoicing'}</span>
                    <span className="text-[10px] text-slate-500">
                      {isBN
                        ? 'ইনভয়েস তৈরি, কোটেশন, পেমেন্ট রিসিভ, বিক্রয় ফেরত ও গ্রাহক স্টেটমেন্ট'
                        : 'Create invoices, quotations, process payments received & sales returns'}
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={permissionModalUser.permissions.sales}
                  onChange={() => {
                    const next = { ...permissionModalUser.permissions, sales: !permissionModalUser.permissions.sales };
                    ERPStore.updateUserPermissions(permissionModalUser.id, next);
                    setPermissionModalUser({ ...permissionModalUser, permissions: next });
                    refreshData();
                  }}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
              </div>

              {/* Inventory */}
              <div className="p-3 rounded-xl border border-blue-200 bg-blue-50/40 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Package className="w-4 h-4 text-blue-600" />
                  <div>
                    <span className="font-bold text-slate-900 block">{isBN ? 'ইনভেন্টরি ও আইএমইআই (Inventory Module)' : 'Inventory & IMEI Tracking'}</span>
                    <span className="text-[10px] text-slate-500">
                      {isBN
                        ? 'স্টক ব্যালেন্স, আইএমইআই/সিরিয়াল স্ক্যানিং, স্টক সমন্বয় ও লো-স্টক অ্যালার্ট'
                        : 'Manage stock levels, IMEI/Serial number lookup, stock adjustments & low stock alerts'}
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={permissionModalUser.permissions.inventory}
                  onChange={() => {
                    const next = { ...permissionModalUser.permissions, inventory: !permissionModalUser.permissions.inventory };
                    ERPStore.updateUserPermissions(permissionModalUser.id, next);
                    setPermissionModalUser({ ...permissionModalUser, permissions: next });
                    refreshData();
                  }}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
              </div>

              {/* Accounting */}
              <div className="p-3 rounded-xl border border-amber-200 bg-amber-50/40 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Landmark className="w-4 h-4 text-amber-600" />
                  <div>
                    <span className="font-bold text-slate-900 block">{isBN ? 'হিসাববিজ্ঞান ও ব্যাংকিং (Accounting Module)' : 'Accounting, Cash & Ledger'}</span>
                    <span className="text-[10px] text-slate-500">
                      {isBN
                        ? 'চার্ট অফ অ্যাকাউন্টস, ক্যাশ ও ব্যাংক লেনদেন, অফিস খরচ, জাবেদা ও লাভ-ক্ষতি খতিয়ান'
                        : 'Chart of Accounts, cash/bank transfers, daily business expenses, journal & ledger'}
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={permissionModalUser.permissions.accounting}
                  onChange={() => {
                    const next = { ...permissionModalUser.permissions, accounting: !permissionModalUser.permissions.accounting };
                    ERPStore.updateUserPermissions(permissionModalUser.id, next);
                    setPermissionModalUser({ ...permissionModalUser, permissions: next });
                    refreshData();
                  }}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
              </div>

              {/* CRM */}
              <div className="p-3 rounded-xl border border-purple-200 bg-purple-50/40 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-purple-600" />
                  <div>
                    <span className="font-bold text-slate-900 block">{isBN ? 'সিআরএম ও লিড পাইপলাইন (CRM Module)' : 'CRM & Customer Pipeline'}</span>
                    <span className="text-[10px] text-slate-500">
                      {isBN
                        ? 'নতুন লিড এন্ট্রি, সেলস ড্রাইভ ট্র্যাকিং, যোগাযোগ ও গ্রাহক ফলো-আপ কার্যক্রম'
                        : 'Track potential buyers, contact directory, schedule follow-ups and deals pipeline'}
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={permissionModalUser.permissions.crm}
                  onChange={() => {
                    const next = { ...permissionModalUser.permissions, crm: !permissionModalUser.permissions.crm };
                    ERPStore.updateUserPermissions(permissionModalUser.id, next);
                    setPermissionModalUser({ ...permissionModalUser, permissions: next });
                    refreshData();
                  }}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
              </div>

              {/* Secondary Modules */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <label className="p-2.5 rounded-lg border border-slate-200 flex items-center justify-between cursor-pointer hover:bg-slate-50">
                  <span className="font-semibold text-slate-700">{isBN ? 'ক্রয় ও ভেন্ডর (Purchase)' : 'Purchase & Vendors'}</span>
                  <input
                    type="checkbox"
                    checked={permissionModalUser.permissions.purchase}
                    onChange={() => {
                      const next = { ...permissionModalUser.permissions, purchase: !permissionModalUser.permissions.purchase };
                      ERPStore.updateUserPermissions(permissionModalUser.id, next);
                      setPermissionModalUser({ ...permissionModalUser, permissions: next });
                      refreshData();
                    }}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                </label>

                <label className="p-2.5 rounded-lg border border-slate-200 flex items-center justify-between cursor-pointer hover:bg-slate-50">
                  <span className="font-semibold text-slate-700">{isBN ? 'পণ্য ও সেবা (Products)' : 'Product Catalog'}</span>
                  <input
                    type="checkbox"
                    checked={permissionModalUser.permissions.products}
                    onChange={() => {
                      const next = { ...permissionModalUser.permissions, products: !permissionModalUser.permissions.products };
                      ERPStore.updateUserPermissions(permissionModalUser.id, next);
                      setPermissionModalUser({ ...permissionModalUser, permissions: next });
                      refreshData();
                    }}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                </label>

                <label className="p-2.5 rounded-lg border border-slate-200 flex items-center justify-between cursor-pointer hover:bg-slate-50">
                  <span className="font-semibold text-slate-700">{isBN ? 'রিপোর্ট ও বিশ্লেষণ (Reports)' : 'Financial Reports'}</span>
                  <input
                    type="checkbox"
                    checked={permissionModalUser.permissions.reports}
                    onChange={() => {
                      const next = { ...permissionModalUser.permissions, reports: !permissionModalUser.permissions.reports };
                      ERPStore.updateUserPermissions(permissionModalUser.id, next);
                      setPermissionModalUser({ ...permissionModalUser, permissions: next });
                      refreshData();
                    }}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                </label>

                <label className="p-2.5 rounded-lg border border-slate-200 flex items-center justify-between cursor-pointer hover:bg-slate-50">
                  <span className="font-semibold text-slate-700">{isBN ? 'সেটিংস ও ব্যাকআপ (Settings)' : 'Settings & Backups'}</span>
                  <input
                    type="checkbox"
                    checked={permissionModalUser.permissions.settings}
                    onChange={() => {
                      const next = { ...permissionModalUser.permissions, settings: !permissionModalUser.permissions.settings };
                      ERPStore.updateUserPermissions(permissionModalUser.id, next);
                      setPermissionModalUser({ ...permissionModalUser, permissions: next });
                      refreshData();
                    }}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                </label>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                {isBN ? 'পরিবর্তন তাৎক্ষণিকভাবে ডাটাবেজে সেভ হচ্ছে' : 'Changes are saved in real-time'}
              </span>
              <button
                type="button"
                onClick={() => setPermissionModalUser(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl cursor-pointer"
              >
                {isBN ? 'সম্পন্ন (Done)' : 'Done'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
