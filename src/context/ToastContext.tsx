import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ToastItem, ToastType } from '../types';
import { ToastContainer } from '../components/layout/ToastContainer';

interface ToastContextType {
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, 'id'>) => string;
  removeToast: (id: string) => void;
  clearAllToasts: () => void;
  toast: {
    success: (title: string, message: string, options?: Partial<ToastItem>) => string;
    error: (title: string, message: string, options?: Partial<ToastItem>) => string;
    warning: (title: string, message: string, options?: Partial<ToastItem>) => string;
    info: (title: string, message: string, options?: Partial<ToastItem>) => string;
    backup: (title: string, message: string, options?: Partial<ToastItem>) => string;
  };
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const dispatchERPToast = (toast: Omit<ToastItem, 'id'>) => {
  if (typeof window !== 'undefined') {
    const event = new CustomEvent('erp_toast_alert', {
      detail: {
        ...toast,
        id: 'toast-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7)
      }
    });
    window.dispatchEvent(event);
  }
};

export const ToastProvider: React.FC<{ children: React.ReactNode; onNavigate?: (route: string) => void }> = ({
  children,
  onNavigate
}) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const clearAllToasts = useCallback(() => {
    setToasts([]);
  }, []);

  const addToast = useCallback((toastData: Omit<ToastItem, 'id'>): string => {
    const id = 'toast-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
    const newToast: ToastItem = {
      ...toastData,
      id,
      timestamp: toastData.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      durationMs: toastData.durationMs !== undefined ? toastData.durationMs : 6500
    };

    setToasts(prev => [newToast, ...prev.slice(0, 4)]); // Keep max 5 visible at once
    return id;
  }, []);

  // Listen for global custom events from background tasks or stores
  useEffect(() => {
    const handleCustomToast = (event: Event) => {
      const customEvent = event as CustomEvent<ToastItem>;
      if (customEvent.detail) {
        const item = customEvent.detail;
        addToast({
          type: item.type || 'info',
          title: item.title,
          message: item.message,
          timestamp: item.timestamp,
          durationMs: item.durationMs,
          action: item.action,
          meta: item.meta
        });
      }
    };

    window.addEventListener('erp_toast_alert', handleCustomToast);
    return () => window.removeEventListener('erp_toast_alert', handleCustomToast);
  }, [addToast]);

  const toastHelpers = {
    success: (title: string, message: string, options?: Partial<ToastItem>) =>
      addToast({ type: 'success', title, message, ...options }),
    error: (title: string, message: string, options?: Partial<ToastItem>) =>
      addToast({ type: 'error', title, message, durationMs: 8500, ...options }),
    warning: (title: string, message: string, options?: Partial<ToastItem>) =>
      addToast({ type: 'warning', title, message, ...options }),
    info: (title: string, message: string, options?: Partial<ToastItem>) =>
      addToast({ type: 'info', title, message, ...options }),
    backup: (title: string, message: string, options?: Partial<ToastItem>) =>
      addToast({
        type: 'backup',
        title,
        message,
        durationMs: 7500,
        meta: { category: 'backup', ...options?.meta },
        ...options
      })
  };

  return (
    <ToastContext.Provider
      value={{
        toasts,
        addToast,
        removeToast,
        clearAllToasts,
        toast: toastHelpers
      }}
    >
      {children}
      <ToastContainer toasts={toasts} onDismiss={removeToast} onNavigate={onNavigate} />
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
