import React from 'react';
import { ShieldAlert, Clock, Lock, Sparkles, AlertTriangle } from 'lucide-react';
import { useSessionSecurity } from '../../context/SessionSecurityContext';
import { useLanguage } from '../../context/LanguageContext';

export const InactivityWarningModal: React.FC = () => {
  const { showWarningModal, warningSecondsLeft, resetInactivityTimer, lockSession, securityConfig } =
    useSessionSecurity();
  const { language } = useLanguage();
  const isBN = language === 'BN';

  if (!showWarningModal) return null;

  const totalWarningDuration = securityConfig.warningSecondsBeforeLock || 60;
  const progressPct = Math.max(0, Math.min(100, (warningSecondsLeft / totalWarningDuration) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="inactivity-warning-title"
    >
      <div className="bg-slate-900 border border-amber-500/40 text-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden relative animate-in zoom-in-95 duration-200">
        {/* Subtle glowing aura */}
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-36 h-36 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="p-6">
          {/* Header icon and badge */}
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-2xl bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center justify-center">
              <ShieldAlert className="w-6 h-6 animate-pulse" />
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-xs font-bold">
              <Clock className="w-3.5 h-3.5" />
              <span>
                {isBN ? 'লক হতে বাকি:' : 'Locking in:'} {warningSecondsLeft}s
              </span>
            </div>
          </div>

          {/* Title and message */}
          <h3 id="inactivity-warning-title" className="text-base font-bold text-white tracking-tight mb-2">
            {isBN ? 'নিষ্ক্রিয়তার কারণে সেশন লক সতর্কতা' : 'Session Inactivity Warning'}
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            {isBN
              ? `ব্যবসার সংবেদনশীল হিসাব, ইনভেন্টরি ও গ্রাহক ডেটা সুরক্ষার জন্য ৩০ মিনিট কোনো কার্যকলাপ না থাকায় আপনার সেশনটি ${warningSecondsLeft} সেকেন্ডের মধ্যে স্বয়ংক্রিয়ভাবে লক হয়ে যাবে।`
              : `To safeguard confidential sales, inventory, and financial records, your session will automatically lock in ${warningSecondsLeft} seconds due to inactivity.`}
          </p>

          {/* Countdown Progress Bar */}
          <div className="mt-4 bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-700/60">
            <div
              className="h-full bg-linear-to-r from-amber-500 to-rose-500 transition-all duration-1000 ease-linear"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Action buttons */}
          <div className="mt-6 flex flex-col sm:flex-row items-center gap-2.5">
            <button
              type="button"
              onClick={resetInactivityTimer}
              className="w-full sm:flex-1 py-2.5 px-4 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>{isBN ? 'সক্রিয় থাকুন (ক্লিক করুন)' : "I'm Active / Stay Logged In"}</span>
            </button>

            <button
              type="button"
              onClick={() => lockSession('User clicked Lock Now from warning modal')}
              className="w-full sm:w-auto py-2.5 px-4 bg-slate-800 hover:bg-slate-700 active:bg-slate-900 text-slate-200 hover:text-white rounded-xl text-xs font-bold border border-slate-700 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>{isBN ? 'এখনই লক করুন' : 'Lock Now'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
