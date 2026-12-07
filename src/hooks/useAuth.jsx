import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  subscribeToAuth,
  checkIsAdmin,
  logoutUser,
  registerWithEmail,
  signInWithEmail,
  signInWithGoogle,
  completeGoogleRedirectSignIn,
} from '../firebase/auth';
import { isFirebaseConfigured } from '../firebase/firebase';
import { fetchUserRegistrations } from '../firebase/firestore';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [userRegistrations, setUserRegistrations] = useState([]);

  const refreshRegistrations = useCallback(async (uid) => {
    const targetUid = uid || user?.uid;
    if (!targetUid || !isFirebaseConfigured) {
      setUserRegistrations([]);
      return [];
    }
    try {
      const list = await fetchUserRegistrations(targetUid);
      setUserRegistrations(list);
      return list;
    } catch {
      setUserRegistrations([]);
      return [];
    }
  }, [user?.uid]);

  useEffect(() => {
    let mounted = true;
    completeGoogleRedirectSignIn().catch(() => {
      // Redirect errors handled if needed on login screen
    });

    const unsubscribe = subscribeToAuth(async (currentUser) => {
      if (!mounted) return;
      setUser(currentUser);
      if (currentUser) {
        const [adminStatus, regs] = await Promise.all([
          checkIsAdmin(currentUser),
          fetchUserRegistrations(currentUser.uid).catch(() => []),
        ]);
        if (!mounted) return;
        setIsAdmin(adminStatus);
        setUserRegistrations(regs);
      } else {
        setIsAdmin(false);
        setUserRegistrations([]);
      }
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const existingRegistration =
    userRegistrations.find((r) => r.registrationStatus !== 'cancelled') ||
    userRegistrations[0] ||
    null;

  const value = {
    user,
    isAdmin,
    authLoading,
    isFirebaseConfigured,
    userRegistrations,
    existingRegistration,
    refreshRegistration: refreshRegistrations,
    refreshRegistrations,
    signInWithEmail,
    registerWithEmail,
    signInWithGoogle,
    logout: logoutUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
