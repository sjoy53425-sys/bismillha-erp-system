import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Lock,
  Unlock,
  KeyRound,
  Shield,
  ShieldCheck,
  Eye,
  EyeOff,
  User,
  Users,
  Building2,
  Mail,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  HelpCircle,
  Clock,
  Globe,
  ChevronRight,
  Database,
  Layers,
  Copy,
  Check
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { ERPStore } from '../../db/dataStore';
import { LoginCredentialsModal } from './LoginCredentialsModal';
import { ForgotPasswordModal } from './ForgotPasswordModal';
import { PasswordStrengthIndicator } from './PasswordStrengthIndicator';

export const LoginInterface: React.FC = () => {
  const { loginWithPassword, loginWithPin, quickLoginAsUser, allUsers } = useAuth();
  const { language, toggleLanguage } = useLanguage();
  const isBN = language === 'BN';

  const [activeTab, setActiveTab] = useState<'password' | 'pin' | 'demo'>('password');
  
  // Password login state
  const [emailOrPhone, setEmailOrPhone] = useState('shoyaiv@bismillah.bd');
  const [password, setPassword] = useState('admin');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // PIN login state
  const [pinCode, setPinCode] = useState('');
  
  // Feedback state
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [shakeError, setShakeError] = useState(false);
  const [showCredentialsModal, setShowCredentialsModal] = useState(false);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Live Clock
  const [currentTime, setCurrentTime] = useState(new Date());

  const passwordInputRef = useRef<HTMLInputElement>(null);
  const pinInputRef = useRef<HTMLInputElement>(null);

  const settings = ERPStore.getSettings();
  const companyName = settings.companyName || 'BISMILLAH ELECTRONICS & FURNITURE';

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const triggerShake = () => {
    setShakeError(true);
    setTimeout(() => setShakeError(false), 500);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailOrPhone.trim()) {
      setErrorMessage(isBN ? 'অনুগ্রহ করে ইমেইল, ফোন নম্বর বা লগইন আইডি লিখুন।' : 'Please enter your Email, Phone number, or User ID.');
      triggerShake();
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    setTimeout(() => {
      const res = loginWithPassword(emailOrPhone.trim(), password);
      setIsLoading(false);
      if (!res.success) {
        setErrorMessage(
          isBN
            ? res.message || 'ভুল পাসওয়ার্ড অথবা ইউজার পাওয়া যায়নি। নিচের তালিকা থেকে সঠিক পাসওয়ার্ড দেখুন।'
            : res.message || 'Invalid credentials. Check the Login ID & Password directory below.'
        );
        triggerShake();
      }
    }, 200);
  };

  const handlePinSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!pinCode.trim() || pinCode.length < 4) {
      setErrorMessage(isBN ? 'অনুগ্রহ করে ৪-সংখ্যার পিন কোড লিখুন।' : 'Please enter a valid 4-digit PIN.');
      triggerShake();
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    setTimeout(() => {
      const res = loginWithPin(pinCode.trim());
      setIsLoading(false);
      if (!res.success) {
        setErrorMessage(
          isBN
            ? res.message || 'ভুল পিন কোড! সুপার অ্যাডমিনের ডিফল্ট পিন: 1234'
            : res.message || 'Invalid PIN code. Default Super Admin PIN is 1234.'
        );
        triggerShake();
      }
    }, 200);
  };

  const handlePinPadClick = (digit: string) => {
    if (pinCode.length < 6) {
      const newPin = pinCode + digit;
      setPinCode(newPin);
      setErrorMessage(null);
      if (newPin.length === 4) {
        setTimeout(() => {
          loginWithPin(newPin);
        }, 150);
      }
    }
  };

  const handlePinPadBackspace = () => {
    setPinCode(prev => prev.slice(0, -1));
    setErrorMessage(null);
  };

  const handlePinPadClear = () => {
    setPinCode('');
    setErrorMessage(null);
  };

  const handleFillCredentials = (email: string, pass: string, pin: string) => {
    setEmailOrPhone(email);
    setPassword(pass);
    setPinCode(pin);
    setErrorMessage(null);
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex flex-col justify-between relative overflow-hidden selection:bg-blue-600 selection:text-white">
      {/* Dynamic Background Mesh Gradients */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-40 w-[500px] h-[500px] bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 left-1/3 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Navbar Strip */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-300 p-0.5 shadow-lg shadow-amber-500/20 flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
              <Building2 className="w-5 h-5 text-amber-400" />
            </div>
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-extrabold text-white tracking-wide">
              {companyName}
            </h1>
            <p className="text-[10px] text-slate-400 font-medium">
              Enterprise POS, Sales & Inventory System
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Clock */}
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-300 font-mono">
            <Clock className="w-3.5 h-3.5 text-blue-400" />
            <span>{currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
          </div>

          {/* Language Toggle */}
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-200 bg-slate-900/80 hover:bg-slate-800 rounded-xl border border-slate-800 transition-all cursor-pointer shadow-xs"
          >
            <span>{language === 'EN' ? '🇺🇸 EN' : '🇧🇩 বাং'}</span>
          </button>
        </div>
      </header>

      {/* Main Authentication Grid */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6 my-auto">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          
          {/* Left Column: Credentials Vault Quick Card & System Highlights */}
          <div className="lg:col-span-5 space-y-4">
            
            {/* Prominent Login Credentials Showcase Card */}
            <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/90 border border-amber-500/30 shadow-2xl backdrop-blur-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
              
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-400/30">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-xs font-extrabold text-white uppercase tracking-wider">
                      {isBN ? 'লগইন আইডি ও পাসওয়ার্ড' : 'My Login ID & Password'}
                    </h2>
                    <p className="text-[10px] text-amber-300 font-medium">
                      {isBN ? 'তাত্ক্ষণিক সাইন-ইন বা ফর্ম পূরণের জন্য ক্লিক করুন' : 'Click to auto-fill or view all credentials'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowCredentialsModal(true)}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[10px] font-bold transition-all cursor-pointer"
                >
                  {isBN ? 'সব দেখুন' : 'View All'}
                </button>
              </div>

              {/* Quick Credentials List */}
              <div className="space-y-2.5">
                {allUsers.slice(0, 3).map(u => (
                  <div
                    key={u.id}
                    className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800 hover:border-amber-500/40 transition-all text-xs group"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white group-hover:text-amber-300 transition-colors">
                          {u.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-slate-800 text-slate-300 border border-slate-700">
                          {u.role}
                        </span>
                      </div>
                      
                      <button
                        type="button"
                        onClick={() => handleFillCredentials(u.email, u.password || 'admin', u.pinCode || '1234')}
                        className="px-2 py-0.5 rounded-md bg-blue-600/30 hover:bg-blue-600 text-blue-300 hover:text-white font-bold text-[10px] transition-all cursor-pointer"
                      >
                        {isBN ? 'পূরণ করুন' : 'Fill In'}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono text-slate-400">
                      <div className="truncate flex items-center gap-1">
                        <Mail className="w-3 h-3 text-slate-500 shrink-0" />
                        <span className="text-slate-200 truncate">{u.email}</span>
                      </div>
                      <div className="flex items-center justify-end gap-1.5">
                        <span className="text-slate-500 font-sans text-[10px]">Pass:</span>
                        <span className="text-amber-400 font-bold bg-amber-950/50 px-1.5 py-0.2 rounded border border-amber-800/40">
                          {u.password || 'admin'}
                        </span>
                        <span className="text-slate-500 font-sans text-[10px] ml-1">PIN:</span>
                        <span className="text-purple-400 font-bold bg-purple-950/50 px-1.5 py-0.2 rounded border border-purple-800/40">
                          {u.pinCode || '1234'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* View Full Credentials Vault Button */}
              <button
                type="button"
                onClick={() => setShowCredentialsModal(true)}
                className="w-full mt-3 py-2 px-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-200 text-xs font-bold transition-all border border-slate-700 flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>{isBN ? 'লগইন ক্রেডেনশিয়াল ডিরেক্টরি খুলুন' : 'Open Full Credentials Vault'}</span>
              </button>
            </div>

            {/* Enterprise Security Badge */}
            <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800/80 flex items-center gap-3 text-xs text-slate-400">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <p className="font-bold text-slate-200">
                  {isBN ? 'রোলে-ভিত্তিক নিরাপদ অনুমোদন' : 'Role-Based Access Control (RBAC)'}
                </p>
                <p className="text-[11px] text-slate-400">
                  {isBN ? 'নিরাপদ স্থানীয় স্টোরেজ ও অটোমেটিক টার্মিনাল লগ।' : 'Multi-terminal session tracking & secure encrypted persistence.'}
                </p>
              </div>
            </div>

          </div>

          {/* Right Column: Sign In Form Box */}
          <div className="lg:col-span-7">
            <div
              className={`w-full bg-slate-900/95 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-2xl transition-transform ${
                shakeError ? 'animate-bounce' : ''
              }`}
            >
              {/* Form Navigation Tabs */}
              <div className="flex items-center p-1 bg-slate-950 rounded-2xl border border-slate-800 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('password');
                    setErrorMessage(null);
                  }}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    activeTab === 'password'
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{isBN ? 'পাসওয়ার্ড দিয়ে সাইন-ইন' : 'ID & Password'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('pin');
                    setErrorMessage(null);
                  }}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    activeTab === 'pin'
                      ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{isBN ? '৪-ডিজিট পিন প্যাড' : '4-Digit PIN'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('demo');
                    setErrorMessage(null);
                  }}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    activeTab === 'demo'
                      ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>{isBN ? 'এক-ক্লিকে ডেমো' : '1-Click Roles'}</span>
                </button>
              </div>

              {/* Error Alert Box */}
              {errorMessage && (
                <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2 animate-in fade-in">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div className="flex-1 leading-snug">{errorMessage}</div>
                </div>
              )}

              {/* Tab 1: Password Sign In */}
              {activeTab === 'password' && (
                <form onSubmit={handlePasswordSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">
                      {isBN ? 'লগইন আইডি / ইমেইল / ফোন নম্বর:' : 'Login ID / Email / Phone Number:'}
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                        <User className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        value={emailOrPhone}
                        onChange={e => {
                          setEmailOrPhone(e.target.value);
                          setErrorMessage(null);
                        }}
                        placeholder="shoyaiv@bismillah.bd or +880 1711-889900"
                        className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl text-sm text-white placeholder-slate-600 focus:outline-none transition-all"
                        autoComplete="username"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold text-slate-300">
                        {isBN ? 'পাসওয়ার্ড:' : 'Password:'}
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowForgotPasswordModal(true)}
                        className="text-[11px] text-amber-400 hover:text-amber-300 font-medium hover:underline cursor-pointer flex items-center gap-1"
                      >
                        <KeyRound className="w-3 h-3" />
                        <span>{isBN ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot Password?'}</span>
                      </button>
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        ref={passwordInputRef}
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={e => {
                          setPassword(e.target.value);
                          setErrorMessage(null);
                        }}
                        placeholder="Enter password (e.g. admin)"
                        className="w-full pl-10 pr-10 py-3 bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl text-sm text-white placeholder-slate-600 focus:outline-none font-mono transition-all"
                        autoComplete="current-password"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-200 transition-colors cursor-pointer p-1"
                        title={showPassword ? 'Hide password' : 'Show password'}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4 text-blue-400" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* Live Visual Password Strength Indicator */}
                    <PasswordStrengthIndicator password={password} showDetails={false} isBN={isBN} />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={e => setRememberMe(e.target.checked)}
                        className="rounded bg-slate-950 border-slate-800 text-blue-600 focus:ring-0 w-4 h-4"
                      />
                      <span>{isBN ? 'লগইন তথ্য সংরক্ষণ করুন' : 'Keep me signed in'}</span>
                    </label>

                    <span className="text-[11px] text-slate-500">
                      Super Admin pass: <strong className="text-amber-400 font-mono">admin</strong>
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50 mt-2"
                  >
                    {isLoading ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <ArrowRight className="w-4 h-4 text-white" />
                    )}
                    <span>{isBN ? 'ইআরপিতে প্রবেশ করুন' : 'Sign In to Dashboard'}</span>
                  </button>
                </form>
              )}

              {/* Tab 2: 4-Digit Quick PIN Keypad */}
              {activeTab === 'pin' && (
                <div className="space-y-4">
                  <div className="text-center">
                    <p className="text-xs text-slate-400 mb-2">
                      {isBN ? 'আপনার ৪-সংখ্যার টার্মিনাল পিন কোড লিখুন:' : 'Enter your 4-digit terminal PIN code:'}
                    </p>
                    {/* PIN Display Circles */}
                    <div className="flex justify-center gap-3 py-2">
                      {[0, 1, 2, 3].map(index => {
                        const hasChar = pinCode.length > index;
                        return (
                          <div
                            key={index}
                            className={`w-10 h-10 rounded-2xl border flex items-center justify-center font-mono text-lg font-bold transition-all ${
                              hasChar
                                ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30 scale-105'
                                : 'bg-slate-950 border-slate-800 text-slate-600'
                            }`}
                          >
                            {hasChar ? '•' : ''}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Numeric Keypad */}
                  <div className="grid grid-cols-3 gap-2 pt-1 max-w-xs mx-auto">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => handlePinPadClick(num)}
                        className="py-3 rounded-2xl bg-slate-950 hover:bg-slate-800 active:bg-purple-600 text-white font-mono text-base font-bold border border-slate-800 cursor-pointer transition-colors shadow-xs"
                      >
                        {num}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={handlePinPadClear}
                      className="py-3 rounded-2xl bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white text-xs font-bold border border-slate-800 cursor-pointer transition-colors"
                    >
                      {isBN ? 'মুছুন' : 'Clear'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePinPadClick('0')}
                      className="py-3 rounded-2xl bg-slate-950 hover:bg-slate-800 active:bg-purple-600 text-white font-mono text-base font-bold border border-slate-800 cursor-pointer transition-colors shadow-xs"
                    >
                      0
                    </button>
                    <button
                      type="button"
                      onClick={handlePinPadBackspace}
                      className="py-3 rounded-2xl bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white text-sm font-bold border border-slate-800 cursor-pointer transition-colors font-mono"
                    >
                      ⌫
                    </button>
                  </div>

                  <div className="text-center text-[11px] text-slate-500 pt-1">
                    Super Admin PIN: <strong className="text-purple-400 font-mono">1234</strong> • Sales Staff: <strong className="text-purple-400 font-mono">2233</strong>
                  </div>
                </div>
              )}

              {/* Tab 3: 1-Click Role Direct Sign-in */}
              {activeTab === 'demo' && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-400 text-center mb-1">
                    {isBN ? 'যেকোনো রোলের অ্যাকাউন্টে সরাসরি ১-ক্লিকে প্রবেশ করুন:' : 'Select any team role to instantly sign in:'}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {allUsers.map(u => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => quickLoginAsUser(u.id)}
                        className="p-3 rounded-2xl bg-slate-950 hover:bg-slate-800/90 border border-slate-800 hover:border-amber-500/40 text-left transition-all flex items-center gap-3 cursor-pointer group shadow-sm"
                      >
                        <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-800 text-white flex items-center justify-center font-bold text-xs shrink-0 ring-2 ring-slate-800 group-hover:ring-amber-500/40">
                          {u.avatar ? (
                            <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" />
                          ) : (
                            u.name.substring(0, 2).toUpperCase()
                          )}
                        </div>

                        <div className="overflow-hidden flex-1">
                          <div className="font-bold text-white text-xs truncate group-hover:text-amber-300">
                            {u.name}
                          </div>
                          <div className="text-[10px] text-amber-400 font-semibold truncate">
                            {u.role}
                          </div>
                          <div className="text-[9px] text-slate-500 truncate font-mono">
                            Pass: {u.password}
                          </div>
                        </div>

                        <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-amber-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Bottom Quick Help Trigger */}
              <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => setShowCredentialsModal(true)}
                  className="text-amber-400 hover:text-amber-300 flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{isBN ? 'লগইন আইডি ও পাসওয়ার্ড তালিকা' : 'Show Login Credentials'}</span>
                </button>

                <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                  <Shield className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Bismillah ERP v2.4</span>
                </div>
              </div>

            </div>
          </div>

        </div>
      </main>

      {/* Footer Strip */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 border-t border-slate-900">
        <div>
          © 2026 {companyName}. All Rights Reserved.
        </div>
        <div className="flex items-center gap-4 text-[11px]">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
            <span>Local Database Active</span>
          </span>
          <button
            onClick={() => setShowCredentialsModal(true)}
            className="hover:text-slate-300 underline cursor-pointer"
          >
            Credentials Vault
          </button>
        </div>
      </footer>

      {/* Login Credentials Vault Modal */}
      <LoginCredentialsModal
        isOpen={showCredentialsModal}
        onClose={() => setShowCredentialsModal(false)}
        onSelectUser={(email, pass, pin) => {
          handleFillCredentials(email, pass, pin);
          setActiveTab('password');
        }}
      />

      {/* Forgot Password & Account Recovery Modal */}
      <ForgotPasswordModal
        isOpen={showForgotPasswordModal}
        initialIdentifier={emailOrPhone}
        onClose={() => setShowForgotPasswordModal(false)}
        onSuccessReset={(email, newPass, newPin) => {
          handleFillCredentials(email, newPass, newPin || '1234');
          setActiveTab('password');
        }}
      />
    </div>
  );
};
