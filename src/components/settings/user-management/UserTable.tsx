import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  User,
  Shield,
  ShieldCheck,
  Edit2,
  Trash2,
  Power,
  Search,
  Check,
  X,
  KeyRound,
  Eye,
  EyeOff,
  Building,
  Phone,
  Mail,
  UserPlus,
  Sliders,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Lock,
  UserX,
  UserCheck
} from 'lucide-react';
import { User as UserType, RoleDefinition, UserStatus, ModulePermissions } from '../../../types';
import { UserEditModal } from './UserEditModal';
import { ConfirmActionModal, ConfirmActionConfig } from './ConfirmActionModal';
import { ERPStore } from '../../../db/dataStore';

interface UserTableProps {
  users: UserType[];
  roles: RoleDefinition[];
  onRefresh: () => void;
  showToast: (msg: string) => void;
  onOpenCreateRoleModal: () => void;
}

export const UserTable: React.FC<UserTableProps> = ({
  users,
  roles,
  onRefresh,
  showToast,
  onOpenCreateRoleModal
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [branchFilter, setBranchFilter] = useState<string>('ALL');

  // Modals state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserType | null>(null);
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});

  // Confirmation Modal
  const [confirmConfig, setConfirmConfig] = useState<ConfirmActionConfig>({
    isOpen: false,
    type: 'general',
    title: '',
    message: '',
    confirmText: '',
    onConfirm: () => {},
    onCancel: () => setConfirmConfig((prev) => ({ ...prev, isOpen: false }))
  });

  const toggleSecretReveal = (userId: string) => {
    setRevealedSecrets((prev) => ({
      ...prev,
      [userId]: !prev[userId]
    }));
  };

  const handleOpenAddUser = () => {
    setSelectedUser(null);
    setIsEditModalOpen(true);
  };

  const handleOpenEditUser = (user: UserType) => {
    setSelectedUser(user);
    setIsEditModalOpen(true);
  };

  // Safe In-App Confirmation for Deactivating / Activating User
  const handleToggleUserStatus = (user: UserType) => {
    if (user.id === 'usr-1' || user.role === 'Super Admin') {
      showToast('The primary Super Administrator account cannot be deactivated.');
      return;
    }

    const nextStatus: UserStatus = user.status === 'Active' ? 'Inactive' : 'Active';
    const isActivating = nextStatus === 'Active';

    setConfirmConfig({
      isOpen: true,
      type: 'toggle_user_status',
      title: isActivating ? 'Activate Staff Account' : 'Deactivate Staff Account',
      message: isActivating
        ? `Are you sure you want to re-activate the account for "${user.name}"? They will regain access to log in and perform assigned duties.`
        : `Are you sure you want to deactivate the account for "${user.name}"? Their login access will be immediately blocked across all terminals.`,
      confirmText: isActivating ? 'Activate User' : 'Deactivate User',
      cancelText: 'Cancel',
      isDestructive: !isActivating,
      metadata: {
        itemName: `${user.name} (${user.email})`,
        itemType: 'Staff User',
        warningNote: !isActivating
          ? 'Deactivating will restrict this staff member from accessing POS, Invoicing, and Inventory.'
          : undefined
      },
      onConfirm: () => {
        try {
          ERPStore.setUserStatus(user.id, nextStatus);
          onRefresh();
          showToast(
            isActivating
              ? `User "${user.name}" is now Active!`
              : `User "${user.name}" has been Deactivated.`
          );
        } catch (err: any) {
          showToast(err.message || 'Status update failed');
        }
        setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
      },
      onCancel: () => setConfirmConfig((prev) => ({ ...prev, isOpen: false }))
    });
  };

  // Safe In-App Two-Step Confirmation for Deleting User
  const handleDeleteUser = (user: UserType) => {
    if (user.id === 'usr-1' || user.role === 'Super Admin') {
      showToast('Cannot delete the primary Super Administrator account.');
      return;
    }

    setConfirmConfig({
      isOpen: true,
      type: 'delete_user',
      title: 'Permanently Delete Staff Account',
      message: `Are you sure you want to permanently delete staff account for "${user.name}"? This action cannot be undone.`,
      confirmText: 'Permanently Remove from Database',
      cancelText: 'Cancel & Keep Account',
      isDestructive: true,
      requireTwoStep: true,
      verificationWord: 'DELETE',
      metadata: {
        itemName: `${user.name} (${user.email})`,
        itemType: 'Staff Account',
        itemDetails: `Role: ${user.role} • Branch: ${user.branch || 'Headquarters'} • ID: ${user.id}`,
        warningNote: 'All login credentials, PINs, access tokens, and linked permissions will be permanently purged from the database.'
      },
      onConfirm: () => {
        try {
          ERPStore.deleteUser(user.id);
          onRefresh();
          showToast(`Staff member "${user.name}" was permanently removed from the database.`);
        } catch (err: any) {
          showToast(err.message || 'Deletion failed');
        }
        setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
      },
      onCancel: () => setConfirmConfig((prev) => ({ ...prev, isOpen: false }))
    });
  };

  // Quick module toggle
  const handleQuickToggleModule = (user: UserType, moduleKey: keyof ModulePermissions) => {
    const updatedPermissions: ModulePermissions = {
      ...user.permissions,
      [moduleKey]: !user.permissions[moduleKey]
    };
    try {
      ERPStore.updateUserPermissions(user.id, updatedPermissions);
      onRefresh();
      showToast(`Updated ${String(moduleKey).toUpperCase()} access for ${user.name}`);
    } catch (err: any) {
      showToast(err.message || 'Permission update failed');
    }
  };

  // Quick master authorization toggle
  const handleToggleFullAuth = (user: UserType) => {
    const nextState = !user.isAuthorizedAllFeatures;
    try {
      ERPStore.authorizeUserAllFeatures(user.id, nextState);
      onRefresh();
      showToast(
        nextState
          ? `Granted Full Master Authorization to ${user.name}`
          : `Revoked Full Master Authorization for ${user.name}`
      );
    } catch (err: any) {
      showToast(err.message || 'Authorization change failed');
    }
  };

  // Extract unique branches
  const branches = Array.from(new Set(users.map((u) => u.branch).filter(Boolean)));

  // Filtered users
  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (user.phone && user.phone.includes(searchQuery)) ||
      (user.branch && user.branch.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesRole = roleFilter === 'ALL' || user.role === roleFilter;
    const matchesStatus = statusFilter === 'ALL' || user.status === statusFilter;
    const matchesBranch = branchFilter === 'ALL' || user.branch === branchFilter;

    return matchesSearch && matchesRole && matchesStatus && matchesBranch;
  });

  return (
    <div className="space-y-6">
      {/* Top Header Controls */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Staff Accounts & Access Controls
            </h2>
            <p className="text-xs text-slate-500">
              Create, edit, activate/deactivate staff, reset PINs/passwords, and configure module rights
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            type="button"
            onClick={handleOpenAddUser}
            className="w-full md:w-auto px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-sm font-bold shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add New Staff Account</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row items-center justify-between gap-3">
        <div className="relative w-full lg:w-96">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by staff name, email, phone, or branch..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-xs text-slate-800"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
            >
              Clear
            </button>
          )}
        </div>

        {/* Dropdown Filters */}
        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="ALL">All Roles ({users.length})</option>
            {roles.map((r) => (
              <option key={r.id} value={r.name}>
                {r.name}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="ALL">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive / Suspended</option>
            <option value="Pending Approval">Pending Approval</option>
          </select>

          {/* Branch Filter */}
          {branches.length > 0 && (
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="ALL">All Branches</option>
              {branches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Staff Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">Staff Member</th>
                <th className="py-3.5 px-4">Role & Authorization</th>
                <th className="py-3.5 px-4">Branch / Location</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Login Credentials & PIN</th>
                <th className="py-3.5 px-4">Module Access</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredUsers.map((user) => {
                const isSuperAdmin = user.role === 'Super Admin' || user.id === 'usr-1';
                const isInactive = user.status === 'Inactive' || user.status === 'Suspended';
                const showSecrets = Boolean(revealedSecrets[user.id]);
                const activeModCount = Object.values(user.permissions || {}).filter(Boolean).length;

                return (
                  <tr
                    key={user.id}
                    className={`hover:bg-slate-50/60 transition-colors ${
                      isInactive ? 'bg-slate-50/40 opacity-75' : ''
                    }`}
                  >
                    {/* User Profile Info */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          {user.avatar ? (
                            <img
                              src={user.avatar}
                              alt={user.name}
                              className="w-10 h-10 rounded-full object-cover border border-slate-200"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center border border-blue-200">
                              {user.name.charAt(0)}
                            </div>
                          )}
                          <span
                            className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
                              user.status === 'Active'
                                ? 'bg-emerald-500'
                                : user.status === 'Pending Approval'
                                ? 'bg-amber-500'
                                : 'bg-rose-500'
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            <span className="truncate">{user.name}</span>
                            {isSuperAdmin && (
                              <span title="Primary System Owner">
                                <ShieldCheck className="w-4 h-4 text-purple-600 flex-shrink-0" />
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5 truncate">
                            <span className="flex items-center gap-1">
                              <Mail className="w-3 h-3 text-slate-400" />
                              {user.email}
                            </span>
                            {user.phone && (
                              <span className="hidden sm:flex items-center gap-1 text-slate-400">
                                • <Phone className="w-3 h-3" /> {user.phone}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Role & Master Authorization */}
                    <td className="py-3.5 px-4">
                      <div className="space-y-1">
                        <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                          {user.role}
                        </span>

                        <div>
                          {user.isAuthorizedAllFeatures ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                              <ShieldCheck className="w-3 h-3" /> Full Master Access
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-500 font-medium">
                              Role Scoped
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Branch */}
                    <td className="py-3.5 px-4 text-xs font-medium text-slate-700">
                      <div className="flex items-center gap-1.5">
                        <Building className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span className="line-clamp-1">{user.branch || 'Main Showroom'}</span>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
                          user.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : user.status === 'Pending Approval'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            user.status === 'Active'
                              ? 'bg-emerald-500'
                              : user.status === 'Pending Approval'
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                        />
                        {user.status}
                      </span>
                    </td>

                    {/* Credentials Preview */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <div className="text-xs font-mono bg-slate-100 px-2 py-1 rounded-md border border-slate-200/80">
                          {showSecrets ? (
                            <div className="space-y-0.5">
                              <div><span className="text-slate-400">Pass:</span> {user.password || '••••••'}</div>
                              <div><span className="text-slate-400">PIN:</span> {user.pinCode || '••••'}</div>
                            </div>
                          ) : (
                            <div className="text-slate-500">
                              Pass: •••••• | PIN: ••••
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleSecretReveal(user.id)}
                          className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
                          title={showSecrets ? 'Hide credentials' : 'Show credentials'}
                        >
                          {showSecrets ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </td>

                    {/* Quick Module Access Toggles */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={user.isAuthorizedAllFeatures}
                          onClick={() => handleQuickToggleModule(user, 'sales')}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                            user.permissions?.sales || user.isAuthorizedAllFeatures
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-400 border-slate-200 line-through'
                          }`}
                          title="Toggle POS & Sales"
                        >
                          Sales
                        </button>
                        <button
                          type="button"
                          disabled={user.isAuthorizedAllFeatures}
                          onClick={() => handleQuickToggleModule(user, 'inventory')}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                            user.permissions?.inventory || user.isAuthorizedAllFeatures
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-400 border-slate-200 line-through'
                          }`}
                          title="Toggle Inventory"
                        >
                          Stock
                        </button>
                        <button
                          type="button"
                          disabled={user.isAuthorizedAllFeatures}
                          onClick={() => handleQuickToggleModule(user, 'accounting')}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                            user.permissions?.accounting || user.isAuthorizedAllFeatures
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-400 border-slate-200 line-through'
                          }`}
                          title="Toggle Accounting"
                        >
                          Accounts
                        </button>
                        <span className="text-[11px] font-semibold text-slate-500 ml-1">
                          ({activeModCount}/11)
                        </span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Edit User Button */}
                        <button
                          type="button"
                          onClick={() => handleOpenEditUser(user)}
                          className="p-2 rounded-xl text-slate-600 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 transition-colors"
                          title="Edit user details, roles, credentials & permissions"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>

                        {/* Deactivate / Activate Button */}
                        {!isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => handleToggleUserStatus(user)}
                            className={`p-2 rounded-xl border transition-colors ${
                              isInactive
                                ? 'text-emerald-600 hover:bg-emerald-50 border-emerald-200'
                                : 'text-amber-600 hover:bg-amber-50 border-slate-200'
                            }`}
                            title={isInactive ? 'Activate staff member' : 'Deactivate staff member'}
                          >
                            <Power className="w-4 h-4" />
                          </button>
                        )}

                        {/* Delete User Button */}
                        {!isSuperAdmin && (
                          <button
                            type="button"
                            id={`delete-user-btn-${user.id}`}
                            onClick={() => handleDeleteUser(user)}
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 transition-colors"
                            title="Delete staff account permanently"
                            aria-label={`Delete user ${user.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <User className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="font-bold text-slate-700">No staff members found</p>
                    <p className="text-xs text-slate-400 mt-0.5">Try searching with a different name or clear filters.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Edit / Add Modal */}
      <UserEditModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        user={selectedUser}
        availableRoles={roles}
        onSaveSuccess={(userName) => {
          onRefresh();
          showToast(`Staff profile for "${userName}" was saved successfully!`);
        }}
        onOpenCreateRoleModal={onOpenCreateRoleModal}
      />

      {/* Action Confirmation Modal (Safe, in-app, non-blocking) */}
      <ConfirmActionModal {...confirmConfig} />
    </div>
  );
};
