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

  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [isLoggedOut, setIsLoggedOut] = useState<boolean>(false);

  const [remainingSeconds, setRemainingSeconds] = useState<number>(30 * 60);
  const [showWarningModal, setShowWarningModal] = useState<boolean>(false);
  const [warningSecondsLeft, setWarningSecondsLeft] = useState<number>(60);

  const lastActivityRef = useRef<number>(Date.now());

  const isLockedRef = useRef<boolean>(false);
  const isLoggedOutRef = useRef<boolean>(false);

  const lastThrottleRef = useRef<number>(Date.now());

  // Clear any existing session lock storage on mount
  useEffect(() => {
    sessionStorage.removeItem(SESSION_STORAGE_KEY_LOCKED);
    sessionStorage.removeItem(SESSION_STORAGE_KEY_LOGGED_OUT);
  }, []);

  // Synchronize configuration from database
  useEffect(() => {
    const handleDbUpdate = () => {
      setSecurityConfig(ERPStore.getSessionSecurityConfig());
    };
    window.addEventListener('erp_database_updated', handleDbUpdate);
    return () => window.removeEventListener('erp_database_updated', handleDbUpdate);
  }, []);

  const lockSession = useCallback((reason: string = 'Inactivity timeout') => {
    // Session locking disabled by user request
  }, []);

  const logout = useCallback(() => {
    // Logout disabled by user request
  }, []);

  const resetInactivityTimer = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    setShowWarningModal(false);
  }, []);

  const unlockSession = useCallback(
    (credentialInput: string): { success: boolean; error?: string } => {
      setIsLocked(false);
      setIsLoggedOut(false);
      return { success: true };
    },
    []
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
