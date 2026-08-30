import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  KeyRound,
  Shield,
  ShieldCheck,
  Eye,
  EyeOff,
  Copy,
  Check,
  Sparkles,
  UserCheck,
  Building2,
  Lock,
  Smartphone,
  Mail,
  Info
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { ERPStore } from '../../db/dataStore';
import { UserRole } from '../../types';

interface LoginCredentialsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectUser?: (email: string, pass: string, pin: string) => void;
}

export const LoginCredentialsModal: React.FC<LoginCredentialsModalProps> = ({
  isOpen,
  onClose,
  onSelectUser
}) => {
  const { allUsers, quickLoginAsUser, currentUser } = useAuth();
  const { language } = useLanguage();
  const isBN = language === 'BN';

  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [revealedPins, setRevealedPins] = useState<Record<string, boolean>>({});
  const [copiedField, setCopiedField] = useState<string | null>(null);

  if (!isOpen) return null;

  const togglePassword = (userId: string) => {
    setRevealedPasswords(prev => ({ ...prev, [userId]: !prev[userId] }));
  };

  const togglePin = (userId: string) => {
    setRevealedPins(prev => ({ ...prev, [userId]: !prev[userId] }));
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case 'Super Admin':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'Admin':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'Manager':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Accountant':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'Sales Staff':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-400 shadow-inner">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-white flex items-center gap-2">
                <span>{isBN ? 'লগইন আইডি ও পাসওয়ার্ড ডিরেক্টরি' : 'My Login ID & Password Directory'}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-amber-400 text-slate-950">
                  {isBN ? 'সকল ইউজার' : 'All Accounts'}
                </span>
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                {isBN
                  ? 'আপনার অ্যাকাউন্টের আইডি, পাসওয়ার্ড ও পিন কোড এখান থেকে দেখে নিন বা এক ক্লিকে সাইন ইন করুন।'
                  : 'View all system accounts, login credentials, passwords, and 4-digit PINs.'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Informative notice */}
        <div className="px-6 py-3 bg-blue-50/80 border-b border-blue-100 flex items-center gap-2.5 text-xs text-blue-900">
          <Info className="w-4 h-4 text-blue-600 shrink-0" />
          <p className="leading-snug">
            {isBN ? (
              <span>
                <strong>টিপস:</strong> আপনি <strong>ইমেইল</strong>, <strong>ফোন নম্বর</strong> অথবা <strong>ইউজার আইডি</strong> যেকোনো একটি ব্যবহার করে পাসওয়ার্ড দিয়ে লগইন করতে পারেন, অথবা দ্রুত ৪-ডিজিট পিন কোড ব্যবহার করতে পারেন।
              </span>
            ) : (
              <span>
                <strong>Tip:</strong> You can sign in using <strong>Email</strong>, <strong>Phone number</strong>, or <strong>User ID</strong> with the account password, or use the <strong>4-Digit Quick PIN</strong>.
              </span>
            )}
          </p>
        </div>

        {/* Credentials List */}
        <div className="p-6 overflow-y-auto space-y-4 custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allUsers.map(u => {
              const isPasswordVisible = revealedPasswords[u.id] || false;
              const isPinVisible = revealedPins[u.id] || false;
              const isCurrent = currentUser?.id === u.id;

              return (
                <div
                  key={u.id}
                  className={`p-4 rounded-2xl border transition-all relative ${
                    isCurrent
                      ? 'bg-blue-50/50 border-blue-300 ring-2 ring-blue-500/20 shadow-md'
                      : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-sm'
                  }`}
                >
                  {/* Top user row */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-800 text-white flex items-center justify-center font-bold text-xs ring-2 ring-slate-100 shrink-0">
                        {u.avatar ? (
                          <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" />
                        ) : (
                          u.name.substring(0, 2).toUpperCase()
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-bold text-slate-900 text-sm">{u.name}</h3>
                          {isCurrent && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-blue-600 text-white">
                              Active
                            </span>
                          )}
                        </div>
                        <span
                          className={`inline-block mt-0.5 px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${getRoleBadgeColor(
                            u.role
                          )}`}
                        >
                          {u.role}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Credentials details */}
                  <div className="space-y-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
                    {/* Login ID / Email */}
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1">
                        <Mail className="w-3 h-3 text-slate-400" />
                        <span>Login ID / Email:</span>
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="font-mono font-bold text-slate-800">{u.email}</span>
                        <button
                          onClick={() => handleCopy(u.email, `${u.id}-email`)}
                          className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer rounded"
                          title="Copy Email"
                        >
                          {copiedField === `${u.id}-email` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Phone Number */}
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1">
                        <Smartphone className="w-3 h-3 text-slate-400" />
                        <span>Phone Login:</span>
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="font-mono text-slate-700">{u.phone}</span>
                        <button
                          onClick={() => handleCopy(u.phone, `${u.id}-phone`)}
                          className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer rounded"
                          title="Copy Phone"
                        >
                          {copiedField === `${u.id}-phone` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Password */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                      <span className="text-slate-500 flex items-center gap-1 font-semibold">
                        <Lock className="w-3 h-3 text-amber-500" />
                        <span>Password:</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-extrabold text-blue-700 px-2 py-0.5 bg-blue-50 border border-blue-200 rounded">
                          {isPasswordVisible ? u.password || 'admin' : '••••••••'}
                        </span>
                        <button
                          type="button"
                          onClick={() => togglePassword(u.id)}
                          className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                          title={isPasswordVisible ? 'Hide Password' : 'Show Password'}
                        >
                          {isPasswordVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(u.password || 'admin', `${u.id}-pass`)}
                          className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                          title="Copy Password"
                        >
                          {copiedField === `${u.id}-pass` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Quick PIN Code */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                      <span className="text-slate-500 flex items-center gap-1">
                        <KeyRound className="w-3 h-3 text-purple-500" />
                        <span>Quick 4-Digit PIN:</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-purple-700 px-2 py-0.5 bg-purple-50 border border-purple-200 rounded">
                          {isPinVisible ? u.pinCode || '1234' : '••••'}
                        </span>
                        <button
                          type="button"
                          onClick={() => togglePin(u.id)}
                          className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                          title={isPinVisible ? 'Hide PIN' : 'Show PIN'}
                        >
                          {isPinVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(u.pinCode || '1234', `${u.id}-pin`)}
                          className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                          title="Copy PIN"
                        >
                          {copiedField === `${u.id}-pin` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Quick Action Button */}
                  <div className="mt-3 flex items-center gap-2">
                    {onSelectUser ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectUser(u.email, u.password || 'admin', u.pinCode || '1234');
                          onClose();
                        }}
                        className="flex-1 py-1.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Sparkles className="w-3 h-3 text-amber-400" />
                        <span>{isBN ? 'এই অ্যাকাউন্টে ফর্ম পূরণ করুন' : 'Auto-Fill in Form'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          quickLoginAsUser(u.id);
                          onClose();
                        }}
                        className="flex-1 py-1.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <UserCheck className="w-3 h-3 text-white" />
                        <span>{isBN ? 'সরাসরি সাইন ইন করুন' : 'Switch & Sign In'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>{isBN ? 'এনক্রিপ্টেড ক্রেডেনশিয়াল স্টোরেজ' : 'Secured ERP Credential Vault'}</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl text-xs transition-colors cursor-pointer"
          >
            {isBN ? 'বন্ধ করুন' : 'Close Vault'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
