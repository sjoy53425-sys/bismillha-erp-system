import React, { useState, useEffect, useRef } from 'react';
import {
  Lock,
  Unlock,
  KeyRound,
  ShieldCheck,
  Eye,
  EyeOff,
  LogOut,
  AlertTriangle,
  Building2,
  Clock,
  HelpCircle,
  Sparkles,
  CheckCircle2,
  HardDrive
} from 'lucide-react';
import { useSessionSecurity } from '../../context/SessionSecurityContext';
import { useLanguage } from '../../context/LanguageContext';
import { ERPStore } from '../../db/dataStore';

export const LockScreenModal: React.FC = () => {
  const { isLocked, isLoggedOut, unlockSession, logout, securityConfig } = useSessionSecurity();
  const { language } = useLanguage();
  const isBN = language === 'BN';

  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [shakeError, setShakeError] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  const inputRef = useRef<HTMLInputElement>(null);
  const settings = ERPStore.getSettings();

  const userName = settings.userName || 'Shoyaiv Ahmed';
  const userEmail = settings.userEmail || 'shoyaiv@bismillah.bd';
  const userRole = settings.userRole || 'Super Admin';
  const profilePicture =
    settings.userProfilePicture ||
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=120';
  const companyName = settings.companyName || 'Bismillah Electronics & Furniture';

  // Keep live time clock updated
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Auto-focus input when screen becomes locked
  useEffect(() => {
    if (isLocked) {
      setPasswordInput('');
      setErrorMessage(null);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
    }
  }, [isLocked]);

  if (!isLocked) return null;

  const handleUnlock = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!passwordInput.trim()) {
      setErrorMessage(isBN ? 'অনুগ্রহ করে পিন বা পাসওয়ার্ড লিখুন।' : 'Please enter your PIN or Password.');
      triggerShake();
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    setTimeout(() => {
      const res = unlockSession(passwordInput.trim());
      setIsSubmitting(false);

      if (!res.success) {
        setErrorMessage(
          isBN
            ? 'ভুল পিন বা পাসওয়ার্ড! ডিফল্ট পিন (1234) বা মাস্টার পাসওয়ার্ড চেষ্টা করুন।'
            : res.error || 'Incorrect PIN or Password. Please try again.'
        );
        triggerShake();
      }
    }, 150);
  };

  const triggerShake = () => {
    setShakeError(true);
    setTimeout(() => setShakeError(false), 600);
    inputRef.current?.focus();
  };

  const handlePinPadClick = (digit: string) => {
    setPasswordInput(prev => prev + digit);
    setErrorMessage(null);
    inputRef.current?.focus();
  };

  const handlePinPadBackspace = () => {
    setPasswordInput(prev => prev.slice(0, -1));
    inputRef.current?.focus();
  };

  const handlePinPadClear = () => {
    setPasswordInput('');
    setErrorMessage(null);
    inputRef.current?.focus();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lock-screen-title"
    >
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-72 h-72 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />

      <div
        className={`w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden relative text-white transition-transform ${
          shakeError ? 'animate-bounce' : 'animate-in zoom-in-95 duration-200'
        }`}
      >
        {/* Top Header Strip */}
        <div className="bg-slate-950/80 px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-200 truncate max-w-[200px]">{companyName}</p>
              <p className="text-[10px] text-slate-400">Enterprise Security Lock</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          </div>
        </div>

        {/* Lock Screen Body */}
        <div className="p-6 sm:p-7 space-y-6">
          {/* User Profile Card */}
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-3">
              <div className="w-20 h-20 rounded-full overflow-hidden bg-slate-800 border-2 border-blue-500/40 shadow-lg shadow-blue-500/10 flex items-center justify-center text-xl font-bold">
                {profilePicture ? (
                  <img
                    src={profilePicture}
                    alt={userName}
                    className="w-full h-full object-cover"
                    onError={e => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                ) : null}
                <span>
                  {userName
                    .split(' ')
                    .map(n => n[0])
                    .join('')
                    .substring(0, 2)
                    .toUpperCase()}
                </span>
              </div>
              <div
                className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-amber-500 text-slate-950 shadow-md ring-2 ring-slate-900"
                title="Session is locked"
              >
                <Lock className="w-3.5 h-3.5" />
              </div>
            </div>

            <h2 id="lock-screen-title" className="text-base font-bold text-white tracking-tight">
              {userName}
            </h2>
            <p className="text-xs text-slate-400">{userEmail}</p>
            <div className="mt-1.5 flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/15 text-blue-300 border border-blue-500/30">
                {userRole}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                <Lock className="w-2.5 h-2.5" />
                {isBN ? 'সেশন লক করা' : 'Session Locked'}
              </span>
            </div>
          </div>

          {/* Reason message */}
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-center">
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {isBN
                ? `গোপনীয় ব্যবসায়িক তথ্য ও হিসাব সুরক্ষিত রাখতে ৩০ মিনিট নিষ্ক্রিয়তার পর ইন্টারফেস লক করা হয়েছে।`
                : `Locked after 30 minutes of inactivity to protect sensitive financial records.`}
            </p>
          </div>

          {/* Unlock Form */}
          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 text-left">
                {isBN ? 'আনলক পিন বা পাসওয়ার্ড লিখুন:' : 'Enter Unlock PIN or Password:'}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <KeyRound className="w-4 h-4" />
                </div>
                <input
                  ref={inputRef}
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={e => {
                    setPasswordInput(e.target.value);
                    setErrorMessage(null);
                  }}
                  placeholder={isBN ? 'পিন (যেমন: 1234) অথবা পাসওয়ার্ড' : 'PIN (e.g. 1234) or Master Password'}
                  className="w-full pl-10 pr-10 py-3 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-mono"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-white cursor-pointer"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Error notice */}
              {errorMessage && (
                <div className="mt-2 p-2 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-1.5 animate-in fade-in">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>

            {/* Numeric Quick Pad (For touch / fast PIN entry) */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handlePinPadClick(num)}
                  className="py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 active:bg-slate-600 text-white font-mono text-sm font-bold border border-slate-700/60 cursor-pointer transition-colors shadow-xs"
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                onClick={handlePinPadClear}
                className="py-2.5 rounded-xl bg-slate-800/50 hover:bg-slate-800 text-slate-400 hover:text-white text-xs font-semibold border border-slate-700/60 cursor-pointer transition-colors"
              >
                {isBN ? 'মুছুন' : 'Clear'}
              </button>
              <button
                type="button"
                onClick={() => handlePinPadClick('0')}
                className="py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 active:bg-slate-600 text-white font-mono text-sm font-bold border border-slate-700/60 cursor-pointer transition-colors shadow-xs"
              >
                0
              </button>
              <button
                type="button"
                onClick={handlePinPadBackspace}
                className="py-2.5 rounded-xl bg-slate-800/50 hover:bg-slate-800 text-slate-400 hover:text-white text-xs font-semibold border border-slate-700/60 cursor-pointer transition-colors font-mono"
              >
                ⌫
              </button>
            </div>

            {/* Unlock Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Unlock className="w-4 h-4 text-white" />
              )}
              <span>{isBN ? 'ইন্টারফেস আনলক করুন' : 'Unlock ERP Interface'}</span>
            </button>
          </form>

          {/* Quick Credential Hint */}
          <div className="pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setShowHint(!showHint)}
              className="text-[11px] text-slate-400 hover:text-blue-400 flex items-center gap-1 mx-auto cursor-pointer transition-colors"
            >
              <HelpCircle className="w-3 h-3" />
              <span>{isBN ? 'পিন মনে নেই? সাহায্য দেখুন' : 'Need help with PIN / Master Password?'}</span>
            </button>

            {showHint && (
              <div className="mt-2.5 p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300 space-y-1.5 animate-in fade-in">
                <p className="flex items-center gap-1.5 text-emerald-400 font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {isBN ? 'ডিফল্ট সিকিউরিটি পিন: 1234' : 'Default Security PIN: 1234'}
                </p>
                <p className="text-slate-400">
                  {isBN
                    ? 'আপনি অ্যাডমিন পাসওয়ার্ড ("admin", "admin123") অথবা কোম্পানির মাস্টার ব্যাকআপ পাসওয়ার্ড ব্যবহার করেও আনলক করতে পারেন।'
                    : 'You can also unlock using your Admin Password ("admin", "admin123") or Master ERP Backup Password.'}
                </p>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
            <button
              type="button"
              onClick={logout}
              className="hover:text-rose-400 flex items-center gap-1.5 cursor-pointer transition-colors text-[11px]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isBN ? 'লগআউট করুন' : 'Log Out Account'}</span>
            </button>

            <div className="flex items-center gap-1 text-[10px] text-slate-500 font-mono">
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              <span>AES-256 Inactivity Guard</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
