import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { SessionSecurityConfig } from '../types';
import { ERPStore } from '../db/dataStore';
import { dispatchERPToast } from './ToastContext';

interface SessionSecurityContextType {
  isLocked: boolean;
  isLoggedOut: boolean;
  securityConfig: SessionSecurityConfig;
  remainingSeconds: number;
  showWarningModal: boolean;
  warningSecondsLeft: number;
  lockSession: (reason?: string) => void;
  unlockSession: (credentialInput: string) => { success: boolean; error?: string };
  logout: () => void;
  resetInactivityTimer: () => void;
  updateSecurityConfig: (config: Partial<SessionSecurityConfig>) => void;
}

const SessionSecurityContext = createContext<SessionSecurityContextType | undefined>(undefined);

const SESSION_STORAGE_KEY_LOCKED = 'erp_session_is_locked';
const SESSION_STORAGE_KEY_LOGGED_OUT = 'erp_session_is_logged_out';
const SESSION_STORAGE_KEY_LAST_ACTIVITY = 'erp_session_last_activity';

export const SessionSecurityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [securityConfig, setSecurityConfig] = useState<SessionSecurityConfig>(() =>
    ERPStore.getSessionSecurityConfig()
  );

  const [isLocked, setIsLocked] = useState<boolean>(() => {
    return sessionStorage.getItem(SESSION_STORAGE_KEY_LOCKED) === 'true';
  });

  const [isLoggedOut, setIsLoggedOut] = useState<boolean>(() => {
    return sessionStorage.getItem(SESSION_STORAGE_KEY_LOGGED_OUT) === 'true';
  });

  const [remainingSeconds, setRemainingSeconds] = useState<number>(() => (securityConfig.idleTimeoutMinutes || 30) * 60);
  const [showWarningModal, setShowWarningModal] = useState<boolean>(false);
  const [warningSecondsLeft, setWarningSecondsLeft] = useState<number>(60);

  const lastActivityRef = useRef<number>(() => {
    const saved = sessionStorage.getItem(SESSION_STORAGE_KEY_LAST_ACTIVITY);
    return saved ? parseInt(saved, 10) : Date.now();
  });

  const isLockedRef = useRef<boolean>(isLocked);
  isLockedRef.current = isLocked;

  const isLoggedOutRef = useRef<boolean>(isLoggedOut);
  isLoggedOutRef.current = isLoggedOut;

  const lastThrottleRef = useRef<number>(Date.now());

  // Synchronize configuration from database
  useEffect(() => {
    const handleDbUpdate = () => {
      setSecurityConfig(ERPStore.getSessionSecurityConfig());
    };
    window.addEventListener('erp_database_updated', handleDbUpdate);
    return () => window.removeEventListener('erp_database_updated', handleDbUpdate);
  }, []);

  const lockSession = useCallback((reason: string = 'Inactivity timeout') => {
    setIsLocked(true);
    setShowWarningModal(false);
    sessionStorage.setItem(SESSION_STORAGE_KEY_LOCKED, 'true');

    // Auto-create snapshot if enabled
    const config = ERPStore.getSessionSecurityConfig();
    if (config.autoBackupOnLock) {
      try {
        ERPStore.createBackupSnapshot('Auto-Lock Session Snapshot', true);
      } catch (err) {
        console.error('Failed to create snapshot on lock', err);
      }
    }

    ERPStore.updateSessionSecurityConfig({ lastLockedAt: new Date().toISOString() });

    dispatchERPToast({
      type: 'warning',
      title: 'Session Locked',
      message: `Interface locked after ${config.idleTimeoutMinutes || 30} minutes of inactivity to protect ERP data.`,
      durationMs: 6000
    });
  }, []);

  const logout = useCallback(() => {
    setIsLoggedOut(true);
    setIsLocked(true);
    setShowWarningModal(false);
    sessionStorage.setItem(SESSION_STORAGE_KEY_LOGGED_OUT, 'true');
    sessionStorage.setItem(SESSION_STORAGE_KEY_LOCKED, 'true');

    dispatchERPToast({
      type: 'info',
      title: 'Logged Out',
      message: 'You have been securely logged out of the ERP system.',
      durationMs: 5000
    });
  }, []);

  const resetInactivityTimer = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    sessionStorage.setItem(SESSION_STORAGE_KEY_LAST_ACTIVITY, now.toString());
    setShowWarningModal(false);
  }, []);

  const unlockSession = useCallback(
    (credentialInput: string): { success: boolean; error?: string } => {
      const isValid = ERPStore.verifyUnlockCredentials(credentialInput);
      if (isValid) {
        setIsLocked(false);
        setIsLoggedOut(false);
        sessionStorage.removeItem(SESSION_STORAGE_KEY_LOCKED);
        sessionStorage.removeItem(SESSION_STORAGE_KEY_LOGGED_OUT);
        resetInactivityTimer();

        dispatchERPToast({
          type: 'success',
          title: 'Session Restored',
          message: 'Welcome back! Security authentication verified.',
          durationMs: 4000
        });

        return { success: true };
      } else {
        return {
          success: false,
          error: 'Incorrect PIN or Password. Please check and try again.'
        };
      }
    },
    [resetInactivityTimer]
  );

  const updateSecurityConfig = useCallback((newConfig: Partial<SessionSecurityConfig>) => {
    const updated = ERPStore.updateSessionSecurityConfig(newConfig);
    setSecurityConfig(updated);
  }, []);

  // Activity event listener with throttling
  useEffect(() => {
    const handleUserActivity = () => {
      if (isLockedRef.current || isLoggedOutRef.current) return;

      const now = Date.now();
      // Throttle activity updates to once every 1.5 seconds
      if (now - lastThrottleRef.current > 1500) {
        lastThrottleRef.current = now;
        lastActivityRef.current = now;
        sessionStorage.setItem(SESSION_STORAGE_KEY_LAST_ACTIVITY, now.toString());

        if (showWarningModal) {
          setShowWarningModal(false);
        }
      }
    };

    const activityEvents = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click', 'wheel'];
    activityEvents.forEach(event => {
      window.addEventListener(event, handleUserActivity, { passive: true });
    });

    return () => {
      activityEvents.forEach(event => {
        window.removeEventListener(event, handleUserActivity);
      });
    };
  }, [showWarningModal]);

  // Main Inactivity Checker Interval (runs every second)
  useEffect(() => {
    if (!securityConfig.autoLockEnabled) return;

    const timeoutMinutes = securityConfig.idleTimeoutMinutes || 30;
    const timeoutMs = timeoutMinutes * 60 * 1000;
    const warningSeconds = securityConfig.warningSecondsBeforeLock || 60;
    const warningMs = warningSeconds * 1000;

    const interval = setInterval(() => {
      if (isLockedRef.current || isLoggedOutRef.current) return;

      const now = Date.now();
      const last = lastActivityRef.current || now;
      const elapsedMs = now - last;
      const timeLeftMs = Math.max(0, timeoutMs - elapsedMs);
      const totalSecLeft = Math.ceil(timeLeftMs / 1000);

      setRemainingSeconds(totalSecLeft);

      // Check if session has exceeded 30 minutes
      if (elapsedMs >= timeoutMs) {
        lockSession(`Idle session timeout of ${timeoutMinutes} minutes`);
        return;
      }

      // Check if warning popup should be shown (e.g. within last 60 seconds)
      if (elapsedMs >= timeoutMs - warningMs) {
        setShowWarningModal(true);
        setWarningSecondsLeft(totalSecLeft);
      } else {
        setShowWarningModal(false);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [securityConfig, lockSession]);

  return (
    <SessionSecurityContext.Provider
      value={{
        isLocked,
        isLoggedOut,
        securityConfig,
        remainingSeconds,
        showWarningModal,
        warningSecondsLeft,
        lockSession,
        unlockSession,
        logout,
        resetInactivityTimer,
        updateSecurityConfig
      }}
    >
      {children}
    </SessionSecurityContext.Provider>
  );
};

export const useSessionSecurity = () => {
  const context = useContext(SessionSecurityContext);
  if (!context) {
    throw new Error('useSessionSecurity must be used within a SessionSecurityProvider');
  }
  return context;
};
