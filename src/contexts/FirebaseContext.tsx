import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  isFirebaseConfigured,
  BOOTSTRAPPED_ADMIN_EMAIL,
  FIREBASE_CONFIG_META,
  testConnection,
} from '../lib/firebase';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminChecking: boolean;
  authError: string | null;
  authErrorCode: string | null;
  dbConnected: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const FirebaseContext = createContext<FirebaseContextValue | undefined>(undefined);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminChecking, setAdminChecking] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);
  const [dbConnected, setDbConnected] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setDbConnected(false);
      return;
    }
    let active = true;
    testConnection().then((ok) => {
      if (active) setDbConnected(ok);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setUser(null);
      setIsAdmin(false);
      setAdminChecking(false);
      setAuthReady(true);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      setAuthErrorCode(null);

      if (!nextUser) {
        setIsAdmin(false);
        setAdminChecking(false);
        setAuthReady(true);
        return;
      }

      const verifiedEmail =
        nextUser.emailVerified &&
        nextUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      if (verifiedEmail) {
        setIsAdmin(true);
        setAdminChecking(false);
        setAuthReady(true);
        return;
      }

      setAdminChecking(true);
      try {
        const snap = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(snap.exists() && nextUser.emailVerified);
      } catch {
        setIsAdmin(false);
      } finally {
        setAdminChecking(false);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthErrorCode(null);
    if (!isFirebaseConfigured) {
      setAuthErrorCode('auth/not-configured');
      setAuthError(
        'Firebase is not configured in this environment. Set VITE_FIREBASE_* variables in .env or add firebase-applet-config.json to enable admin sign-in.'
      );
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      setAuthErrorCode(code || null);
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Sign-in popup was closed before completing.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Browser blocked the sign-in popup. Please allow popups for this site.');
      } else if (code === 'auth/unauthorized-domain') {
        const host = window.location.hostname;
        setAuthError(
          `Domain "${host}" is not authorized in Firebase project "${FIREBASE_CONFIG_META.projectId}" (authDomain: ${FIREBASE_CONFIG_META.authDomain}). Confirm you added the bare hostname "${host}" (no https:// or trailing slash) inside THAT exact project under Authentication → Settings → Authorized domains.`
        );
      } else if (code === 'auth/network-request-failed') {
        setAuthError('Network error reaching Firebase Auth. Check your connection and try again.');
      } else {
        setAuthError(
          error instanceof Error ? error.message : 'Unable to sign in with Google right now.'
        );
      }
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    setAuthErrorCode(null);
    if (!isFirebaseConfigured) return;
    try {
      await signOut(auth);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Sign out failed.');
    }
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
    setAuthErrorCode(null);
  }, []);

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        adminChecking,
        authError,
        authErrorCode,
        dbConnected,
        signInWithGoogle,
        signOutUser,
        clearAuthError,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside a FirebaseProvider');
  }
  return ctx;
}
