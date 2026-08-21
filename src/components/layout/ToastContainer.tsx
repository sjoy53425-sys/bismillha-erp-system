import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Info,
  X,
  Cloud,
  HardDrive,
  Database,
  ArrowRight,
  ExternalLink
} from 'lucide-react';
import { ToastItem, ToastType } from '../../types';
import { useLanguage } from '../../context/LanguageContext';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
  onNavigate?: (route: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss, onNavigate }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-4 right-4 z-50 flex flex-col gap-3 w-full max-w-sm sm:max-w-md pointer-events-none px-3 sm:px-0"
      aria-live="polite"
    >
      {toasts.map(toast => (
        <ToastCard key={toast.id} toast={toast} onDismiss={onDismiss} onNavigate={onNavigate} />
      ))}
    </div>
  );
};

interface ToastCardProps {
  toast: ToastItem;
  onDismiss: (id: string) => void;
  onNavigate?: (route: string) => void;
}

const ToastCard: React.FC<ToastCardProps> = ({ toast, onDismiss, onNavigate }) => {
  const { language } = useLanguage();
  const isBN = language === 'BN';

  const duration = toast.durationMs || 6500;
  const [progress, setProgress] = useState(100);
  const [isPaused, setIsPaused] = useState(false);
  const startTimeRef = useRef<number>(Date.now());
  const remainingTimeRef = useRef<number>(duration);

  useEffect(() => {
    if (isPaused) return;

    const interval = 50;
    const timer = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const currentRemaining = Math.max(0, remainingTimeRef.current - elapsed);
      const pct = (currentRemaining / duration) * 100;
      setProgress(pct);

      if (currentRemaining <= 0) {
        clearInterval(timer);
        onDismiss(toast.id);
      }
    }, interval);

    return () => clearInterval(timer);
  }, [isPaused, duration, onDismiss, toast.id]);

  const handleMouseEnter = () => {
    setIsPaused(true);
    const elapsed = Date.now() - startTimeRef.current;
    remainingTimeRef.current = Math.max(0, remainingTimeRef.current - elapsed);
  };

  const handleMouseLeave = () => {
    startTimeRef.current = Date.now();
    setIsPaused(false);
  };

  const getTypeStyles = (type: ToastType) => {
    switch (type) {
      case 'backup':
        return {
          cardBg: 'bg-slate-900 text-white border-emerald-500/40 shadow-xl shadow-emerald-950/20',
          iconBg: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
          icon: <ShieldCheck className="w-5 h-5 text-emerald-400" />,
          badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
          badgeText: isBN ? 'স্বয়ংক্রিয় ব্যাকআপ' : 'Automated Backup',
          progressBarBg: 'bg-emerald-500'
        };
      case 'success':
        return {
          cardBg: 'bg-slate-900 text-white border-emerald-500/30 shadow-xl shadow-emerald-950/20',
          iconBg: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
          icon: <CheckCircle2 className="w-5 h-5 text-emerald-400" />,
          badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
          badgeText: isBN ? 'সফল হয়েছে' : 'System Success',
          progressBarBg: 'bg-emerald-500'
        };
      case 'error':
        return {
          cardBg: 'bg-slate-900 text-white border-rose-500/40 shadow-xl shadow-rose-950/30',
          iconBg: 'bg-rose-500/20 text-rose-400 border border-rose-500/40',
          icon: <AlertTriangle className="w-5 h-5 text-rose-400" />,
          badgeBg: 'bg-rose-500/25 text-rose-300 border-rose-500/40',
          badgeText: isBN ? 'সিস্টেম ত্রুটি' : 'System Alert',
          progressBarBg: 'bg-rose-500'
        };
      case 'warning':
        return {
          cardBg: 'bg-slate-900 text-white border-amber-500/40 shadow-xl shadow-amber-950/20',
          iconBg: 'bg-amber-500/15 text-amber-400 border border-amber-500/30',
          icon: <AlertCircle className="w-5 h-5 text-amber-400" />,
          badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
          badgeText: isBN ? 'সতর্কবার্তা' : 'Warning',
          progressBarBg: 'bg-amber-500'
        };
      case 'info':
      default:
        return {
          cardBg: 'bg-slate-900 text-white border-blue-500/40 shadow-xl shadow-blue-950/20',
          iconBg: 'bg-blue-500/15 text-blue-400 border border-blue-500/30',
          icon: <Info className="w-5 h-5 text-blue-400" />,
          badgeBg: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
          badgeText: isBN ? 'সিস্টেম তথ্য' : 'Information',
          progressBarBg: 'bg-blue-500'
        };
    }
  };

  const config = getTypeStyles(toast.type);

  return (
    <div
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`pointer-events-auto relative rounded-2xl border p-4 transition-all duration-200 transform animate-in slide-in-from-top-3 fade-in overflow-hidden ${config.cardBg}`}
      role="alert"
    >
      <div className="flex items-start gap-3">
        {/* Type Icon */}
        <div className={`p-2.5 rounded-xl shrink-0 mt-0.5 ${config.iconBg}`}>{config.icon}</div>

        {/* Content Body */}
        <div className="flex-1 min-w-0 pr-6">
          {/* Top category & time */}
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${config.badgeBg}`}>
              {config.badgeText}
            </span>
            {toast.timestamp && (
              <span className="text-[10px] text-slate-400 font-mono">{toast.timestamp}</span>
            )}
          </div>

          {/* Title */}
          <h4 className="text-xs font-bold text-white tracking-tight">{toast.title}</h4>

          {/* Description */}
          <p className="text-xs text-slate-300 mt-1 leading-relaxed">{toast.message}</p>

          {/* Count chips if provided */}
          {toast.meta?.counts && (
            <div className="flex flex-wrap items-center gap-1.5 mt-2.5 pt-2 border-t border-slate-800">
              {toast.meta.counts.products !== undefined && (
                <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 text-[10px] font-medium border border-slate-700">
                  📦 {toast.meta.counts.products} {isBN ? 'পণ্য' : 'Products'}
                </span>
              )}
              {toast.meta.counts.sales !== undefined && (
                <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 text-[10px] font-medium border border-slate-700">
                  🧾 {toast.meta.counts.sales} {isBN ? 'বিক্রয় বিল' : 'Invoices'}
                </span>
              )}
              {toast.meta.counts.customers !== undefined && (
                <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 text-[10px] font-medium border border-slate-700">
                  👥 {toast.meta.counts.customers} {isBN ? 'গ্রাহক' : 'Customers'}
                </span>
              )}
            </div>
          )}

          {/* Optional Action Button or View Backups shortcut */}
          <div className="flex items-center gap-2 mt-3">
            {toast.action ? (
              <button
                type="button"
                onClick={() => {
                  toast.action?.onClick();
                  onDismiss(toast.id);
                }}
                className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-xs"
              >
                <span>{toast.action.label}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            ) : toast.type === 'backup' && onNavigate ? (
              <button
                type="button"
                onClick={() => {
                  onNavigate('set-backup');
                  onDismiss(toast.id);
                }}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors border border-slate-700"
              >
                <HardDrive className="w-3 h-3 text-emerald-400" />
                <span>{isBN ? 'ব্যাকআপ হিস্ট্রি দেখুন' : 'View Backups'}</span>
                <ArrowRight className="w-3 h-3 ml-0.5 text-slate-400" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={() => onDismiss(toast.id)}
          className="absolute top-3 right-3 p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg cursor-pointer transition-colors"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Progress Bar Countdown */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-800/80">
        <div
          className={`h-full transition-all duration-75 ease-linear ${config.progressBarBg}`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
};
