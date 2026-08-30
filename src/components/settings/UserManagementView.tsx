import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Users,
  Shield,
  ShieldCheck,
  UserPlus,
  History,
  KeyRound,
  Lock,
  Layers,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Power,
  XCircle,
  Building,
  UserX,
  UserCheck
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { User, RoleDefinition, UserAccessLog } from '../../types';
import { UserTable } from './user-management/UserTable';
import { RoleManager } from './user-management/RoleManager';
import { UserAuditLogs } from './user-management/UserAuditLogs';
import { RoleEditModal } from './user-management/RoleEditModal';
import { useLanguage } from '../../context/LanguageContext';

interface UserManagementViewProps {
  initialTab?: 'users' | 'roles' | 'logs';
}

export const UserManagementView: React.FC<UserManagementViewProps> = ({
  initialTab = 'users'
}) => {
  const { language } = useLanguage();
  const isBN = language === 'BN';
  const [activeTab, setActiveTab] = useState<'users' | 'roles' | 'logs'>(initialTab);
  const [users, setUsers] = useState<User[]>(() => ERPStore.getUsers());
  const [roles, setRoles] = useState<RoleDefinition[]>(() => ERPStore.getRoles());
  const [logs, setLogs] = useState<UserAccessLog[]>(() => ERPStore.getUserAccessLogs());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Quick Role Creation Modal trigger from UserTable
  const [isQuickCreateRoleOpen, setIsQuickCreateRoleOpen] = useState(false);

  const refreshData = () => {
    setUsers(ERPStore.getUsers());
    setRoles(ERPStore.getRoles());
    setLogs(ERPStore.getUserAccessLogs());
  };

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const handleDbUpdate = () => {
      refreshData();
    };
    window.addEventListener('erp_database_updated', handleDbUpdate);
    return () => window.removeEventListener('erp_database_updated', handleDbUpdate);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Metrics
  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.status === 'Active').length;
  const inactiveUsers = users.filter((u) => u.status === 'Inactive' || u.status === 'Suspended').length;
  const fullAuthorizedUsers = users.filter((u) => u.isAuthorizedAllFeatures || u.role === 'Super Admin').length;
  const totalRoles = roles.length;

  return (
    <div className="space-y-6 pb-12">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 right-6 z-50 bg-slate-900 text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-3 text-sm font-semibold"
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Header & Overview Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Stat 1: Total Users */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 flex-shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{totalUsers}</div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {isBN ? 'মোট স্টাফ একাউন্ট' : 'Total Staff Users'}
            </div>
            <div className="text-[11px] text-emerald-600 font-bold mt-0.5">
              {activeUsers} Active Staff
            </div>
          </div>
        </div>

        {/* Stat 2: Active System Roles */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex-shrink-0">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{totalRoles}</div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {isBN ? 'সিস্টেম রোল ও পদবী' : 'System & Custom Roles'}
            </div>
            <div className="text-[11px] text-indigo-600 font-bold mt-0.5">
              11 Module Policies
            </div>
          </div>
        </div>

        {/* Stat 3: Full Master Authorization */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-purple-50 text-purple-600 border border-purple-100 flex-shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{fullAuthorizedUsers}</div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {isBN ? 'সুপার এক্সেস স্টাফ' : 'Master Authorized'}
            </div>
            <div className="text-[11px] text-purple-600 font-bold mt-0.5">
              Unrestricted Access
            </div>
          </div>
        </div>

        {/* Stat 4: Deactivated Staff */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 flex-shrink-0">
            <UserX className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{inactiveUsers}</div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {isBN ? 'নিষ্ক্রিয় / সাসপেন্ড' : 'Deactivated Accounts'}
            </div>
            <div className="text-[11px] text-amber-600 font-bold mt-0.5">
              Access Restricted
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            activeTab === 'users'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>{isBN ? 'ব্যবহারকারী তালিকা ও নিয়ন্ত্রণ' : 'Staff Accounts & Access'}</span>
          <span className={`px-2 py-0.5 rounded-full text-xs ${
            activeTab === 'users' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600'
          }`}>
            {totalUsers}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('roles')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            activeTab === 'roles'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>{isBN ? 'রোল ও পারমিশন পলিসি' : 'Roles & Permissions Matrix'}</span>
          <span className={`px-2 py-0.5 rounded-full text-xs ${
            activeTab === 'roles' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600'
          }`}>
            {totalRoles}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('logs')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            activeTab === 'logs'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <History className="w-4 h-4" />
          <span>{isBN ? 'নিরাপত্তা ও অ্যাক্সেস অডিট লগ' : 'Security & Access Logs'}</span>
          <span className={`px-2 py-0.5 rounded-full text-xs ${
            activeTab === 'logs' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600'
          }`}>
            {logs.length}
          </span>
        </button>
      </div>

      {/* Main Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'users' && (
          <motion.div
            key="users-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            <UserTable
              users={users}
              roles={roles}
              onRefresh={refreshData}
              showToast={showToast}
              onOpenCreateRoleModal={() => setIsQuickCreateRoleOpen(true)}
            />
          </motion.div>
        )}

        {activeTab === 'roles' && (
          <motion.div
            key="roles-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            <RoleManager
              roles={roles}
              users={users}
              onRefresh={refreshData}
              showToast={showToast}
            />
          </motion.div>
        )}

        {activeTab === 'logs' && (
          <motion.div
            key="logs-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            <UserAuditLogs logs={logs} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Role Creation Modal */}
      <RoleEditModal
        isOpen={isQuickCreateRoleOpen}
        onClose={() => setIsQuickCreateRoleOpen(false)}
        role={null}
        onSaveSuccess={(roleName) => {
          refreshData();
          showToast(`New role "${roleName}" was created successfully!`);
        }}
      />
    </div>
  );
};
