import React from 'react';
import { Check, X, Shield, ShieldAlert, ShieldCheck } from 'lucide-react';

interface PasswordStrengthIndicatorProps {
  password: string;
  showDetails?: boolean;
  isBN?: boolean;
}

export interface PasswordStrengthResult {
  score: number; // 0 to 4
  label: string;
  labelBN: string;
  colorClass: string;
  barColorClass: string;
  feedback: string;
  feedbackBN: string;
  checks: {
    length: boolean;
    hasUppercase: boolean;
    hasLowercase: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
  };
}

export const calculatePasswordStrength = (password: string): PasswordStrengthResult => {
  if (!password) {
    return {
      score: 0,
      label: 'Empty',
      labelBN: 'খালি',
      colorClass: 'text-slate-400',
      barColorClass: 'bg-slate-700',
      feedback: 'Enter a password to inspect security rating',
      feedbackBN: 'পাসওয়ার্ডের নিরাপত্তা যাচাই করতে পাসওয়ার্ড লিখুন',
      checks: {
        length: false,
        hasUppercase: false,
        hasLowercase: false,
        hasNumber: false,
        hasSpecial: false
      }
    };
  }

  const checks = {
    length: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password)
  };

  let points = 0;
  if (password.length >= 4) points += 1;
  if (checks.length) points += 1;
  if (checks.hasNumber) points += 1;
  if (checks.hasUppercase || checks.hasSpecial) points += 1;

  // Level mapping
  if (password.length < 4) {
    return {
      score: 1,
      label: 'Very Weak',
      labelBN: 'খুবই দুর্বল',
      colorClass: 'text-rose-400',
      barColorClass: 'bg-rose-500',
      feedback: 'Too short (minimum 4 characters required for local access)',
      feedbackBN: 'খুব ছোট (কমপক্ষে ৪ অক্ষর প্রয়োজন)',
      checks
    };
  }

  if (points === 1) {
    return {
      score: 1,
      label: 'Weak',
      labelBN: 'দুর্বল',
      colorClass: 'text-rose-400',
      barColorClass: 'bg-rose-500',
      feedback: 'Weak password. Add numbers or longer phrases for better security.',
      feedbackBN: 'দুর্বল পাসওয়ার্ড। আরও সংখ্যা বা বড় বাক্য যোগ করুন।',
      checks
    };
  } else if (points === 2) {
    return {
      score: 2,
      label: 'Fair / Medium',
      labelBN: 'মোটামুটি',
      colorClass: 'text-amber-400',
      barColorClass: 'bg-amber-500',
      feedback: 'Moderate strength. Add uppercase letters and symbols (!@#$).',
      feedbackBN: 'মোটামুটি শক্তিশালী। বড় হাতের অক্ষর এবং প্রতীক (!@#$) যোগ করুন।',
      checks
    };
  } else if (points === 3) {
    return {
      score: 3,
      label: 'Strong',
      labelBN: 'শক্তিশালী',
      colorClass: 'text-emerald-400',
      barColorClass: 'bg-emerald-500',
      feedback: 'Strong password. Good for staff & POS operator security.',
      feedbackBN: 'শক্তিশালী পাসওয়ার্ড। কর্মীদের জন্য নিরাপদ।',
      checks
    };
  } else {
    return {
      score: 4,
      label: 'Very Strong',
      labelBN: 'অত্যন্ত শক্তিশালী',
      colorClass: 'text-blue-400',
      barColorClass: 'bg-blue-500',
      feedback: 'Optimal cryptographic security for Administrator accounts.',
      feedbackBN: 'সুপার অ্যাডমিনের জন্য সর্বোত্তম নিরাপদ পাসওয়ার্ড।',
      checks
    };
  }
};

export const PasswordStrengthIndicator: React.FC<PasswordStrengthIndicatorProps> = ({
  password,
  showDetails = false,
  isBN = false
}) => {
  if (!password) return null;

  const strength = calculatePasswordStrength(password);
  const totalBars = 4;

  return (
    <div className="space-y-1.5 pt-1 animate-in fade-in duration-200">
      {/* Strength Bar & Label */}
      <div className="flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1.5 font-medium">
          {strength.score <= 1 ? (
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
          ) : strength.score === 2 ? (
            <Shield className="w-3.5 h-3.5 text-amber-400" />
          ) : (
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          )}
          <span className="text-slate-400">
            {isBN ? 'পাসওয়ার্ডের শক্তি:' : 'Password Strength:'}
          </span>
          <span className={`font-bold ${strength.colorClass}`}>
            {isBN ? strength.labelBN : strength.label}
          </span>
        </div>

        <span className="text-[10px] text-slate-500 font-mono">
          {password.length} {isBN ? 'অক্ষর' : 'chars'}
        </span>
      </div>

      {/* Multi-segment meter */}
      <div className="grid grid-cols-4 gap-1.5 h-1.5 w-full">
        {Array.from({ length: totalBars }).map((_, index) => {
          const isActive = index < strength.score;
          return (
            <div
              key={index}
              className={`h-full rounded-full transition-all duration-300 ${
                isActive ? strength.barColorClass : 'bg-slate-800'
              }`}
            />
          );
        })}
      </div>

      {/* Optional Detailed Security Checklist */}
      {showDetails && (
        <div className="grid grid-cols-2 gap-x-2 gap-y-1 pt-1.5 text-[10px] text-slate-400">
          <div className={`flex items-center gap-1 ${strength.checks.length ? 'text-emerald-400' : 'text-slate-500'}`}>
            {strength.checks.length ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
            <span>{isBN ? '৮+ অক্ষর' : '8+ characters'}</span>
          </div>
          <div className={`flex items-center gap-1 ${strength.checks.hasNumber ? 'text-emerald-400' : 'text-slate-500'}`}>
            {strength.checks.hasNumber ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
            <span>{isBN ? 'সংখ্যা (০-৯)' : 'Numbers (0-9)'}</span>
          </div>
          <div className={`flex items-center gap-1 ${strength.checks.hasUppercase ? 'text-emerald-400' : 'text-slate-500'}`}>
            {strength.checks.hasUppercase ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
            <span>{isBN ? 'বড় হাতের অক্ষর (A-Z)' : 'Uppercase (A-Z)'}</span>
          </div>
          <div className={`flex items-center gap-1 ${strength.checks.hasSpecial ? 'text-emerald-400' : 'text-slate-500'}`}>
            {strength.checks.hasSpecial ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
            <span>{isBN ? 'প্রতীক / স্পেশাল চিহ্ন' : 'Symbols (!@#$)'}</span>
          </div>
        </div>
      )}
    </div>
  );
};
