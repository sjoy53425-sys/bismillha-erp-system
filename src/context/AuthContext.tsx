import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole, ModulePermissions } from '../types';
import { ERPStore } from '../db/dataStore';
import { useToast } from './ToastContext';

interface AuthContextType {
  currentUser: User | null;
  currentRole: UserRole;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isCashier: boolean;
  canAccessFinancials: boolean;
  canAccessSettings: boolean;
  canAccessUserManagement: boolean;
  canAccessBackups: boolean;
  canAccessExpenses: boolean;
  hasPermission: (module: keyof ModulePermissions) => boolean;
  switchUser: (userId: string) => boolean;
  quickLoginAsUser: (userId: string) => { success: boolean; user?: User };
  loginWithPin: (pin: string) => { success: boolean; user?: User; message?: string };
  loginWithPassword: (emailOrPhone: string, password?: string) => { success: boolean; user?: User; message?: string };
  logout: () => void;
  verifyAdminCredentials: (pinOrPassword: string) => boolean;
  allUsers: User[];
  refreshUsers: () => void;
  showCredentialsModal: boolean;
  setShowCredentialsModal: (show: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_STATUS_STORAGE_KEY = 'bismillah_erp_is_authenticated';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [allUsers, setAllUsers] = useState<User[]>(() => ERPStore.getUsers());
  const [currentUserId, setCurrentUserId] = useState<string>(() => {
    return ERPStore.getDB().currentUserId || 'usr-1';
  });
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    const stored = localStorage.getItem(AUTH_STATUS_STORAGE_KEY);
    // If not set, default to true for seamless first load or if previously logged in
    return stored !== 'false';
  });
  const [showCredentialsModal, setShowCredentialsModal] = useState<boolean>(false);

  const { addToast } = useToast();

  const refreshUsers = () => {
    setAllUsers(ERPStore.getUsers());
  };

  useEffect(() => {
    const handleDbUpdate = () => {
      setAllUsers(ERPStore.getUsers());
    };
    window.addEventListener('erp_database_updated', handleDbUpdate);
    return () => window.removeEventListener('erp_database_updated', handleDbUpdate);
  }, []);

  const currentUser = allUsers.find(u => u.id === currentUserId) || allUsers[0] || null;
  const currentRole: UserRole = currentUser?.role || 'Admin';

  const isSuperAdmin = currentRole === 'Super Admin' || currentUser?.isAuthorizedAllFeatures === true;
  const isAdmin = isSuperAdmin || currentRole === 'Admin';
  const isManager = currentRole === 'Manager';
  const isAccountant = currentRole === 'Accountant';
  const isCashier = currentRole === 'Sales Staff';

  const hasPermission = (module: keyof ModulePermissions): boolean => {
    if (!currentUser) return false;
    if (isSuperAdmin || isAdmin) return true;
    return Boolean(currentUser.permissions?.[module]);
  };

  const canAccessFinancials = isAdmin || isAccountant || (isManager && hasPermission('reports'));
  const canAccessSettings = isAdmin || isSuperAdmin;
  const canAccessUserManagement = isAdmin || isSuperAdmin;
  const canAccessBackups = isAdmin || isSuperAdmin;
  const canAccessExpenses = isAdmin || isAccountant || isManager || hasPermission('accounting');

  const switchUser = (userId: string): boolean => {
    const target = allUsers.find(u => u.id === userId);
    if (!target) return false;
    setCurrentUserId(userId);
    ERPStore.updateCurrentUserId(userId);
    addToast({
      type: 'info',
      title: 'User Profile Switched',
      message: `Active session is now ${target.name} (${target.role})`
    });
    return true;
  };

  const quickLoginAsUser = (userId: string) => {
    const target = allUsers.find(u => u.id === userId);
    if (!target) return { success: false };
    setCurrentUserId(userId);
    ERPStore.updateCurrentUserId(userId);
    setIsAuthenticated(true);
    localStorage.setItem(AUTH_STATUS_STORAGE_KEY, 'true');
    ERPStore.addUserAccessLog({
      userId: target.id,
      userName: target.name,
      userRole: target.role,
      action: 'LOGIN',
      details: `Quick Demo Role sign-in (${target.branch})`,
      loginMethod: 'Quick Demo',
      status: 'Success'
    });
    addToast({
      type: 'success',
      title: 'Sign-in Successful',
      message: `Welcome back, ${target.name} (${target.role})`
    });
    return { success: true, user: target };
  };

  const loginWithPin = (pin: string) => {
    const user = allUsers.find(u => u.pinCode === pin);
    if (user) {
      setCurrentUserId(user.id);
      ERPStore.updateCurrentUserId(user.id);
      setIsAuthenticated(true);
      localStorage.setItem(AUTH_STATUS_STORAGE_KEY, 'true');
      ERPStore.addUserAccessLog({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        action: 'LOGIN',
        details: `Quick PIN terminal sign-in (${user.branch})`,
        loginMethod: 'Quick PIN',
        status: 'Success'
      });
      addToast({
        type: 'success',
        title: 'PIN Verified',
        message: `Welcome, ${user.name} (${user.role})`
      });
      return { success: true, user };
    }
    return { success: false, message: 'Invalid 4-digit PIN' };
  };

  const loginWithPassword = (emailOrPhone: string, password?: string) => {
    const cleanQuery = emailOrPhone.trim().toLowerCase();
    const user = allUsers.find(
      u => (u.email.toLowerCase() === cleanQuery || u.phone.replace(/\s+/g, '') === cleanQuery.replace(/\s+/g, '') || u.id.toLowerCase() === cleanQuery)
    );
    if (!user) {
      return { success: false, message: 'User account with this ID/Email/Phone was not found' };
    }
    if (user.password && password && user.password !== password) {
      return { success: false, message: 'Incorrect password. Click "Show My Login ID & Password" below to check.' };
    }
    setCurrentUserId(user.id);
    ERPStore.updateCurrentUserId(user.id);
    setIsAuthenticated(true);
    localStorage.setItem(AUTH_STATUS_STORAGE_KEY, 'true');
    ERPStore.addUserAccessLog({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      action: 'LOGIN',
      details: `Password authenticated sign-in (${user.branch})`,
      loginMethod: 'Password',
      status: 'Success'
    });
    addToast({
      type: 'success',
      title: 'Login Successful',
      message: `Welcome, ${user.name} (${user.role})`
    });
    return { success: true, user };
  };

  const logout = () => {
    setIsAuthenticated(false);
    localStorage.setItem(AUTH_STATUS_STORAGE_KEY, 'false');
    if (currentUser) {
      ERPStore.addUserAccessLog({
        userId: currentUser.id,
        userName: currentUser.name,
        userRole: currentUser.role,
        action: 'LOGOUT',
        details: `User signed out manually`,
        loginMethod: 'Sign Out',
        status: 'Success'
      });
    }
    addToast({
      type: 'info',
      title: 'Signed Out',
      message: 'You have been signed out of Bismillah ERP.'
    });
  };

  const verifyAdminCredentials = (pinOrPassword: string): boolean => {
    const sec = ERPStore.getSettings().sessionSecurityConfig;
    if (sec?.securityPin && pinOrPassword === sec.securityPin) return true;
    if (sec?.securityPassword && pinOrPassword === sec.securityPassword) return true;

    // Check if any admin has this PIN or password
    const adminUser = allUsers.find(
      u => (u.role === 'Super Admin' || u.role === 'Admin') && (u.pinCode === pinOrPassword || u.password === pinOrPassword)
    );
    return Boolean(adminUser);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        currentRole,
        isAuthenticated,
        isAdmin,
        isCashier,
        canAccessFinancials,
        canAccessSettings,
        canAccessUserManagement,
        canAccessBackups,
        canAccessExpenses,
        hasPermission,
        switchUser,
        quickLoginAsUser,
        loginWithPin,
        loginWithPassword,
        logout,
        verifyAdminCredentials,
        allUsers,
        refreshUsers,
        showCredentialsModal,
        setShowCredentialsModal
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
