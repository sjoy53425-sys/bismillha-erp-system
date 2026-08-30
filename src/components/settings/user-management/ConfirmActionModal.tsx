import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  Trash2,
  Power,
  ShieldAlert,
  X,
  Check,
  ArrowRight,
  ArrowLeft,
  KeyRound,
  UserX
} from 'lucide-react';

export interface ConfirmActionConfig {
  isOpen: boolean;
  type: 'delete_user' | 'toggle_user_status' | 'delete_role' | 'toggle_role_status' | 'general';
  title: string;
  message: string;
  confirmText: string;
  cancelText?: string;
  isDestructive?: boolean;
  requireTwoStep?: boolean;
  verificationWord?: string;
  onConfirm: () => void;
  onCancel: () => void;
  metadata?: {
    itemName?: string;
    itemType?: string;
    itemDetails?: string;
    warningNote?: string;
  };
}

export const ConfirmActionModal: React.FC<ConfirmActionConfig> = ({
  isOpen,
  type,
  title,
  message,
  confirmText,
  cancelText = 'Cancel',
  isDestructive = false,
  requireTwoStep,
  verificationWord = 'DELETE',
  onConfirm,
  onCancel,
  metadata
}) => {
  // Determine if this modal should use the two-step verification flow
  const isTwoStep = requireTwoStep ?? (isDestructive || type === 'delete_user' || type === 'delete_role');

  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [typedVerification, setTypedVerification] = useState('');
  const [hasAcknowledged, setHasAcknowledged] = useState(false);

  // Reset internal state whenever modal is opened or closed
  useEffect(() => {
    if (isOpen) {
      setCurrentStep(1);
      setTypedVerification('');
      setHasAcknowledged(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isVerificationMatched = typedVerification.trim().toUpperCase() === verificationWord.toUpperCase();
  const canFinalizeDelete = isTwoStep ? (isVerificationMatched && hasAcknowledged) : true;

  const handleClose = () => {
    setCurrentStep(1);
    setTypedVerification('');
    setHasAcknowledged(false);
    onCancel();
  };

  const handleFinalConfirm = () => {
    if (isTwoStep && !canFinalizeDelete) return;
    onConfirm();
  };

  return (
    <AnimatePresence>
      <div
        id="confirm-action-modal-backdrop"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
        onClick={handleClose}
      >
        <motion.div
          id="confirm-action-modal-content"
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top accent bar */}
          <div
            className={`h-2 w-full ${
              isDestructive ? 'bg-rose-500' : 'bg-amber-500'
            }`}
          />

          <div className="p-6">
            {/* Header & Step Tracker for Two-Step flows */}
            <div className="flex items-start gap-4">
              <div
                className={`p-3 rounded-2xl shrink-0 ${
                  isDestructive
                    ? 'bg-rose-100 text-rose-600'
                    : 'bg-amber-100 text-amber-600'
                }`}
              >
                {type === 'delete_user' ? (
                  <UserX className="w-6 h-6" />
                ) : isDestructive ? (
                  <Trash2 className="w-6 h-6" />
                ) : type.includes('status') ? (
                  <Power className="w-6 h-6" />
                ) : (
                  <AlertTriangle className="w-6 h-6" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 leading-tight">
                      {title}
                    </h3>
                    {isTwoStep && (
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                            currentStep === 1
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          Step {currentStep} of 2:{' '}
                          {currentStep === 1 ? 'Impact Assessment' : 'Final Verification'}
                        </span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleClose}
                    className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Modal Body */}
            <div className="mt-4">
              {/* STEP 1: Impact Assessment */}
              {(!isTwoStep || currentStep === 1) && (
                <div className="space-y-3">
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {message}
                  </p>

                  {metadata?.itemName && (
                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
                      <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Target {metadata.itemType || 'Record'}:
                      </div>
                      <div className="text-sm font-bold text-slate-900 truncate">
                        {metadata.itemName}
                      </div>
                      {metadata.itemDetails && (
                        <div className="text-xs text-slate-500">
                          {metadata.itemDetails}
                        </div>
                      )}
                    </div>
                  )}

                  {metadata?.warningNote && (
                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-800 flex items-start gap-2.5">
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                      <span>{metadata.warningNote}</span>
                    </div>
                  )}

                  {isTwoStep && (
                    <div className="p-3 bg-rose-50/70 rounded-xl border border-rose-200/80 text-xs text-rose-700 flex items-start gap-2">
                      <KeyRound className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                      <div>
                        <span className="font-bold">Security Requirement:</span> A 2-step verification check is mandatory before permanent database removal to prevent accidental data loss.
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 2: Explicit Verification Check */}
              {isTwoStep && currentStep === 2 && (
                <div className="space-y-4">
                  <div className="p-3.5 bg-rose-50 rounded-xl border border-rose-200 text-xs text-rose-900 space-y-1.5">
                    <div className="font-bold flex items-center gap-1.5 text-rose-800">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      Critical Database Operation
                    </div>
                    <p className="leading-relaxed">
                      You are about to permanently delete{' '}
                      <strong className="text-rose-950 font-bold underline">
                        {metadata?.itemName || 'this user'}
                      </strong>
                      . This will permanently wipe access credentials, assigned permissions, and database records.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Type <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-rose-700 font-extrabold border border-slate-200">{verificationWord}</span> to confirm:
                    </label>
                    <input
                      type="text"
                      id="verification-word-input"
                      value={typedVerification}
                      onChange={(e) => setTypedVerification(e.target.value)}
                      placeholder={`Type "${verificationWord}"`}
                      autoFocus
                      className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-mono border focus:outline-hidden transition-all ${
                        isVerificationMatched
                          ? 'border-emerald-500 bg-emerald-50/30 text-emerald-900 ring-2 ring-emerald-500/20'
                          : 'border-slate-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                      }`}
                    />
                  </div>

                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer select-none hover:bg-slate-100/70 transition-colors">
                    <input
                      type="checkbox"
                      id="acknowledge-checkbox"
                      checked={hasAcknowledged}
                      onChange={(e) => setHasAcknowledged(e.target.checked)}
                      className="mt-0.5 w-4 h-4 text-rose-600 rounded border-slate-300 focus:ring-rose-500 cursor-pointer"
                    />
                    <span className="text-xs text-slate-700 font-medium leading-relaxed">
                      I understand this action is irreversible and permanently removes the record from the database.
                    </span>
                  </label>
                </div>
              )}
            </div>

            {/* Modal Footer Controls */}
            <div className="mt-6 flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
              {/* Back button or simple cancel */}
              {isTwoStep && currentStep === 2 ? (
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium text-sm hover:bg-slate-50 flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Step 1</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-medium text-sm hover:bg-slate-50 transition-colors"
                >
                  {cancelText}
                </button>
              )}

              {/* Next step or Confirm button */}
              {isTwoStep && currentStep === 1 ? (
                <button
                  type="button"
                  id="confirm-modal-step1-continue"
                  onClick={() => setCurrentStep(2)}
                  className={`px-5 py-2.5 rounded-xl font-semibold text-sm text-white shadow-sm flex items-center gap-2 transition-all active:scale-95 ${
                    isDestructive
                      ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20'
                      : 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20'
                  }`}
                >
                  <span>Proceed to Final Step</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  id="confirm-modal-final-action"
                  disabled={isTwoStep && !canFinalizeDelete}
                  onClick={handleFinalConfirm}
                  className={`px-5 py-2.5 rounded-xl font-semibold text-sm text-white shadow-sm flex items-center gap-2 transition-all active:scale-95 ${
                    isTwoStep && !canFinalizeDelete
                      ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                      : isDestructive
                      ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20'
                      : 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20'
                  }`}
                >
                  {isDestructive ? (
                    <Trash2 className="w-4 h-4" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>{confirmText}</span>
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
