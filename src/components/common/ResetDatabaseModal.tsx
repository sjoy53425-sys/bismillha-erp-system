import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  X,
  Database,
  Cloud,
  Layers,
  ShoppingBag,
  Users,
  FileText,
  Loader2,
  ShieldAlert
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';

interface ResetDatabaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const ResetDatabaseModal: React.FC<ResetDatabaseModalProps> = ({
  isOpen,
  onClose,
  onSuccess
}) => {
  const { language } = useLanguage();
  const isBN = language === 'BN';
  const { addToast } = useToast();

  const [syncCloud, setSyncCloud] = useState(true);
  const [emptySlate, setEmptySlate] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [resetCounts, setResetCounts] = useState<{ products?: number; customers?: number; sales?: number }>({});

  if (!isOpen) return null;

  const handleExecuteReset = async () => {
    setIsResetting(true);
    try {
      const res = await ERPStore.resetToSeed(syncCloud, emptySlate);
      if (res.success) {
        setResetCounts(res.counts || {});
        setResetDone(true);
        addToast({
          type: 'success',
          title: isBN ? 'ডেটাবেস রিসেট' : 'Database Reset',
          message: isBN
            ? 'ডেটাবেস সফলভাবে রিসেট হয়েছে!'
            : 'Database successfully cleaned and reset!'
        });
        if (onSuccess) onSuccess();
        setTimeout(() => {
          setIsResetting(false);
          setResetDone(false);
          setConfirmText('');
          onClose();
        }, 1800);
      } else {
        setIsResetting(false);
        addToast({
          type: 'error',
          title: isBN ? 'রিসেট ব্যর্থ' : 'Reset Failed',
          message: isBN ? 'ডেটাবেস রিসেট করা সম্ভব হয়নি' : 'Failed to reset database'
        });
      }
    } catch (err: any) {
      setIsResetting(false);
      addToast({
        type: 'error',
        title: isBN ? 'ত্রুটি' : 'Error',
        message: err?.message || 'Error occurred during reset'
      });
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 overflow-hidden relative"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 bg-rose-500/10 text-rose-600 rounded-xl">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800">
                  {isBN ? 'নমুনা ডেটাবেস রিসেট (Reset Sample Database)' : 'Reset Sample Database'}
                </h3>
                <p className="text-xs text-slate-500">
                  {isBN ? 'সফটওয়্যারের প্রাথমিক ডেমো ডেটায় ফিরে যান' : 'Restore factory default starter records & clean testing state'}
                </p>
              </div>
            </div>
            {!isResetting && !resetDone && (
              <button
                onClick={onClose}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {resetDone ? (
            /* Success View */
            <div className="py-8 text-center space-y-3">
              <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto animate-bounce">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-base font-bold text-slate-800">
                {isBN ? 'ডেটাবেস সফলভাবে রিসেট সম্পন্ন হয়েছে!' : 'Database Successfully Reset!'}
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {isBN
                  ? `প্রাথমিক ডেমো প্রোডাক্ট (${resetCounts.products || 12}+), কাস্টমার (${resetCounts.customers || 10}+), এবং স্ট্যান্ডার্ড ব্যালেন্স লোড হয়েছে।`
                  : `Default sample catalog (${resetCounts.products || 12}+ products, ${resetCounts.customers || 10}+ customers, clean invoices) successfully restored.`}
              </p>
            </div>
          ) : (
            /* Confirmation Form */
            <div className="space-y-4 pt-4">
              {/* Warning Box */}
              <div className="p-3.5 rounded-xl bg-rose-50/80 border border-rose-200 text-rose-900 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-rose-800">
                  <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{isBN ? 'সতর্কতা: বর্তমান পরিবর্তনসমূহ মুছে যাবে' : 'Warning: Current edits will be replaced'}</span>
                </div>
                <p className="text-[11px] text-rose-700 leading-relaxed">
                  {isBN
                    ? 'এটি আপনার টেস্ট ট্রানজেকশন, কাস্টমার বাকি, নতুন তৈরি করা পণ্য মুছে দিয়ে প্রাথমিক স্টার্টার ডেটা (Electronics, Appliances, Smart TV ইত্যাদি) লোড করবে।'
                    : 'This action will clear test transactions and custom records, reloading fresh starter catalog items, standard categories, accounts, and sample customers.'}
                </p>
              </div>

               {/* What will be restored summary */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-blue-600 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-800">{emptySlate ? (isBN ? '০ প্রোডাক্ট (খালি)' : '0 Products') : (isBN ? 'ডিফল্ট প্রোডাক্ট' : '15+ Sample Products')}</div>
                    <div className="text-[10px] text-slate-500">{emptySlate ? (isBN ? 'শূন্য ক্যাটালগ' : 'Clean inventory shelves') : (isBN ? 'টিভি, ফ্রিজ, ফ্যান ইত্যাদি' : 'Electronics & Appliances')}</div>
                  </div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-2">
                  <Users className="w-4 h-4 text-indigo-600 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-800">{emptySlate ? (isBN ? '০ কাস্টমার (খালি)' : '0 Customers') : (isBN ? 'নমুনা কাস্টমার' : 'Sample Customers')}</div>
                    <div className="text-[10px] text-slate-500">{emptySlate ? (isBN ? 'কোনো বাকি নেই' : 'No prior credit records') : (isBN ? 'ব্যালেন্স ও প্রোফাইল' : 'Standard demo accounts')}</div>
                  </div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-600 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-800">{emptySlate ? (isBN ? '০ ইনভয়েস' : '0 Invoices') : (isBN ? 'ইনভয়েস ও কিস্তি' : 'Starter Invoices')}</div>
                    <div className="text-[10px] text-slate-500">{emptySlate ? (isBN ? 'শুরু থেকে শুরু' : 'Clean transaction books') : (isBN ? 'নমুনা সেলস রেকর্ড' : 'Sample sales & installments')}</div>
                  </div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-800">{emptySlate ? (isBN ? 'শূন্য অ্যাকাউন্টস' : 'Zero Balances') : (isBN ? 'ক্যাশ ও ব্যাংক' : 'Clean Ledger Accounts')}</div>
                    <div className="text-[10px] text-slate-500">{emptySlate ? (isBN ? 'সব ব্যালেন্স ০' : 'Cash/Bank at ৳0.00') : (isBN ? 'প্রারম্ভিক ব্যালেন্স' : 'Starting balances restored')}</div>
                  </div>
                </div>
              </div>

              {/* Reset Mode Selection */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">
                  {isBN ? 'রিসেট মোড নির্বাচন করুন' : 'Select Business Start Mode'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEmptySlate(true)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      emptySlate
                        ? 'bg-rose-50 border-rose-500 text-rose-900 shadow-xs ring-2 ring-rose-500/20'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-bold text-xs">
                      {isBN ? 'সম্পূর্ণ শূন্য স্লেট (Empty Slate)' : 'Absolute Empty Slate'}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {isBN ? '০ পণ্য, ০ কাস্টমার, ০ ইনভয়েস' : '0 products, 0 customers, 0 invoices (Start fresh)'}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmptySlate(false)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      !emptySlate
                        ? 'bg-blue-50 border-blue-500 text-blue-900 shadow-xs ring-2 ring-blue-500/20'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-bold text-xs">
                      {isBN ? 'নমুনা ক্যাটালগ (Sample Data)' : 'Starter Sample Catalog'}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {isBN ? 'নমুনা পণ্য ও কাস্টমার সহ' : 'Preset demo catalog & customers'}
                    </div>
                  </button>
                </div>
              </div>

              {/* Cloud Sync Option */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Cloud className="w-4 h-4 text-blue-600 shrink-0" />
                  <div>
                    <span className="text-xs font-bold text-slate-800">
                      {isBN ? 'ক্লাউড ফায়ারস্টোর ডেটাও রিসেট করুন' : 'Also Re-Seed Cloud Firestore'}
                    </span>
                    <p className="text-[10px] text-slate-500">
                      {isBN ? 'ক্লাউড ডেটাবেসকেও নমুনা ডেটায় সিঙ্ক করবে' : 'Push clean seed data to connected Firestore collections'}
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={syncCloud}
                  onChange={e => setSyncCloud(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded-md border-slate-300 focus:ring-blue-500 cursor-pointer"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={isResetting}
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer transition-colors"
                >
                  {isBN ? 'বাতিল' : 'Cancel'}
                </button>

                <button
                  type="button"
                  disabled={isResetting}
                  onClick={handleExecuteReset}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-sm shadow-rose-600/20 cursor-pointer transition-all"
                >
                  {isResetting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{isBN ? 'রিসেট হচ্ছে...' : 'Resetting Database...'}</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-4 h-4" />
                      <span>{isBN ? 'হ্যাঁ, নমুনা ডেটায় রিসেট করুন' : 'Confirm Reset Sample Database'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
