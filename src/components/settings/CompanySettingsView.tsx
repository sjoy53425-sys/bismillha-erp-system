import React, { useState, useEffect } from 'react';
import {
  Building,
  Save,
  User,
  Camera,
  Upload,
  ShieldCheck,
  Lock,
  Clock,
  KeyRound,
  AlertTriangle,
  Sparkles,
  Users,
  Shield,
  FileText
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { EditProfileModal } from '../layout/EditProfileModal';
import { useSessionSecurity } from '../../context/SessionSecurityContext';
import { useLanguage } from '../../context/LanguageContext';
import { UserManagementView } from './UserManagementView';

export const CompanySettingsView: React.FC = () => {
  const [settings, setSettings] = useState(ERPStore.getSettings());

  useEffect(() => {
    const handleUpdate = () => {
      setSettings(ERPStore.getSettings());
    };
    window.addEventListener('erp_database_updated', handleUpdate);
    return () => window.removeEventListener('erp_database_updated', handleUpdate);
  }, []);

  const { lockSession, securityConfig, updateSecurityConfig } = useSessionSecurity();
  const { language } = useLanguage();
  const isBN = language === 'BN';

  const [activeTab, setActiveTab] = useState<'users' | 'company' | 'security'>('company');

  const [companyName, setCompanyName] = useState(settings.companyName);
  const [tagline, setTagline] = useState(settings.tagline || '');
  const [phone, setPhone] = useState(settings.phone || '');
  const [email, setEmail] = useState(settings.email || '');
  const [address, setAddress] = useState(settings.address || '');
  const [city, setCity] = useState(settings.city || '');
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol || '$');
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl || '');
  const [invoiceHeaderNote, setInvoiceHeaderNote] = useState(settings.invoiceHeaderNote || '');
  const [bankAccountInfo, setBankAccountInfo] = useState(settings.bankAccountInfo || '');
  const [terms, setTerms] = useState(settings.invoiceFooterTerms || '');
  const [themeColor, setThemeColor] = useState(settings.themeColor || 'blue');

  // Security config local states
  const [autoLockEnabled, setAutoLockEnabled] = useState(securityConfig.autoLockEnabled ?? true);
  const [idleTimeoutMinutes, setIdleTimeoutMinutes] = useState(securityConfig.idleTimeoutMinutes ?? 30);
  const [warningSeconds, setWarningSeconds] = useState(securityConfig.warningSecondsBeforeLock ?? 60);
  const [securityPin, setSecurityPin] = useState(securityConfig.securityPin || '1234');
  const [securityPassword, setSecurityPassword] = useState(securityConfig.securityPassword || 'admin');
  const [autoBackupOnLock, setAutoBackupOnLock] = useState(securityConfig.autoBackupOnLock ?? true);

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [securitySavedNotice, setSecuritySavedNotice] = useState(false);

  const currentSettings = ERPStore.getSettings();
  const userName = currentSettings.userName || 'Shoyaiv Ahmed';
  const userEmail = currentSettings.userEmail || 'shoyaiv@bismillah.bd';
  const userRole = currentSettings.userRole || 'Super Admin';
  const profilePicture = currentSettings.userProfilePicture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=120';

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        if (uploadEvent.target?.result) {
          setLogoUrl(uploadEvent.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    ERPStore.updateSettings({
      companyName,
      tagline,
      logoUrl,
      phone,
      email,
      address,
      city,
      currencySymbol,
      invoiceHeaderNote,
      bankAccountInfo,
      invoiceFooterTerms: terms,
      themeColor
    });
    document.documentElement.setAttribute('data-theme', themeColor);
    alert(isBN ? 'কোম্পানি সেটিংস সফলভাবে সংরক্ষিত হয়েছে!' : 'Company Settings Saved Successfully!');
  };

  const handleSaveSecurity = (e: React.FormEvent) => {
    e.preventDefault();
    updateSecurityConfig({
      autoLockEnabled,
      idleTimeoutMinutes: Number(idleTimeoutMinutes),
      warningSecondsBeforeLock: Number(warningSeconds),
      securityPin: securityPin.trim() || '1234',
      securityPassword: securityPassword.trim() || 'admin',
      autoBackupOnLock
    });
    setSecuritySavedNotice(true);
    setTimeout(() => setSecuritySavedNotice(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header & Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <Building className="w-6 h-6 text-blue-600" />
            {isBN ? 'কোম্পানি সেটিংস ও ইউজার পারমিশন' : 'Company Settings & User Access'}
          </h2>
          <p className="text-xs text-slate-500">
            {isBN
              ? 'ইউজার রোলস, সেলস/ইনভেন্টরি/একাউন্টিং/সিআরএম পারমিশন এবং সিকিউরিটি কনফিগার করুন'
              : 'Manage user roles, module permissions for Sales, Inventory, Accounting, CRM, and system security.'}
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100/90 rounded-xl border border-slate-200 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'users'
                ? 'bg-white text-blue-700 shadow-xs border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{isBN ? 'ইউজার ও রোলস' : 'User Roles & Permissions'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('company')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'company'
                ? 'bg-white text-blue-700 shadow-xs border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building className="w-4 h-4" />
            <span>{isBN ? 'কোম্পানি তথ্য' : 'Company Info'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'security'
                ? 'bg-white text-blue-700 shadow-xs border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{isBN ? 'নিষ্ক্রিয়তা ও লক' : 'Session & Security'}</span>
          </button>
        </div>
      </div>

      {/* Admin User Profile Header Card */}
      <div className="bg-linear-to-r from-slate-900 to-slate-800 text-white p-5 rounded-2xl shadow-md border border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative group shrink-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden ring-4 ring-white/20 bg-slate-700 flex items-center justify-center">
              <img
                src={profilePicture}
                alt={userName}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </div>
            <button
              onClick={() => setShowProfileModal(true)}
              className="absolute inset-0 bg-slate-900/70 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-blue-400"
              title="Change Profile Picture"
            >
              <Camera className="w-6 h-6" />
            </button>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-base">{userName}</h3>
              <span className="px-2 py-0.5 bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-bold rounded-full">
                {userRole}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">{userEmail}</p>
            <p className="text-[11px] text-slate-400 mt-1">{isBN ? 'সুপার অ্যাডমিন সেশন সক্রিয়' : 'Logged in Super Admin'}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => lockSession('Manual lock triggered from settings')}
            className="px-3.5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
            title="Lock interface immediately"
          >
            <Lock className="w-4 h-4" />
            <span>{isBN ? 'এখনই লক করুন' : 'Lock Screen Now'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowProfileModal(true)}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span>{isBN ? 'ছবি পরিবর্তন' : 'Change Profile Picture'}</span>
          </button>
        </div>
      </div>

      {/* Tab 1: User Roles & Permissions Management */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          <UserManagementView />
        </div>
      )}

      {/* Tab 2: Company Invoice Information */}
      {activeTab === 'company' && (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-4 text-xs">
          <h3 className="font-bold text-sm text-slate-800 pb-2 border-b border-slate-100 flex items-center gap-2">
            <Building className="w-4 h-4 text-blue-600" />
            {isBN ? 'কোম্পানি ইনভয়েস ও যোগাযোগের তথ্য' : 'Company Invoice & Contact Information'}
          </h3>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Company / Business Name *</label>
            <input
              type="text"
              value={companyName}
              onChange={e => setCompanyName(e.target.value)}
              className="w-full p-2.5 border border-slate-300 rounded-lg font-bold text-slate-900 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Business Tagline</label>
            <input
              type="text"
              value={tagline}
              onChange={e => setTagline(e.target.value)}
              className="w-full p-2.5 border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
              <input
                type="text"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg font-medium"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Support Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Street Address</label>
              <input
                type="text"
                value={address}
                onChange={e => setAddress(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">City / Division</label>
              <input
                type="text"
                value={city}
                onChange={e => setCity(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Company Logo & Header Customization */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <h4 className="font-bold text-slate-800 uppercase text-[11px] flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-blue-600" />
              {isBN ? 'কোম্পানি লোগো ও প্রিন্ট হেডার কাস্টমাইজেশন' : 'Company Logo & Document Header Customization'}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 rounded-xl border border-slate-300 bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
                  {logoUrl ? (
                    <img src={logoUrl} alt="Logo Preview" className="w-full h-full object-contain" />
                  ) : (
                    <Building className="w-8 h-8 text-slate-300" />
                  )}
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">{isBN ? 'লোগো আপলোড' : 'Upload Company Logo'}</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                  />
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Logo Image URL (Alternative)</label>
                <input
                  type="text"
                  value={logoUrl}
                  onChange={e => setLogoUrl(e.target.value)}
                  placeholder="https://example.com/logo.png"
                  className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">{isBN ? 'ইনভয়েস হেডার নোট (টপ ব্যানার)' : 'Invoice Header Note / Greeting'}</label>
              <input
                type="text"
                value={invoiceHeaderNote}
                onChange={e => setInvoiceHeaderNote(e.target.value)}
                placeholder="e.g. Thank you for shopping at our store!"
                className="w-full p-2 border border-slate-300 rounded-lg text-xs font-medium"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">{isBN ? 'ব্যাংক অ্যাকাউন্ট ও পেমেন্ট বিবরণ' : 'Bank Account Info & Payment Instructions (for printed docs)'}</label>
              <textarea
                rows={2}
                value={bankAccountInfo}
                onChange={e => setBankAccountInfo(e.target.value)}
                placeholder="Bank Name, A/C Name, A/C Number, Branch, Routing / Mobile Banking (Bkash/Nagad)"
                className="w-full p-2 border border-slate-300 rounded-lg text-xs font-mono"
              />
            </div>
          </div>

          {/* Theme & Primary Brand Color Picker */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <h4 className="font-bold text-slate-800 uppercase text-[11px] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-blue-600" />
              {isBN ? 'থিম ও প্রাইমারি ব্র্যান্ড কালার' : 'Theme & Primary Brand Color'}
            </h4>
            <p className="text-xs text-slate-500">
              {isBN ? 'আপনার পছন্দের ব্র্যান্ড কালার সিলেক্ট করুন যা পুরো অ্যাপ্লিকেশনের প্রাইমারি রঙ আপডেট করবে।' : 'Choose your preferred brand color palette to dynamically update buttons, accents, and highlights across the entire ERP.'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-1">
              {[
                { id: 'blue', name: 'Classic Blue', bg: 'bg-blue-600', ring: 'ring-blue-600' },
                { id: 'indigo', name: 'Royal Indigo', bg: 'bg-indigo-600', ring: 'ring-indigo-600' },
                { id: 'emerald', name: 'Emerald Green', bg: 'bg-emerald-600', ring: 'ring-emerald-600' },
                { id: 'violet', name: 'Electric Violet', bg: 'bg-violet-600', ring: 'ring-violet-600' },
                { id: 'amber', name: 'Amber Gold', bg: 'bg-amber-600', ring: 'ring-amber-600' },
                { id: 'rose', name: 'Crimson Rose', bg: 'bg-rose-600', ring: 'ring-rose-600' },
                { id: 'cyan', name: 'Ocean Cyan', bg: 'bg-cyan-600', ring: 'ring-cyan-600' },
              ].map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setThemeColor(t.id);
                    document.documentElement.setAttribute('data-theme', t.id);
                  }}
                  className={`p-3 rounded-xl border flex flex-col items-center gap-2 transition-all cursor-pointer ${
                    themeColor === t.id
                      ? 'border-slate-900 bg-white shadow-md ring-2 ring-offset-2 ring-slate-900'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full ${t.bg} shadow-inner flex items-center justify-center text-white font-bold text-xs`}>
                    {themeColor === t.id && '✓'}
                  </div>
                  <span className="text-[11px] font-bold text-slate-700 text-center">{t.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Currency Symbol</label>
            <input
              type="text"
              value={currencySymbol}
              onChange={e => setCurrencySymbol(e.target.value)}
              className="w-24 p-2.5 border border-slate-300 rounded-lg font-bold text-center"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Invoice Footer Terms & Warranty Statement</label>
            <textarea
              rows={4}
              value={terms}
              onChange={e => setTerms(e.target.value)}
              className="w-full p-2.5 border border-slate-300 rounded-lg font-mono text-[11px]"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 text-right">
            <button
              type="submit"
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 ml-auto cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save Company Settings
            </button>
          </div>
        </form>
      )}

      {/* Tab 3: Inactivity & Auto-Lock Session Security Card */}
      {activeTab === 'security' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-200">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  {isBN ? 'নিষ্ক্রিয়তা ও সেশন অটো-লক সিকিউরিটি (৩০ মিনিট)' : 'Idle Session Inactivity & Auto-Lock (30 Minutes)'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {isBN
                    ? 'ব্যবসায়িক সংবেদনশীল তথ্য ও ক্যাশ খাতা সুরক্ষিত রাখতে অটো-লক ব্যবস্থার সেটিংস'
                    : 'Protects confidential accounts, cash balances, and IMEI data when the terminal is left unattended.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                  autoLockEnabled
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {autoLockEnabled ? (isBN ? 'সুরক্ষা সক্রিয় (Active)' : 'Protection Active') : (isBN ? 'নিষ্ক্রিয়' : 'Disabled')}
              </span>
            </div>
          </div>

          <form onSubmit={handleSaveSecurity} className="space-y-4 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-blue-600" />
                  {isBN ? 'নিষ্ক্রিয়তার সময়সীমা (Inactivity Timeout)' : 'Inactivity Timeout Duration'}
                </label>
                <select
                  value={idleTimeoutMinutes}
                  onChange={e => setIdleTimeoutMinutes(Number(e.target.value))}
                  className="w-full p-2.5 border border-slate-300 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value={5}>{isBN ? '৫ মিনিট (খুব দ্রুত)' : '5 Minutes (High Security)'}</option>
                  <option value={15}>{isBN ? '১৫ মিনিট' : '15 Minutes'}</option>
                  <option value={30}>{isBN ? '৩০ মিনিট (প্রস্তাবিত ডিফল্ট)' : '30 Minutes (Recommended Default)'}</option>
                  <option value={60}>{isBN ? '৬০ মিনিট (১ ঘণ্টা)' : '60 Minutes (1 Hour)'}</option>
                </select>
                <p className="text-[10px] text-slate-400 mt-1">
                  {isBN
                    ? '৩০ মিনিট কোনো মাউস বা কীবোর্ড নাড়াচাড়া না করলে স্বয়ংক্রিয়ভাবে লক হবে।'
                    : 'Terminal automatically locks after 30 minutes of no mouse or keyboard inputs.'}
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                  {isBN ? 'লকের আগে সতর্কবার্তা কাউন্টডাউন' : 'Warning Countdown Alert'}
                </label>
                <select
                  value={warningSeconds}
                  onChange={e => setWarningSeconds(Number(e.target.value))}
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-slate-800 focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value={30}>{isBN ? '৩০ সেকেন্ড আগে' : '30 Seconds Before Lock'}</option>
                  <option value={60}>{isBN ? '৬০ সেকেন্ড আগে (ডিফল্ট)' : '60 Seconds Before Lock (Default)'}</option>
                  <option value={120}>{isBN ? '১২০ সেকেন্ড (২ মিনিট) আগে' : '120 Seconds (2 Minutes) Before Lock'}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
                  {isBN ? 'আনলক সিকিউরিটি পিন (PIN)' : 'Unlock Security PIN'}
                </label>
                <input
                  type="text"
                  value={securityPin}
                  onChange={e => setSecurityPin(e.target.value)}
                  placeholder="1234"
                  maxLength={8}
                  className="w-full p-2.5 border border-slate-300 rounded-xl font-mono font-bold text-slate-900 focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  {isBN ? 'ডিফল্ট পিন: 1234 (টাচ স্ক্রিন প্যাডে ব্যবহারযোগ্য)' : 'Default PIN: 1234 (Convenient for numeric pin pad)'}
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-blue-600" />
                  {isBN ? 'মাস্টার আনলক পাসওয়ার্ড' : 'Master Unlock Password'}
                </label>
                <input
                  type="text"
                  value={securityPassword}
                  onChange={e => setSecurityPassword(e.target.value)}
                  placeholder="admin"
                  className="w-full p-2.5 border border-slate-300 rounded-xl font-mono text-slate-900 focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  {isBN ? 'ডিফল্ট পাসওয়ার্ড: admin / admin123' : 'Default password fallback: admin / admin123'}
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoBackupOnLock}
                  onChange={e => setAutoBackupOnLock(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                />
                <div>
                  <span className="font-bold text-slate-800">
                    {isBN ? 'লক হওয়ার সাথে সাথে লোকাল স্ন্যাপশট ব্যাকআপ নিন' : 'Create Automatic Local Snapshot Before Locking'}
                  </span>
                  <p className="text-[10px] text-slate-500">
                    {isBN ? 'সেশন লক হওয়ার মুহূর্তে সকল ডেটা স্বয়ংক্রিয়ভাবে সংরক্ষিত হবে।' : 'Guarantees zero data loss when terminal becomes idle.'}
                  </p>
                </div>
              </label>
            </div>

            <div className="pt-2 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => lockSession('Immediate test lock from security settings')}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors border border-slate-300"
                title="Test the 30-minute lock screen immediately"
              >
                <Lock className="w-3.5 h-3.5 text-amber-600" />
                <span>{isBN ? 'লক স্ক্রিন টেস্ট করুন' : 'Test Lock Screen Now'}</span>
              </button>

              <div className="flex items-center gap-2 ml-auto">
                {securitySavedNotice && (
                  <span className="text-emerald-600 font-bold text-xs animate-in fade-in">
                    ✓ {isBN ? 'নিরাপত্তা কনফিগারেশন সেভ হয়েছে!' : 'Security settings updated!'}
                  </span>
                )}
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{isBN ? 'সিকিউরিটি পলিসি সেভ করুন' : 'Save Security Rules'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <EditProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        onProfileUpdated={() => setRefreshKey(prev => prev + 1)}
      />
    </div>
  );
};

