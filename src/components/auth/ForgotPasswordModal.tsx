import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  KeyRound,
  Mail,
  Smartphone,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Eye,
  EyeOff,
  User,
  Copy,
  Check,
  X,
  Sparkles,
  HelpCircle,
  Clock,
  Shield
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { ERPStore } from '../../db/dataStore';
import { PasswordStrengthIndicator, calculatePasswordStrength } from './PasswordStrengthIndicator';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccessReset: (email: string, newPass: string, newPin?: string) => void;
  initialIdentifier?: string;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  onClose,
  onSuccessReset,
  initialIdentifier = ''
}) => {
  const { allUsers } = useAuth();
  const { language } = useLanguage();
  const isBN = language === 'BN';

  const [activeMode, setActiveMode] = useState<'otp' | 'admin_override'>('otp');

  // Mode 1: OTP Reset State
  const [identifier, setIdentifier] = useState(initialIdentifier || 'shoyaiv@bismillah.bd');
  const [otpStep, setOtpStep] = useState<'enter_user' | 'verify_otp' | 'new_password' | 'success'>('enter_user');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');
  const [otpTimer, setOtpTimer] = useState(60);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [otpTargetUser, setOtpTargetUser] = useState<any>(null);

  // New password inputs
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newPin, setNewPin] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Mode 2: Master Admin Override State
  const [selectedStaffId, setSelectedStaffId] = useState(allUsers[1]?.id || allUsers[0]?.id || 'usr-2');
  const [adminAuthType, setAdminAuthType] = useState<'pin' | 'password'>('pin');
  const [adminPinOrPassword, setAdminPinOrPassword] = useState('1234');
  const [overrideNewPassword, setOverrideNewPassword] = useState('123456');
  const [overrideNewPin, setOverrideNewPin] = useState('2233');
  const [overrideShowPass, setOverrideShowPass] = useState(false);

  // Common UI State
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [copiedOtp, setCopiedOtp] = useState(false);

  useEffect(() => {
    if (initialIdentifier) {
      setIdentifier(initialIdentifier);
    }
  }, [initialIdentifier]);

  // Countdown timer for OTP
  useEffect(() => {
    let interval: any = null;
    if (otpStep === 'verify_otp' && otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [otpStep, otpTimer]);

  if (!isOpen) return null;

  // 1. Generate & Dispatch OTP
  const handleRequestOtp = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage(null);

    const term = identifier.trim().toLowerCase();
    if (!term) {
      setErrorMessage(isBN ? 'অনুগ্রহ করে আপনার ইমেইল, ফোন বা ইউজার আইডি লিখুন।' : 'Please enter your registered Email, Phone, or User ID.');
      return;
    }

    const matchedUser = allUsers.find(
      u =>
        u.email.toLowerCase() === term ||
        (u.phone && u.phone.toLowerCase().includes(term)) ||
        u.id.toLowerCase() === term ||
        u.name.toLowerCase().includes(term)
    );

    if (!matchedUser) {
      setErrorMessage(
        isBN
          ? 'কোনো অ্যাকাউন্ট পাওয়া যায়নি। তালিকা থেকে সঠিক কর্মী নির্বাচন করুন।'
          : 'No account found matching this identifier. Please verify your email or select from the staff list.'
      );
      return;
    }

    setIsSendingOtp(true);
    setOtpTargetUser(matchedUser);

    setTimeout(() => {
      // Generate a clean 6-digit OTP
      const randomCode = Math.floor(100000 + Math.random() * 900000).toString();
      setGeneratedOtp(randomCode);
      setOtpStep('verify_otp');
      setOtpTimer(60);
      setIsSendingOtp(false);
      setSuccessMessage(
        isBN
          ? `নিরাপত্তা ওটিপি (${randomCode}) ${matchedUser.email} এ পাঠানো হয়েছে!`
          : `Security OTP (${randomCode}) generated for ${matchedUser.name} (${matchedUser.email})!`
      );
    }, 400);
  };

  // 2. Verify OTP
  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (enteredOtp.trim() !== generatedOtp.trim()) {
      setErrorMessage(
        isBN
          ? 'ভুল ওটিপি কোড! অনুগ্রহ করে স্ক্রিনে প্রদর্শিত ৬-ডিজিট কোড লিখুন।'
          : 'Invalid verification code. Please check the 6-digit security code above.'
      );
      return;
    }

    setOtpStep('new_password');
    setSuccessMessage(isBN ? 'ওটিপি যাচাই সম্পন্ন হয়েছে। নতুন পাসওয়ার্ড নির্ধারণ করুন।' : 'Security OTP verified! Set your new password.');
  };

  // 3. Set New Password (OTP flow)
  const handleSaveNewPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (newPassword.length < 4) {
      setErrorMessage(isBN ? 'পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।' : 'Password must be at least 4 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage(isBN ? 'পাসওয়ার্ড দুটি মেলেনি। আবার চেক করুন।' : 'New passwords do not match. Please verify.');
      return;
    }

    setIsProcessing(true);

    setTimeout(() => {
      try {
        if (otpTargetUser) {
          const updates: any = { password: newPassword };
          if (newPin && newPin.length === 4) {
            updates.pinCode = newPin;
          }
          ERPStore.updateUser(otpTargetUser.id, updates);

          // Log security audit
          ERPStore.logUserAccess({
            userId: otpTargetUser.id,
            userName: otpTargetUser.name,
            userRole: otpTargetUser.role,
            action: 'PASSWORD_RESET',
            details: `User ${otpTargetUser.name} successfully reset their password via Email/SMS OTP verification`,
            ipAddress: '103.145.72.10',
            device: 'Auth Reset Portal',
            status: 'Success'
          });
        }

        setIsProcessing(false);
        setOtpStep('success');
      } catch (err: any) {
        setIsProcessing(false);
        setErrorMessage(err.message || 'Failed to update password');
      }
    }, 400);
  };

  // 4. Master Admin Override
  const handleMasterAdminOverride = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Verify Admin PIN / Password
    const superAdmin = allUsers.find(u => u.role === 'Super Admin') || allUsers[0];
    const isPinMatch = adminAuthType === 'pin' && (adminPinOrPassword === '1234' || adminPinOrPassword === superAdmin?.pinCode);
    const isPassMatch = adminAuthType === 'password' && (adminPinOrPassword === 'admin' || adminPinOrPassword === superAdmin?.password);

    if (!isPinMatch && !isPassMatch) {
      setErrorMessage(
        isBN
          ? 'সুপার অ্যাডমিন অনুমোদন ব্যর্থ! ডিফল্ট অ্যাডমিন পাসওয়ার্ড: "admin" অথবা পিন: "1234"'
          : 'Super Admin master authorization failed! Default master password is "admin" or PIN "1234".'
      );
      return;
    }

    const targetUser = allUsers.find(u => u.id === selectedStaffId);
    if (!targetUser) {
      setErrorMessage(isBN ? 'টার্গেট কর্মী পাওয়া যায়নি।' : 'Target staff account not found.');
      return;
    }

    if (overrideNewPassword.length < 4) {
      setErrorMessage(isBN ? 'নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।' : 'New password must be at least 4 characters.');
      return;
    }

    setIsProcessing(true);

    setTimeout(() => {
      try {
        const updates: any = { password: overrideNewPassword };
        if (overrideNewPin && overrideNewPin.length === 4) {
          updates.pinCode = overrideNewPin;
        }

        ERPStore.updateUser(targetUser.id, updates);

        // Record security override in audit log
        ERPStore.logUserAccess({
          userId: targetUser.id,
          userName: targetUser.name,
          userRole: targetUser.role,
          action: 'PASSWORD_RESET',
          details: `Super Admin authorized emergency credential override for ${targetUser.name} (${targetUser.role})`,
          ipAddress: '103.145.72.10',
          device: 'Master Security Center',
          status: 'Success'
        });

        setIsProcessing(false);
        onSuccessReset(targetUser.email, overrideNewPassword, overrideNewPin);
        onClose();
      } catch (err: any) {
        setIsProcessing(false);
        setErrorMessage(err.message || 'Override failed');
      }
    }, 400);
  };

  const handleCopyCode = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedOtp(true);
    setTimeout(() => setCopiedOtp(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden text-slate-100 flex flex-col max-h-[90vh]">
        {/* Header Strip */}
        <div className="p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-400/30 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <span>{isBN ? 'অ্যাকাউন্ট রিকভারি ও পাসওয়ার্ড রিসেট' : 'Account Recovery & Password Reset'}</span>
                <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {isBN ? 'নিরাপদ প্রোটোকল' : 'Secure Protocol'}
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                {isBN ? 'ইমেইল/এসএমএস কোড যাচাই অথবা মাস্টার অ্যাডমিন ওভাররাইড' : 'Self-service verification code reset or Super Admin override'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs: Email/SMS OTP vs Master Admin Override */}
        <div className="p-4 sm:px-6 bg-slate-950 border-b border-slate-800 flex gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveMode('otp');
              setErrorMessage(null);
            }}
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeMode === 'otp'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                : 'text-slate-400 hover:text-slate-200 bg-slate-900/60'
            }`}
          >
            <Mail className="w-4 h-4" />
            <span>{isBN ? 'ইমেইল / এসএমএস ওটিপি রিসেট' : 'Email / SMS OTP Reset'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveMode('admin_override');
              setErrorMessage(null);
            }}
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeMode === 'admin_override'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                : 'text-slate-400 hover:text-slate-200 bg-slate-900/60'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{isBN ? 'মাস্টার অ্যাডমিন ওভাররাইড' : 'Master Admin Override'}</span>
          </button>
        </div>

        {/* Error Alert Box */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2 animate-in fade-in">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1 leading-snug">{errorMessage}</div>
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {/* ================= METHOD 1: OTP RESET FLOW ================= */}
          {activeMode === 'otp' && (
            <div className="space-y-4">
              {/* Step 1: Enter User identifier */}
              {otpStep === 'enter_user' && (
                <form onSubmit={handleRequestOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      {isBN ? 'আপনার নিবন্ধিত ইমেইল, ফোন নম্বর বা আইডি লিখুন:' : 'Enter your registered Email, Phone, or Staff Name:'}
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        value={identifier}
                        onChange={e => setIdentifier(e.target.value)}
                        placeholder="e.g. shoyaiv@bismillah.bd or tanvir.sales@bismillah.bd"
                        className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl text-sm text-white placeholder-slate-600 focus:outline-none transition-all"
                        required
                      />
                    </div>
                  </div>

                  {/* Quick User Picker Suggestions */}
                  <div>
                    <span className="text-[11px] font-bold text-slate-400 block mb-2">
                      {isBN ? 'অথবা তালিকা থেকে আপনার কর্মী অ্যাকাউন্ট নির্বাচন করুন:' : 'Or select your staff profile directly:'}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                      {allUsers.map(u => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => setIdentifier(u.email)}
                          className={`p-2.5 rounded-xl border text-left text-xs transition-all flex items-center gap-2.5 cursor-pointer ${
                            identifier.toLowerCase() === u.email.toLowerCase()
                              ? 'bg-blue-950/60 border-blue-500/60 text-white'
                              : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <div className="w-7 h-7 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-[10px] shrink-0">
                            {u.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div className="overflow-hidden flex-1">
                            <div className="font-bold text-xs truncate">{u.name}</div>
                            <div className="text-[10px] text-slate-400 truncate">{u.role}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSendingOtp}
                    className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
                  >
                    {isSendingOtp ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-amber-300" />
                    )}
                    <span>{isBN ? '৬-সংখ্যার নিরাপত্তা ওটিপি কোড পাঠান' : 'Send 6-Digit Security Code (OTP)'}</span>
                  </button>
                </form>
              )}

              {/* Step 2: Verify OTP code */}
              {otpStep === 'verify_otp' && (
                <form onSubmit={handleVerifyOtp} className="space-y-4 animate-in fade-in">
                  {/* Active Simulation Notification Banner */}
                  <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-amber-300 font-bold text-xs">
                        <Smartphone className="w-4 h-4" />
                        <span>{isBN ? 'অন-স্ক্রিন এসএমএস / ইমেইল সিমুলেশন' : 'In-App SMS / Email Dispatch Simulation'}</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">
                        {otpTimer > 0 ? `${otpTimer}s remaining` : 'Expired'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300">
                      Security Code sent to <strong className="text-white">{otpTargetUser?.email}</strong>:
                    </p>

                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                      <span className="font-mono text-lg font-black tracking-widest text-amber-400">
                        {generatedOtp}
                      </span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEnteredOtp(generatedOtp);
                            setErrorMessage(null);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 text-[10px] font-bold border border-blue-500/30 cursor-pointer"
                        >
                          {isBN ? 'অটো-পূরণ' : 'Auto Fill'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(generatedOtp)}
                          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold cursor-pointer flex items-center gap-1"
                        >
                          {copiedOtp ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedOtp ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5 text-center">
                      {isBN ? 'প্রাপ্ত ৬-ডিজিট ভেরিফিকেশন কোড লিখুন:' : 'Enter the 6-Digit Verification Code:'}
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={enteredOtp}
                      onChange={e => {
                        setEnteredOtp(e.target.value.replace(/\D/g, ''));
                        setErrorMessage(null);
                      }}
                      placeholder="••••••"
                      className="w-full text-center py-3 bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl text-xl font-mono tracking-widest text-white placeholder-slate-700 focus:outline-none transition-all"
                      required
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <button
                      type="button"
                      onClick={() => setOtpStep('enter_user')}
                      className="text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      ← {isBN ? 'ইমেইল পরিবর্তন' : 'Change Email'}
                    </button>

                    <button
                      type="button"
                      disabled={otpTimer > 40}
                      onClick={() => handleRequestOtp()}
                      className="text-amber-400 hover:text-amber-300 font-medium cursor-pointer disabled:opacity-50"
                    >
                      {isBN ? 'কোড পুনরায় পাঠান' : 'Resend Code'}
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isBN ? 'কোড যাচাই করুন এবং পরবর্তী ধাপে যান' : 'Verify Code & Proceed'}</span>
                  </button>
                </form>
              )}

              {/* Step 3: Set New Password */}
              {otpStep === 'new_password' && (
                <form onSubmit={handleSaveNewPassword} className="space-y-4 animate-in fade-in">
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Verified: Setting credentials for <strong>{otpTargetUser?.name}</strong> ({otpTargetUser?.role})</span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      {isBN ? 'নতুন পাসওয়ার্ড:' : 'New Password:'}
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={e => {
                          setNewPassword(e.target.value);
                          setErrorMessage(null);
                        }}
                        placeholder="Enter new password (min. 4 chars)"
                        className="w-full pl-10 pr-10 py-3 bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl text-sm text-white font-mono placeholder-slate-600 focus:outline-none transition-all"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-300 cursor-pointer"
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* Live Password Strength Meter */}
                    <PasswordStrengthIndicator password={newPassword} showDetails={true} isBN={isBN} />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      {isBN ? 'নতুন পাসওয়ার্ড নিশ্চিত করুন:' : 'Confirm New Password:'}
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={e => {
                          setConfirmPassword(e.target.value);
                          setErrorMessage(null);
                        }}
                        placeholder="Re-enter new password"
                        className="w-full pl-10 pr-10 py-3 bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl text-sm text-white font-mono placeholder-slate-600 focus:outline-none transition-all"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-300 cursor-pointer"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      {isBN ? 'ঐচ্ছিক নতুন ৪-ডিজিট পিন কোড:' : 'Optional New 4-Digit Quick PIN:'}
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      value={newPin}
                      onChange={e => setNewPin(e.target.value.replace(/\D/g, ''))}
                      placeholder={otpTargetUser?.pinCode || 'e.g. 2233'}
                      className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 focus:border-purple-500 rounded-xl text-sm text-white font-mono placeholder-slate-600 focus:outline-none transition-all"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50 mt-2"
                  >
                    {isProcessing ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    <span>{isBN ? 'নতুন পাসওয়ার্ড সংরক্ষণ করুন ও সাইন-ইন করুন' : 'Save New Password & Sign In'}</span>
                  </button>
                </form>
              )}

              {/* Step 4: Success View */}
              {otpStep === 'success' && (
                <div className="text-center py-6 space-y-4 animate-in fade-in">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>

                  <div>
                    <h4 className="text-lg font-bold text-white">
                      {isBN ? 'পাসওয়ার্ড সফলভাবে রিসেট হয়েছে!' : 'Password Successfully Reset!'}
                    </h4>
                    <p className="text-xs text-slate-400 mt-1">
                      {isBN
                        ? `আপনার নতুন পাসওয়ার্ড সংরক্ষিত হয়েছে। এখন আপনি এই পাসওয়ার্ড দিয়ে সরাসরি লগইন করতে পারবেন।`
                        : `Your account credentials have been updated in the local ERP database.`}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 max-w-sm mx-auto text-left text-xs space-y-1 font-mono">
                    <div className="text-slate-400">User: <span className="text-white">{otpTargetUser?.email}</span></div>
                    <div className="text-slate-400">Password: <span className="text-amber-400 font-bold">{newPassword}</span></div>
                    {newPin && <div className="text-slate-400">PIN: <span className="text-purple-400 font-bold">{newPin}</span></div>}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onSuccessReset(otpTargetUser?.email, newPassword, newPin);
                      onClose();
                    }}
                    className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-600/30 cursor-pointer transition-all"
                  >
                    {isBN ? 'সাইন-ইন ফর্মে ফিরে যান' : 'Continue to Dashboard Sign In'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ================= METHOD 2: MASTER ADMIN OVERRIDE PROTOCOL ================= */}
          {activeMode === 'admin_override' && (
            <form onSubmit={handleMasterAdminOverride} className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-purple-950/40 border border-purple-800/40 text-xs space-y-1">
                <div className="flex items-center gap-2 text-purple-300 font-bold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isBN ? 'সুপার অ্যাডমিন সিকিউরিটি প্রোটোকল' : 'Super Admin Emergency Override Protocol'}</span>
                </div>
                <p className="text-[11px] text-slate-300">
                  {isBN
                    ? 'যেকোনো শোরুম কর্মী বা সেলস অপারেটরের ভুলে যাওয়া পাসওয়ার্ড অ্যাডমিন মাস্টার কি দিয়ে সাথে সাথে রিসেট করুন।'
                    : 'Instantly override and reassign staff credentials using the Super Admin master authorization.'}
                </p>
              </div>

              {/* 1. Target Staff Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  {isBN ? 'যে কর্মীর পাসওয়ার্ড রিসেট করবেন:' : 'Select Target Staff Account:'}
                </label>
                <select
                  value={selectedStaffId}
                  onChange={e => setSelectedStaffId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-purple-500 rounded-xl text-xs text-white focus:outline-none cursor-pointer"
                >
                  {allUsers.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.name} — {u.role} ({u.email})
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Admin Authentication Verification */}
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-300">
                    {isBN ? 'সুপার অ্যাডমিনের মাস্টার অনুমোদন:' : 'Master Admin Authorization:'}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAdminAuthType('pin')}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                        adminAuthType === 'pin' ? 'bg-purple-600 text-white' : 'text-slate-400'
                      }`}
                    >
                      PIN (1234)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdminAuthType('password')}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                        adminAuthType === 'password' ? 'bg-purple-600 text-white' : 'text-slate-400'
                      }`}
                    >
                      Pass (admin)
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <input
                    type="password"
                    value={adminPinOrPassword}
                    onChange={e => setAdminPinOrPassword(e.target.value)}
                    placeholder={adminAuthType === 'pin' ? 'Enter Admin PIN (default 1234)' : 'Enter Admin Password (default admin)'}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-800 focus:border-purple-500 rounded-xl text-xs font-mono text-white placeholder-slate-600 focus:outline-none"
                    required
                  />
                </div>
              </div>

              {/* 3. New Replacement Credentials */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    {isBN ? 'নতুন পাসওয়ার্ড:' : 'New Staff Password:'}
                  </label>
                  <div className="relative">
                    <input
                      type={overrideShowPass ? 'text' : 'password'}
                      value={overrideNewPassword}
                      onChange={e => setOverrideNewPassword(e.target.value)}
                      placeholder="e.g. 123456"
                      className="w-full px-3.5 pr-9 py-2.5 bg-slate-950 border border-slate-800 focus:border-purple-500 rounded-xl text-xs font-mono text-white focus:outline-none"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setOverrideShowPass(!overrideShowPass)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300 cursor-pointer"
                    >
                      {overrideShowPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    {isBN ? 'নতুন ৪-ডিজিট পিন কোড:' : 'New 4-Digit PIN:'}
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={overrideNewPin}
                    onChange={e => setOverrideNewPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="e.g. 2233"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 focus:border-purple-500 rounded-xl text-xs font-mono text-white focus:outline-none"
                  />
                </div>
              </div>

              <PasswordStrengthIndicator password={overrideNewPassword} showDetails={false} isBN={isBN} />

              <button
                type="submit"
                disabled={isProcessing}
                className="w-full py-3 px-4 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-purple-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50 mt-2"
              >
                {isProcessing ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Shield className="w-4 h-4" />
                )}
                <span>{isBN ? 'পাসওয়ার্ড অবিলম্বে ওভাররাইড ও আপডেট করুন' : 'Override & Apply New Staff Credentials'}</span>
              </button>
            </form>
          )}
        </div>

        {/* Footer info note */}
        <div className="p-4 bg-slate-950 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
          <span>Encrypted Local Storage • All password resets are logged in User Audit Trail</span>
          <button
            type="button"
            onClick={onClose}
            className="hover:text-slate-300 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
