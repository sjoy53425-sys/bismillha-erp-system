import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Menu,
  Bell,
  Maximize,
  Minimize,
  Search,
  Globe,
  User,
  LogOut,
  Settings,
  ChevronDown,
  CheckCircle2,
  AlertTriangle,
  Info,
  Camera,
  Database,
  RotateCcw,
  Lock,
  ShieldCheck,
  Sparkles,
  Clock,
  Scan,
  KeyRound,
  Users
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useSessionSecurity } from '../../context/SessionSecurityContext';
import { useAuth } from '../../context/AuthContext';
import { EditProfileModal } from './EditProfileModal';
import { BarcodeScannerModal } from '../common/BarcodeScannerModal';
import { ResetDatabaseModal } from '../common/ResetDatabaseModal';

interface HeaderProps {
  pageTitle: string;
  onToggleSidebar: () => void;
  onMobileOpen: () => void;
  onOpenSearchModal: () => void;
  onNavigate: (route: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  pageTitle,
  onToggleSidebar,
  onMobileOpen,
  onOpenSearchModal,
  onNavigate
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [showResetDbModal, setShowResetDbModal] = useState(false);
  const { language, toggleLanguage, t } = useLanguage();
  const isBN = language === 'BN';
  const { addToast } = useToast();
  const { lockSession, logout: logoutSession, remainingSeconds, resetInactivityTimer, securityConfig } = useSessionSecurity();
  const { logout: authLogout, setShowCredentialsModal, currentUser } = useAuth();

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const formattedCountdown = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const isNearingExpiry = securityConfig.autoLockEnabled && remainingSeconds <= 300;

  const [settings, setSettings] = useState(ERPStore.getSettings());

  useEffect(() => {
    const handleUpdate = () => {
      setSettings(ERPStore.getSettings());
    };
    window.addEventListener('erp_database_updated', handleUpdate);
    return () => window.removeEventListener('erp_database_updated', handleUpdate);
  }, []);

  const userName = settings.userName || 'Shoyaiv Ahmed';
  const userEmail = settings.userEmail || 'shoyaiv@bismillah.bd';
  const userRole = settings.userRole || 'Super Admin';
  const profilePicture = settings.userProfilePicture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=120';

  const userInitials = userName
    .split(' ')
    .map(n => n[0])
    .filter(Boolean)
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'SA';

  const notifications = ERPStore.getNotifications();
  const unreadCount = notifications.filter(n => !n.read).length;

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 sticky top-0 z-30 px-4 flex items-center justify-between">
      {/* Left side: Mobile Toggle, Desktop Toggle, Page Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMobileOpen}
          className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg lg:hidden"
          title="Open Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          onClick={onToggleSidebar}
          className="hidden lg:flex p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
          title="Collapse Sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <h1 className="text-xl font-bold text-slate-800 tracking-tight ml-1 capitalize">
          {pageTitle}
        </h1>
      </div>

      {/* Center Search bar button */}
      <div className="hidden md:flex items-center">
        <button
          onClick={onOpenSearchModal}
          className="flex items-center gap-3 px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200/70 border border-slate-200 rounded-full text-slate-500 text-xs font-medium w-64 transition-all"
        >
          <Search className="w-4 h-4 text-slate-400" />
          <span className="flex-1 text-left">Search IMEIs, Invoices, Customers...</span>
          <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[10px] text-slate-400 font-mono shadow-2xs">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right side controls */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Mobile Search Button */}
        <button
          onClick={onOpenSearchModal}
          className="p-2 text-slate-600 hover:bg-slate-100 rounded-full md:hidden"
        >
          <Search className="w-5 h-5" />
        </button>

        {/* Session Expiry Countdown Widget */}
        {isNearingExpiry && (
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-300 px-3 py-1.5 rounded-xl shadow-xs animate-pulse">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-[10px] uppercase font-bold text-amber-800 leading-none">Session Expiring</span>
              <span className="text-xs font-mono font-extrabold text-amber-900">{formattedCountdown}</span>
            </div>
            <span className="sm:hidden text-xs font-mono font-extrabold text-amber-900">{formattedCountdown}</span>
            <button
              type="button"
              onClick={resetInactivityTimer}
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-2.5 py-1 rounded-lg text-[10px] uppercase tracking-wide transition-colors cursor-pointer shadow-2xs"
            >
              Extend
            </button>
          </div>
        )}

        {/* Quick Camera Barcode / IMEI Scanner */}
        <button
          onClick={() => setShowScannerModal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors shadow-2xs"
          title="Scan Barcode / QR / IMEI with Camera"
        >
          <Scan className="w-4 h-4 text-blue-600 animate-pulse" />
          <span className="hidden md:inline">Scan Barcode</span>
        </button>

        {/* Language Selector */}
        <div className="relative">
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200/80 rounded-lg border border-slate-200 transition-colors shadow-2xs"
            title="Switch Language (English / বাংলা)"
          >
            <span className="text-sm">{language === 'EN' ? '🇺🇸' : '🇧🇩'}</span>
            <span>{language === 'EN' ? 'English' : 'বাংলা'}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 text-slate-600 hover:bg-slate-100 rounded-full relative transition-colors"
            title="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white" />
            )}
          </button>

          {/* Notifications Dropdown */}
          <AnimatePresence>
            {showNotifications && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="absolute right-0 mt-2 w-80 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200/90 py-2 z-50 overflow-hidden"
              >
                <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                    <span className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">
                      Notifications ({unreadCount})
                    </span>
                  </div>
                  <button
                    onClick={() => setShowNotifications(false)}
                    className="text-xs text-blue-600 font-bold hover:underline"
                  >
                    Close
                  </button>
                </div>

                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 custom-scrollbar">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-400">
                      No new notifications
                    </div>
                  ) : (
                    notifications.map(n => (
                      <div
                        key={n.id}
                        onClick={() => {
                          ERPStore.markNotificationRead(n.id);
                          if (n.type === 'warning' || n.title.toLowerCase().includes('stock')) {
                            onNavigate('inv-low-stock');
                            setShowNotifications(false);
                          }
                        }}
                        className={`p-3 text-xs flex gap-3 hover:bg-slate-50 cursor-pointer transition-colors ${
                          !n.read ? 'bg-blue-50/40 font-medium' : ''
                        }`}
                      >
                        {n.type === 'warning' ? (
                          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        ) : n.type === 'success' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        ) : (
                          <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <p className="text-slate-800 font-semibold">{n.title}</p>
                          <p className="text-slate-500 mt-0.5">{n.message}</p>
                          <span className="text-[10px] text-slate-400 mt-1 block">
                            {n.date}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Fullscreen Button */}
        <button
          onClick={toggleFullscreen}
          className="p-2 text-slate-600 hover:bg-slate-100 rounded-full hidden sm:flex transition-colors"
          title="Toggle Fullscreen"
        >
          {isFullscreen ? (
            <Minimize className="w-5 h-5" />
          ) : (
            <Maximize className="w-5 h-5" />
          )}
        </button>

        {/* Login Credentials Quick Trigger */}
        <button
          onClick={() => setShowCredentialsModal(true)}
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100/80 text-amber-900 border border-amber-300 text-xs font-bold transition-all cursor-pointer shadow-2xs"
          title="Show My Login ID & Password"
        >
          <KeyRound className="w-3.5 h-3.5 text-amber-600" />
          <span className="hidden lg:inline">{isBN ? 'লগইন আইডি ও পাসওয়ার্ড' : 'My Login Info'}</span>
          <span className="lg:hidden">ID/Pass</span>
        </button>

        {/* User Profile Pill */}
        <div className="relative pl-1 border-l border-slate-200">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2.5 p-1 hover:bg-slate-100 rounded-full sm:rounded-xl transition-all cursor-pointer border border-transparent hover:border-slate-200"
          >
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-slate-900 to-indigo-900 text-white flex items-center justify-center font-bold text-sm overflow-hidden ring-2 ring-blue-500/20 shrink-0 shadow-xs">
              {profilePicture ? (
                <img
                  src={profilePicture}
                  alt={userName}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              ) : null}
              <span className="text-xs">{userInitials}</span>
            </div>

            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-bold text-slate-800 leading-tight">
                {userName.split(' ')[0]}
              </span>
              <span className="text-[10px] font-semibold text-blue-600 leading-tight">
                {userRole}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          </button>

          {/* User Menu Dropdown */}
          <AnimatePresence>
            {showUserMenu && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="absolute right-0 mt-2 w-60 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200 py-2 z-50 text-xs overflow-hidden"
              >
                <div className="px-3.5 py-3 border-b border-slate-100 flex items-center gap-3 bg-slate-50/50">
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-800 shrink-0 ring-2 ring-blue-500/20">
                    <img
                      src={profilePicture}
                      alt={userName}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <div className="overflow-hidden">
                    <p className="font-bold text-slate-800 truncate">{userName}</p>
                    <p className="text-slate-400 text-[11px] truncate">{userEmail}</p>
                    <span className="inline-block mt-0.5 px-2 py-0.5 bg-blue-100 text-blue-700 rounded-md text-[10px] font-extrabold tracking-wide">
                      {userRole}
                    </span>
                  </div>
                </div>

                <div className="py-1">
                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      setShowCredentialsModal(true);
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-amber-50/80 flex items-center gap-2.5 text-amber-800 font-bold cursor-pointer transition-colors"
                  >
                    <KeyRound className="w-4 h-4 text-amber-600" />
                    <span>{isBN ? 'লগইন আইডি ও পাসওয়ার্ড দেখুন' : 'My Login ID & Password'}</span>
                  </button>

                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      setShowEditProfileModal(true);
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-slate-50 flex items-center gap-2.5 text-blue-600 font-bold cursor-pointer transition-colors"
                  >
                    <Camera className="w-4 h-4 text-blue-500" />
                    Edit Profile & Picture
                  </button>

                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      onNavigate('set-company');
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-slate-50 flex items-center gap-2.5 text-slate-700 font-medium cursor-pointer transition-colors"
                  >
                    <Settings className="w-4 h-4 text-slate-400" />
                    Company Settings
                  </button>

                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      onNavigate('set-backup');
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-slate-50 flex items-center gap-2.5 text-slate-700 font-semibold cursor-pointer transition-colors"
                  >
                    <Database className="w-4 h-4 text-blue-600" />
                    Auto-Backup & Recovery
                  </button>

                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      lockSession('User triggered lock screen manually from header menu');
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-amber-50/70 flex items-center gap-2.5 text-amber-700 font-bold cursor-pointer transition-colors"
                  >
                    <Lock className="w-4 h-4 text-amber-600" />
                    Lock Screen Now
                  </button>

                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      setShowResetDbModal(true);
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-rose-50/70 flex items-center gap-2.5 text-rose-600 font-medium cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-4 h-4 text-rose-500" />
                    {isBN ? 'নমুনা ডেটাবেস রিসেট' : 'Reset Sample Database'}
                  </button>
                </div>

                <div className="border-t border-slate-100 my-1" />

                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    authLogout();
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-rose-50 flex items-center gap-2.5 text-rose-600 font-bold cursor-pointer transition-colors"
                >
                  <LogOut className="w-4 h-4 text-rose-500" />
                  <span>{isBN ? 'লগআউট (লগইন স্ক্রিন)' : 'Log Out (Sign In Screen)'}</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Reset Sample Database Confirmation Modal */}
      <ResetDatabaseModal
        isOpen={showResetDbModal}
        onClose={() => setShowResetDbModal(false)}
        onSuccess={() => {
          setSettings(ERPStore.getSettings());
        }}
      />

      {/* Edit Profile & Avatar Modal */}
      <EditProfileModal
        isOpen={showEditProfileModal}
        onClose={() => setShowEditProfileModal(false)}
      />

      {/* Live Camera Barcode & IMEI Scanner Modal */}
      <BarcodeScannerModal
        isOpen={showScannerModal}
        onClose={() => setShowScannerModal(false)}
        onScan={(code) => {
          // Dispatch global event for search and inventory lookups
          window.dispatchEvent(new CustomEvent('barcode_scanned', { detail: { code } }));
          const match = ERPStore.getProductByImeiOrBarcode(code);
          if (match) {
            addToast({
              type: 'success',
              title: isBN ? 'বারকোড / আইএমইআই শনাক্ত হয়েছে' : 'Barcode / IMEI Detected',
              message: `${match.product.name} ${match.imeiRecord ? `(IMEI: ${match.imeiRecord.imei1})` : `(Stock: ${match.product.stockQuantity})`}`
            });
            onNavigate('products');
          } else {
            addToast({
              type: 'info',
              title: isBN ? `স্ক্যান কোড: ${code}` : `Scanned Code: ${code}`,
              message: isBN ? 'অনুসন্ধান ও ফর্মের জন্য তথ্য পাঠানো হয়েছে' : 'Dispatched to search & active forms.'
            });
          }
        }}
      />
    </header>
  );
};
