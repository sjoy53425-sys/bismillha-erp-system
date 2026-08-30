import React, { useState } from 'react';
import { ShieldAlert, Lock, KeyRound, ArrowLeft, CheckCircle2, UserCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

interface RoleAccessGuardProps {
  children: React.ReactNode;
  requiredRole?: 'Admin' | 'Manager' | 'Financial' | 'Settings' | 'UserManagement';
  moduleTitle?: string;
  onNavigateBack?: () => void;
}

export const RoleAccessGuard: React.FC<RoleAccessGuardProps> = ({
  children,
  requiredRole = 'Admin',
  moduleTitle = 'Restricted Section',
  onNavigateBack
}) => {
  const {
    currentUser,
    currentRole,
    isAdmin,
    canAccessFinancials,
    canAccessSettings,
    canAccessUserManagement,
    verifyAdminCredentials,
    switchUser,
    allUsers
  } = useAuth();
  const { language } = useLanguage();
  const isBN = language === 'BN';

  const [overrideGranted, setOverrideGranted] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showSwitchUser, setShowSwitchUser] = useState(false);

  // Determine if access is allowed
  let isAllowed = overrideGranted;

  if (!isAllowed) {
    if (isAdmin) {
      isAllowed = true;
    } else if (requiredRole === 'Financial' && canAccessFinancials) {
      isAllowed = true;
    } else if (requiredRole === 'Settings' && canAccessSettings) {
      isAllowed = true;
    } else if (requiredRole === 'UserManagement' && canAccessUserManagement) {
      isAllowed = true;
    }
  }

  if (isAllowed) {
    return <>{children}</>;
  }

  const handleAuthorize = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinInput.trim()) return;

    if (verifyAdminCredentials(pinInput.trim())) {
      setOverrideGranted(true);
      setErrorMsg('');
    } else {
      setErrorMsg(isBN ? 'ভুল অ্যাডমিন পিন বা পাসওয়ার্ড' : 'Invalid Admin PIN or Password');
    }
  };

  const adminUsers = allUsers.filter(u => u.role === 'Super Admin' || u.role === 'Admin');

  return (
    <div className="p-6 max-w-2xl mx-auto my-8">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Banner */}
        <div className="bg-slate-900 px-6 py-6 text-white flex items-center gap-4 border-b border-slate-800">
          <div className="p-3 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-2xl shrink-0">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <span className="text-[11px] uppercase tracking-wider font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
              {isBN ? 'সুরক্ষা নিয়ন্ত্রণ' : 'Access Restricted'}
            </span>
            <h2 className="text-xl font-bold mt-1 text-slate-100">{moduleTitle}</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isBN
                ? 'সংবেদনশীল আর্থিক প্রতিবেদন এবং সেটিংস শুধুমাত্র অ্যাডমিনিস্ট্রেটরদের জন্য সংরক্ষিত।'
                : 'Sensitive financial reports, ledger journals, and system settings require Administrator clearance.'}
            </p>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-sm">
                {currentUser?.name.charAt(0) || 'U'}
              </div>
              <div>
                <p className="text-xs text-slate-500">{isBN ? 'বর্তমান ব্যবহারকারী' : 'Active Account'}</p>
                <p className="text-sm font-bold text-slate-800">{currentUser?.name}</p>
              </div>
            </div>
            <span className="px-3 py-1 bg-amber-100 text-amber-800 font-bold text-xs rounded-lg border border-amber-200">
              {currentRole}
            </span>
          </div>

          {/* Admin Override PIN Box */}
          <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-xs uppercase tracking-wider">
              <KeyRound className="w-4 h-4 text-amber-600" />
              <span>{isBN ? 'অ্যাডমিন পিন দিয়ে আনলক করুন' : 'Unlock With Admin PIN / Password'}</span>
            </div>
            <p className="text-xs text-amber-800">
              {isBN
                ? 'এই সেশনের জন্য সাময়িক প্রবেশাধিকার পেতে অ্যাডমিন পিন (ডিফল্ট: 1234) প্রবেশ করান:'
                : 'Enter your 4-digit Administrator PIN (Default: 1234) to temporarily grant view clearance:'}
            </p>

            <form onSubmit={handleAuthorize} className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <input
                type="password"
                placeholder={isBN ? 'অ্যাডমিন পিন / পাসওয়ার্ড' : 'Admin Security PIN'}
                value={pinInput}
                onChange={e => {
                  setPinInput(e.target.value);
                  setErrorMsg('');
                }}
                className="flex-1 px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isBN ? 'অনুমোদন দিন' : 'Grant Clearance'}
              </button>
            </form>

            {errorMsg && (
              <p className="text-xs text-red-600 flex items-center gap-1 font-semibold pt-1">
                <AlertCircle className="w-3.5 h-3.5" />
                {errorMsg}
              </p>
            )}
          </div>

          {/* Switch User Option */}
          <div className="border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setShowSwitchUser(!showSwitchUser)}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1.5 cursor-pointer"
            >
              <UserCheck className="w-4 h-4" />
              {isBN ? 'অ্যাডমিন প্রোফাইলে পরিবর্তন করুন' : 'Switch to Administrator Profile'}
            </button>

            {showSwitchUser && (
              <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <p className="text-[11px] text-slate-500 font-medium">
                  {isBN ? 'উপলব্ধ অ্যাডমিন অ্যাকাউন্টসমূহ:' : 'Available Administrator Accounts:'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {adminUsers.map(adm => (
                    <button
                      key={adm.id}
                      type="button"
                      onClick={() => {
                        switchUser(adm.id);
                        setOverrideGranted(true);
                      }}
                      className="p-2.5 bg-white border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 rounded-xl text-left transition flex items-center justify-between cursor-pointer"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-800">{adm.name}</p>
                        <p className="text-[10px] text-slate-500">{adm.role} ({adm.branch})</p>
                      </div>
                      <span className="text-[10px] font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded">
                        Switch
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            {onNavigateBack && (
              <button
                type="button"
                onClick={onNavigateBack}
                className="px-4 py-2 border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {isBN ? 'ক্যাশিয়ারে ফিরে যান' : 'Back to POS Cashier'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
