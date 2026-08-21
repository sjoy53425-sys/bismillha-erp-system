import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  Shield,
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  Lock,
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
  UserCheck,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { User, UserRole, UserStatus, ModulePermissions } from '../../types';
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

export const UserRolesManagement: React.FC = () => {
  const { language } = useLanguage();
  const isBN = language === 'BN';

  const [users, setUsers] = useState<User[]>(() => ERPStore.getUsers());
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [permissionModalUser, setPermissionModalUser] = useState<User | null>(null);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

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

  const [showPassword, setShowPassword] = useState(false);

  const refreshUserList = () => {
    const freshUsers = ERPStore.getUsers();
    setUsers(freshUsers);
  };

  const showToast = (msg: string) => {
    setFeedbackNotice(msg);
    setTimeout(() => setFeedbackNotice(null), 3500);
  };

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
            : `New user "${formData.name}" created successfully!`
        );
      }
      refreshUserList();
      setIsAddModalOpen(false);
      setEditingUser(null);
    } catch (err: any) {
      alert(err.message || 'Operation failed');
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
          ? `আপনি কি নিশ্চিত যে "${user.name}" এর অ্যাকাউন্ট ও সকল এক্সেস মুছে ফেলতে চান?`
          : `Are you sure you want to delete user "${user.name}" and revoke all access?`
      )
    ) {
      try {
        ERPStore.deleteUser(user.id);
        refreshUserList();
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
    refreshUserList();
    showToast(
      isBN
        ? `${user.name} এর জন্য ${moduleKey.toUpperCase()} পারমিশন পরিবর্তিত হয়েছে`
        : `Updated ${moduleKey.toUpperCase()} permission for ${user.name}`
    );
  };

  const handleToggleFullAuthorization = (user: User) => {
    const newState = !user.isAuthorizedAllFeatures;
    ERPStore.authorizeUserAllFeatures(user.id, newState);
    refreshUserList();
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

    return matchesSearch && matchesRole && matchesStatus;
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 space-y-6 text-xs">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                {isBN ? 'ইউজার রোলস ও পারমিশন এক্সেস কন্ট্রোল' : 'User Roles & Module Permissions'}
                <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold border border-blue-200">
                  {users.length} {isBN ? 'জন স্টাফ' : 'Users'}
                </span>
              </h3>
              <p className="text-[11px] text-slate-500">
                {isBN
                  ? 'সেলস, ইনভেন্টরি, একাউন্টিং এবং সিআরএম মডিউলে স্টাফদের পারমিশন ও রোল ম্যানেজ করুন'
                  : 'Add, manage staff accounts and configure granular access switches for Sales, Inventory, Accounting, and CRM.'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {feedbackNotice && (
            <div className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-1.5 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{feedbackNotice}</span>
            </div>
          )}
          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer hover:shadow-md"
          >
            <UserPlus className="w-4 h-4" />
            <span>{isBN ? 'নতুন ইউজার / রোল যোগ করুন' : 'Add New User & Role'}</span>
          </button>
        </div>
      </div>

      {/* Module Legend / Info Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
        <div className="flex items-center gap-2.5 bg-white p-2.5 rounded-lg border border-slate-200/60">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
            <ShoppingCart className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-slate-800 text-[11px] block">{isBN ? 'সেলস মডিউল (Sales)' : 'Sales Access'}</span>
            <span className="text-[10px] text-slate-500">{isBN ? 'ইনভয়েস, কোটেশন, পেমেন্ট ও গ্রাহক' : 'POS, Invoices, Quotations, Return'}</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 bg-white p-2.5 rounded-lg border border-slate-200/60">
          <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
            <Package className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-slate-800 text-[11px] block">{isBN ? 'ইনভেন্টরি (Inventory)' : 'Inventory Access'}</span>
            <span className="text-[10px] text-slate-500">{isBN ? 'স্টক, আইএমইআই, অ্যাডজাস্টমেন্ট' : 'Stock, IMEI/Serial, Low Alert'}</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 bg-white p-2.5 rounded-lg border border-slate-200/60">
          <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
            <Landmark className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-slate-800 text-[11px] block">{isBN ? 'হিসাববিজ্ঞান (Accounting)' : 'Accounting Access'}</span>
            <span className="text-[10px] text-slate-500">{isBN ? 'ক্যাশ ও ব্যাংক, খরচ, লেজার' : 'Cash/Bank, Expenses, Journal, P&L'}</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 bg-white p-2.5 rounded-lg border border-slate-200/60">
          <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-slate-800 text-[11px] block">{isBN ? 'সিআরএম (CRM)' : 'CRM Access'}</span>
            <span className="text-[10px] text-slate-500">{isBN ? 'লিডস পাইপলাইন, ফলো-আপ' : 'Leads Pipeline, Contacts, Activities'}</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder={isBN ? 'নাম, ইমেইল, মোবাইল বা শাখা দিয়ে খুঁজুন...' : 'Search by name, email, phone, branch or role...'}
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 bg-slate-50/50 focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2">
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

          <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 border border-slate-300 rounded-xl">
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="bg-transparent border-0 text-xs font-semibold text-slate-700 focus:ring-0 cursor-pointer"
            >
              <option value="ALL">{isBN ? 'সকল স্ট্যাটাস' : 'All Status'}</option>
              <option value="Active">{isBN ? 'সক্রিয় (Active)' : 'Active'}</option>
              <option value="Pending Approval">{isBN ? 'অপেক্ষারত' : 'Pending'}</option>
              <option value="Suspended">{isBN ? 'স্থগিত (Suspended)' : 'Suspended'}</option>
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
              <th className="py-3 px-3 text-center">{isBN ? 'মডিউল পারমিশন (Sales, Inv, Acc, CRM)' : 'Module Permissions (Sales / Inv / Acc / CRM)'}</th>
              <th className="py-3 px-3 text-center">{isBN ? 'সম্পূর্ণ এক্সেস' : 'Full Access'}</th>
              <th className="py-3 px-3 text-center">{isBN ? 'স্ট্যাটাস' : 'Status'}</th>
              <th className="py-3 px-4 text-right">{isBN ? 'অ্যাকশন' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p>{isBN ? 'কোনো ব্যবহারকারী পাওয়া যায়নি।' : 'No users found matching filter criteria.'}</p>
                </td>
              </tr>
            ) : (
              filteredUsers.map(user => {
                const isSuper = user.role === 'Super Admin' || user.id === 'usr-1';
                return (
                  <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* User Info */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 border border-slate-200 bg-slate-100">
                          {user.avatar ? (
                            <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-bold text-slate-600 bg-slate-200">
                              {user.name.charAt(0)}
                            </div>
                          )}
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
                    </td>

                    {/* Module Permission Toggles (Sales, Inventory, Accounting, CRM) */}
                    <td className="py-3.5 px-3">
                      <div className="flex items-center justify-center gap-1.5">
                        {/* Sales Toggle */}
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

                        {/* Inventory Toggle */}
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

                        {/* Accounting Toggle */}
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

                        {/* CRM Toggle */}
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

                    {/* Full Access Toggle */}
                    <td className="py-3.5 px-3 text-center">
                      <button
                        type="button"
                        disabled={isSuper}
                        onClick={() => handleToggleFullAuthorization(user)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border cursor-pointer transition-colors ${
                          user.isAuthorizedAllFeatures || isSuper
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-300'
                            : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                        }`}
                        title={
                          user.isAuthorizedAllFeatures
                            ? 'User is granted full master access to all features'
                            : 'Click to grant full system access'
                        }
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{user.isAuthorizedAllFeatures || isSuper ? (isBN ? 'অনুমোদিত' : 'Authorized') : (isBN ? 'সীমাবদ্ধ' : 'Restricted')}</span>
                      </button>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-3 text-center">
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
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPermissionModalUser(user)}
                          className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-indigo-200"
                          title={isBN ? 'বিস্তারিত পারমিশন কনফিগারেশন' : 'Configure granular permissions'}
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

      {/* Detailed Granular Permission Modal for a single user */}
      {permissionModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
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
                  <p className="text-[11px] text-slate-500">{isBN ? 'মডিউলভিত্তিক এক্সেস পারমিশন নিয়ন্ত্রণ' : 'Granular Module Access Matrix'}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPermissionModalUser(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
              {/* Primary 4 Core Modules */}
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
                    refreshUserList();
                  }}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
              </div>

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
                    refreshUserList();
                  }}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
              </div>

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
                    refreshUserList();
                  }}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
              </div>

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
                    refreshUserList();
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
                      refreshUserList();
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
                      refreshUserList();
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
                      refreshUserList();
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
                      refreshUserList();
                    }}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                </label>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                {isBN ? 'পরিবর্তন তাৎক্ষণিকভাবে ডাটাবেজে সেভ হচ্ছে' : 'Changes are automatically saved in real time'}
              </span>
              <button
                type="button"
                onClick={() => setPermissionModalUser(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl"
              >
                {isBN ? 'সম্পন্ন (Done)' : 'Done'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit User Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[92vh] overflow-y-auto">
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
                        : `Edit User Profile & Role: ${editingUser.name}`
                      : isBN
                      ? 'নতুন ব্যবহারকারী ও রোল যোগ করুন'
                      : 'Add New Staff User & Assign Role'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {isBN
                      ? 'ব্যক্তিগত বিবরণ, রোল এবং মডিউলভিত্তিক এক্সেস পারমিশন কনফিগার করুন'
                      : 'Provide contact credentials, role assignment, and customize module permissions.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingUser(null);
                }}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-4">
              {/* Avatar Selection */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">{isBN ? 'প্রোফাইল অবতার নির্বাচন' : 'Choose Profile Avatar'}</label>
                <div className="flex items-center gap-3">
                  {PRESET_AVATARS.map((av, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, avatar: av }))}
                      className={`w-10 h-10 rounded-full overflow-hidden border-2 transition-all cursor-pointer ${
                        formData.avatar === av
                          ? 'border-blue-600 ring-2 ring-blue-400 scale-105'
                          : 'border-slate-200 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={av} alt="Avatar option" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Basic Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isBN ? 'পুরো নাম *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Tanvir Hasan"
                    className="w-full p-2.5 border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isBN ? 'ইমেইল অ্যাড্রেস *' : 'Email Address *'}
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="e.g. tanvir@bismillah.bd"
                    className="w-full p-2.5 border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isBN ? 'মোবাইল নম্বর' : 'Phone Number'}
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={e => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="+880 1711-XXXXXX"
                    className="w-full p-2.5 border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isBN ? 'ইউজার রোল *' : 'User Role *'}
                  </label>
                  <select
                    value={formData.role}
                    onChange={e => handleRolePresetApply(e.target.value as UserRole)}
                    className="w-full p-2.5 border border-slate-300 rounded-xl text-slate-900 font-bold focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    <option value="Super Admin">Super Admin (Full Access)</option>
                    <option value="Admin">Admin</option>
                    <option value="Manager">Manager</option>
                    <option value="Sales Staff">Sales Staff</option>
                    <option value="Accountant">Accountant</option>
                    <option value="Inventory Manager">Inventory Manager</option>
                    <option value="Auditor / Viewer">Auditor / Viewer</option>
                    <option value="Custom">Custom Role</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isBN ? 'শাখা / লোকেশন' : 'Assigned Branch'}
                  </label>
                  <select
                    value={formData.branch}
                    onChange={e => setFormData(prev => ({ ...prev, branch: e.target.value }))}
                    className="w-full p-2.5 border border-slate-300 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    {BRANCHES.map(b => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Authentication Credentials */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-blue-600" />
                    {isBN ? '৪-ডিজিট দ্রুত লগইন পিন (Quick PIN)' : 'Quick Login PIN (4 Digits)'}
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={formData.pinCode}
                    onChange={e => setFormData(prev => ({ ...prev, pinCode: e.target.value }))}
                    placeholder="2233"
                    className="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold text-slate-900 bg-white"
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {isBN ? 'পিওএস কাউন্টারে দ্রুত আনলক ও লগইনের জন্য' : 'For fast login on POS barcode counters'}
                  </p>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-blue-600" />
                    {isBN ? 'লগইন পাসওয়ার্ড' : 'Login Password'}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={e => setFormData(prev => ({ ...prev, password: e.target.value }))}
                      placeholder="Enter password"
                      className="w-full p-2 pr-8 border border-slate-300 rounded-lg font-mono text-slate-900 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Module Permissions Matrix Header */}
              <div className="pt-2">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <div className="flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-blue-600" />
                    <h4 className="font-bold text-slate-900 text-xs">
                      {isBN ? 'মডিউল পারমিশন টগলসমূহ' : 'Module Permissions Toggles'}
                    </h4>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleAllPermissions(true)}
                      className="px-2 py-0.5 text-[10px] font-bold bg-blue-50 text-blue-600 hover:bg-blue-100 rounded border border-blue-200 cursor-pointer"
                    >
                      {isBN ? 'সকল পারমিশন দিন' : 'Grant All'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleAllPermissions(false)}
                      className="px-2 py-0.5 text-[10px] font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 rounded border border-slate-200 cursor-pointer"
                    >
                      {isBN ? 'সকল পারমিশন বন্ধ করুন' : 'Clear All'}
                    </button>
                  </div>
                </div>

                {/* Core 4 Module Toggles Requested */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3">
                  {/* Sales Toggle */}
                  <label
                    className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      formData.permissions.sales
                        ? 'bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-400/30'
                        : 'bg-slate-50 border-slate-200 opacity-80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold ${
                          formData.permissions.sales ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block">{isBN ? 'বিক্রয় মডিউল (Sales)' : 'Sales Module Access'}</span>
                        <span className="text-[10px] text-slate-500">
                          {isBN ? 'ইনভয়েস, কোটেশন, গ্রাহক তালিকা' : 'Invoices, POS, Quotations, Return'}
                        </span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={formData.permissions.sales}
                      onChange={() => handleTogglePermission('sales')}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </label>

                  {/* Inventory Toggle */}
                  <label
                    className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      formData.permissions.inventory
                        ? 'bg-blue-50/70 border-blue-300 ring-1 ring-blue-400/30'
                        : 'bg-slate-50 border-slate-200 opacity-80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold ${
                          formData.permissions.inventory ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        <Package className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block">{isBN ? 'ইনভেন্টরি মডিউল (Inventory)' : 'Inventory Module Access'}</span>
                        <span className="text-[10px] text-slate-500">
                          {isBN ? 'স্টক ব্যালেন্স, আইএমইআই, অ্যালার্ট' : 'Stock List, IMEI Tracking, Stock Adjustment'}
                        </span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={formData.permissions.inventory}
                      onChange={() => handleTogglePermission('inventory')}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </label>

                  {/* Accounting Toggle */}
                  <label
                    className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      formData.permissions.accounting
                        ? 'bg-amber-50/70 border-amber-300 ring-1 ring-amber-400/30'
                        : 'bg-slate-50 border-slate-200 opacity-80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold ${
                          formData.permissions.accounting ? 'bg-amber-600 text-white' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        <Landmark className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block">{isBN ? 'হিসাববিজ্ঞান (Accounting)' : 'Accounting Module Access'}</span>
                        <span className="text-[10px] text-slate-500">
                          {isBN ? 'ক্যাশ ও ব্যাংক, খরচ, জাবেদা' : 'Chart of Accounts, Cash/Bank, Expenses, P&L'}
                        </span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={formData.permissions.accounting}
                      onChange={() => handleTogglePermission('accounting')}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </label>

                  {/* CRM Toggle */}
                  <label
                    className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      formData.permissions.crm
                        ? 'bg-purple-50/70 border-purple-300 ring-1 ring-purple-400/30'
                        : 'bg-slate-50 border-slate-200 opacity-80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold ${
                          formData.permissions.crm ? 'bg-purple-600 text-white' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block">{isBN ? 'সিআরএম মডিউল (CRM)' : 'CRM Module Access'}</span>
                        <span className="text-[10px] text-slate-500">
                          {isBN ? 'লিডস পাইপলাইন, ফলো-আপ' : 'Leads Pipeline, Contacts, Activities'}
                        </span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={formData.permissions.crm}
                      onChange={() => handleTogglePermission('crm')}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </label>
                </div>

                {/* Secondary Toggles */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2.5">
                  <label className="p-2 rounded-lg border border-slate-200 flex items-center justify-between text-[11px] cursor-pointer hover:bg-slate-50">
                    <span className="text-slate-700 font-medium">Purchases</span>
                    <input
                      type="checkbox"
                      checked={formData.permissions.purchase}
                      onChange={() => handleTogglePermission('purchase')}
                      className="w-3.5 h-3.5 rounded text-blue-600"
                    />
                  </label>
                  <label className="p-2 rounded-lg border border-slate-200 flex items-center justify-between text-[11px] cursor-pointer hover:bg-slate-50">
                    <span className="text-slate-700 font-medium">Products</span>
                    <input
                      type="checkbox"
                      checked={formData.permissions.products}
                      onChange={() => handleTogglePermission('products')}
                      className="w-3.5 h-3.5 rounded text-blue-600"
                    />
                  </label>
                  <label className="p-2 rounded-lg border border-slate-200 flex items-center justify-between text-[11px] cursor-pointer hover:bg-slate-50">
                    <span className="text-slate-700 font-medium">Reports</span>
                    <input
                      type="checkbox"
                      checked={formData.permissions.reports}
                      onChange={() => handleTogglePermission('reports')}
                      className="w-3.5 h-3.5 rounded text-blue-600"
                    />
                  </label>
                  <label className="p-2 rounded-lg border border-slate-200 flex items-center justify-between text-[11px] cursor-pointer hover:bg-slate-50">
                    <span className="text-slate-700 font-medium">Settings</span>
                    <input
                      type="checkbox"
                      checked={formData.permissions.settings}
                      onChange={() => handleTogglePermission('settings')}
                      className="w-3.5 h-3.5 rounded text-blue-600"
                    />
                  </label>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">{isBN ? 'এক্সেস নোট বা পদবি বিবরণ' : 'Access Notes & Responsibilities'}</label>
                <input
                  type="text"
                  value={formData.accessNotes}
                  onChange={e => setFormData(prev => ({ ...prev, accessNotes: e.target.value }))}
                  placeholder="e.g. Authorized to issue cash receipts and manage showroom stock"
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
                />
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingUser(null);
                  }}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  {isBN ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingUser ? (isBN ? 'আপডেট সেভ করুন' : 'Save Changes') : (isBN ? 'ইউজার তৈরি করুন' : 'Create User Account')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
