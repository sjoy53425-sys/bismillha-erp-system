import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Shield,
  ShieldCheck,
  Plus,
  Edit2,
  Trash2,
  Power,
  Users,
  Check,
  X,
  Sliders,
  Sparkles,
  AlertTriangle,
  Search,
  CheckCircle2,
  Copy,
  Lock,
  Layers
} from 'lucide-react';
import { RoleDefinition, User, ModulePermissions } from '../../../types';
import { RoleEditModal } from './RoleEditModal';
import { ConfirmActionModal, ConfirmActionConfig } from './ConfirmActionModal';
import { ERPStore } from '../../../db/dataStore';

interface RoleManagerProps {
  roles: RoleDefinition[];
  users: User[];
  onRefresh: () => void;
  showToast: (msg: string) => void;
}

const MODULE_KEYS: Array<{ key: keyof ModulePermissions; label: string }> = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'sales', label: 'Sales & POS' },
  { key: 'purchase', label: 'Purchases' },
  { key: 'products', label: 'Products' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'accounting', label: 'Accounts' },
  { key: 'crm', label: 'CRM / Leads' },
  { key: 'reports', label: 'Reports' },
  { key: 'settings', label: 'Settings' },
  { key: 'backups', label: 'Backups' },
  { key: 'userManagement', label: 'User Admin' }
];

const COLOR_MAP: Record<string, { bg: string; text: string; border: string; badge: string }> = {
  purple: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', badge: 'bg-purple-100 text-purple-800' },
  blue: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', badge: 'bg-blue-100 text-blue-800' },
  indigo: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', badge: 'bg-indigo-100 text-indigo-800' },
  emerald: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', badge: 'bg-emerald-100 text-emerald-800' },
  amber: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', badge: 'bg-amber-100 text-amber-800' },
  cyan: { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200', badge: 'bg-cyan-100 text-cyan-800' },
  rose: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', badge: 'bg-rose-100 text-rose-800' },
  slate: { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200', badge: 'bg-slate-100 text-slate-800' },
  teal: { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200', badge: 'bg-teal-100 text-teal-800' }
};

export const RoleManager: React.FC<RoleManagerProps> = ({
  roles,
  users,
  onRefresh,
  showToast
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Active' | 'Inactive'>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'SYSTEM' | 'CUSTOM'>('ALL');

  // Modal states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<RoleDefinition | null>(null);

  // Confirm Modal state
  const [confirmConfig, setConfirmConfig] = useState<ConfirmActionConfig>({
    isOpen: false,
    type: 'general',
    title: '',
    message: '',
    confirmText: '',
    onConfirm: () => {},
    onCancel: () => setConfirmConfig((prev) => ({ ...prev, isOpen: false }))
  });

  const getAssignedUsers = (roleName: string) => {
    return users.filter((u) => u.role === roleName);
  };

  const handleOpenCreateModal = () => {
    setSelectedRole(null);
    setIsEditModalOpen(true);
  };

  const handleOpenEditModal = (role: RoleDefinition) => {
    setSelectedRole(role);
    setIsEditModalOpen(true);
  };

  // Safe In-App Confirmation for Deactivating / Activating Role
  const handleToggleRoleStatus = (role: RoleDefinition) => {
    if (role.name === 'Super Admin') {
      showToast('Super Admin role cannot be deactivated.');
      return;
    }

    const nextStatus = role.status === 'Active' ? 'Inactive' : 'Active';
    const assignedCount = getAssignedUsers(role.name).length;

    setConfirmConfig({
      isOpen: true,
      type: 'toggle_role_status',
      title: nextStatus === 'Active' ? 'Activate System Role' : 'Deactivate System Role',
      message:
        nextStatus === 'Active'
          ? `Do you want to re-activate the role "${role.name}"? Staff assigned to this role can access their configured modules.`
          : `Are you sure you want to deactivate the role "${role.name}"? It will be marked as inactive.`,
      confirmText: nextStatus === 'Active' ? 'Activate Role' : 'Deactivate Role',
      cancelText: 'Cancel',
      isDestructive: nextStatus === 'Inactive',
      metadata: {
        itemName: role.name,
        itemType: 'Role',
        warningNote:
          assignedCount > 0
            ? `There are currently ${assignedCount} staff member(s) assigned to this role.`
            : undefined
      },
      onConfirm: () => {
        try {
          ERPStore.setRoleStatus(role.id, nextStatus);
          onRefresh();
          showToast(
            nextStatus === 'Active'
              ? `Role "${role.name}" is now Active.`
              : `Role "${role.name}" has been deactivated.`
          );
        } catch (err: any) {
          showToast(err.message || 'Action failed');
        }
        setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
      },
      onCancel: () => setConfirmConfig((prev) => ({ ...prev, isOpen: false }))
    });
  };

  // Safe In-App Confirmation for Deleting Role
  const handleDeleteRole = (role: RoleDefinition) => {
    if (role.isSystemRole && (role.name === 'Super Admin' || role.name === 'Admin')) {
      showToast(`Core system role "${role.name}" cannot be deleted.`);
      return;
    }

    const assignedCount = getAssignedUsers(role.name).length;

    setConfirmConfig({
      isOpen: true,
      type: 'delete_role',
      title: 'Delete Custom Role',
      message: `Are you sure you want to permanently delete the role "${role.name}"?`,
      confirmText: 'Delete Role',
      cancelText: 'Keep Role',
      isDestructive: true,
      metadata: {
        itemName: role.name,
        itemType: 'Role',
        warningNote:
          assignedCount > 0
            ? `${assignedCount} user(s) currently with this role will be automatically reassigned to "Sales Staff".`
            : undefined
      },
      onConfirm: () => {
        try {
          ERPStore.deleteRole(role.id, 'Sales Staff');
          onRefresh();
          showToast(`Role "${role.name}" was deleted successfully.`);
        } catch (err: any) {
          showToast(err.message || 'Deletion failed');
        }
        setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
      },
      onCancel: () => setConfirmConfig((prev) => ({ ...prev, isOpen: false }))
    });
  };

  // Filtered Roles
  const filteredRoles = roles.filter((role) => {
    const matchesSearch =
      role.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (role.description && role.description.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus =
      statusFilter === 'ALL' || role.status === statusFilter;

    const matchesType =
      typeFilter === 'ALL' ||
      (typeFilter === 'SYSTEM' && role.isSystemRole) ||
      (typeFilter === 'CUSTOM' && !role.isSystemRole);

    return matchesSearch && matchesStatus && matchesType;
  });

  return (
    <div className="space-y-6">
      {/* Header with Search and Actions */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Roles & Permission Control
              </h2>
              <p className="text-xs text-slate-500">
                Manage organization roles, granular 11-module security policies, and access tiers
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="w-full md:w-auto px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-sm font-bold shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Role</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search roles by name or purpose..."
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

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1 rounded-lg transition-all ${
                statusFilter === 'ALL' ? 'bg-white text-blue-600 shadow-xs font-bold' : 'hover:text-slate-900'
              }`}
            >
              All Status
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('Active')}
              className={`px-3 py-1 rounded-lg transition-all ${
                statusFilter === 'Active' ? 'bg-white text-emerald-600 shadow-xs font-bold' : 'hover:text-slate-900'
              }`}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('Inactive')}
              className={`px-3 py-1 rounded-lg transition-all ${
                statusFilter === 'Inactive' ? 'bg-white text-rose-600 shadow-xs font-bold' : 'hover:text-slate-900'
              }`}
            >
              Inactive
            </button>
          </div>

          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => setTypeFilter('ALL')}
              className={`px-3 py-1 rounded-lg transition-all ${
                typeFilter === 'ALL' ? 'bg-white text-blue-600 shadow-xs font-bold' : 'hover:text-slate-900'
              }`}
            >
              All Types
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter('SYSTEM')}
              className={`px-3 py-1 rounded-lg transition-all ${
                typeFilter === 'SYSTEM' ? 'bg-white text-indigo-600 shadow-xs font-bold' : 'hover:text-slate-900'
              }`}
            >
              Core
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter('CUSTOM')}
              className={`px-3 py-1 rounded-lg transition-all ${
                typeFilter === 'CUSTOM' ? 'bg-white text-indigo-600 shadow-xs font-bold' : 'hover:text-slate-900'
              }`}
            >
              Custom
            </button>
          </div>
        </div>
      </div>

      {/* Role Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredRoles.map((role) => {
          const assignedUsers = getAssignedUsers(role.name);
          const theme = COLOR_MAP[role.color] || COLOR_MAP.blue;
          const activeModulesCount = Object.values(role.permissions || {}).filter(Boolean).length;
          const isDeactivated = role.status === 'Inactive';

          return (
            <motion.div
              key={role.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`bg-white rounded-2xl border transition-all duration-200 overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md ${
                isDeactivated ? 'border-slate-300 opacity-75 bg-slate-50/50' : 'border-slate-200'
              }`}
            >
              {/* Card Top */}
              <div className="p-5">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <span className={`p-2.5 rounded-xl border ${theme.bg} ${theme.text} ${theme.border}`}>
                      <Shield className="w-5 h-5" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-slate-900 text-base">
                          {role.name}
                        </h3>
                        {role.isSystemRole && (
                          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                            Core
                          </span>
                        )}
                      </div>
                      <span className={`inline-block mt-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        isDeactivated
                          ? 'bg-rose-100 text-rose-700 border border-rose-200'
                          : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                      }`}>
                        {isDeactivated ? 'Inactive / Disabled' : 'Active Role'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Edit button */}
                    <button
                      type="button"
                      title="Edit role details & permissions"
                      onClick={() => handleOpenEditModal(role)}
                      className="p-2 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors border border-slate-200"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>

                    {/* Deactivate / Activate button */}
                    {role.name !== 'Super Admin' && (
                      <button
                        type="button"
                        title={isDeactivated ? 'Activate Role' : 'Deactivate Role'}
                        onClick={() => handleToggleRoleStatus(role)}
                        className={`p-2 rounded-xl transition-colors border ${
                          isDeactivated
                            ? 'text-emerald-600 hover:bg-emerald-50 border-emerald-200'
                            : 'text-amber-600 hover:bg-amber-50 border-slate-200'
                        }`}
                      >
                        <Power className="w-4 h-4" />
                      </button>
                    )}

                    {/* Delete button (for custom or non-core roles) */}
                    {!role.isSystemRole && (
                      <button
                        type="button"
                        title="Delete custom role"
                        onClick={() => handleDeleteRole(role)}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors border border-slate-200"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2 min-h-[32px]">
                  {role.description || 'No description provided for this role.'}
                </p>

                {/* Assigned Users Count */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <Users className="w-4 h-4 text-slate-400" />
                    <span>
                      {assignedUsers.length} Staff Member{assignedUsers.length === 1 ? '' : 's'} Assigned
                    </span>
                  </div>

                  <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                    {activeModulesCount}/11 Modules
                  </span>
                </div>

                {/* Permission Tags Matrix */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {MODULE_KEYS.map((m) => {
                    const hasAccess = Boolean(role.permissions?.[m.key]);
                    return (
                      <span
                        key={m.key}
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                          hasAccess
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold'
                            : 'bg-slate-50 text-slate-400 border-slate-200 line-through opacity-60'
                        }`}
                      >
                        {hasAccess ? '✓' : '×'} {m.label}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Card Footer: Quick Actions */}
              <div className="p-3 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => handleOpenEditModal(role)}
                  className="font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Configure Permissions</span>
                </button>

                <span className="text-[11px] text-slate-400">
                  {role.updatedAt ? `Updated ${role.updatedAt}` : `Created ${role.createdAt}`}
                </span>
              </div>
            </motion.div>
          );
        })}

        {filteredRoles.length === 0 && (
          <div className="col-span-full p-12 bg-white rounded-2xl border border-slate-200 text-center">
            <Shield className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">No roles matched your search</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Try adjusting your search terms or filters, or create a new custom role.
            </p>
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="mt-4 px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm hover:bg-blue-700"
            >
              + Create New Role
            </button>
          </div>
        )}
      </div>

      {/* Role Edit Modal */}
      <RoleEditModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        role={selectedRole}
        onSaveSuccess={(roleName) => {
          onRefresh();
          showToast(`Role "${roleName}" was saved successfully!`);
        }}
      />

      {/* Confirm Action In-App Modal */}
      <ConfirmActionModal {...confirmConfig} />
    </div>
  );
};
