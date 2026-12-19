import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  googleProvider,
} from '../services/firebase/config';
import {
  checkIsAdminUser,
  ensureUserProfile,
  getPlatformSettings,
  getUserPreferences,
} from '../services/firebase/firestoreService';
import type { AdminSettings, UserPreference, UserProfile } from '../types';
import { useTheme } from './ThemeContext';

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  preferences: UserPreference | null;
  isAdmin: boolean;
  platformSettings: AdminSettings;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  refreshWorkspaceData: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEFAULT_SETTINGS: AdminSettings = {
  defaultModel: 'gemini-3.5-flash-lite',
  siteName: "It's Rubay Content Writer",
  announcementText: '',
  maintenanceMode: false,
  disabledToolIds: [],
  customTools: [],
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setTheme } = useTheme();
  const syncedThemeUidRef = useRef<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPreference | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [platformSettings, setPlatformSettings] = useState<AdminSettings>(DEFAULT_SETTINGS);

  const loadUserWorkspace = useCallback(
    async (user: User) => {
      const settings = await getPlatformSettings();
      setPlatformSettings(settings);

      if (!user.emailVerified) {
        setProfile(null);
        setPreferences(null);
        setIsAdmin(false);
        return;
      }

      const [userProfile, userPrefs, adminFlag] = await Promise.all([
        ensureUserProfile({
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || user.email?.split('@')[0] || 'Writer',
          photoURL: user.photoURL || undefined,
        }),
        getUserPreferences(user.uid),
        checkIsAdminUser(user.uid, user.email, user.emailVerified),
      ]);

      setProfile(userProfile);
      setPreferences(userPrefs);
      const effectiveAdmin =
        adminFlag ||
        userProfile.role === 'admin' ||
        (user.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL);
      setIsAdmin(effectiveAdmin);

      if (syncedThemeUidRef.current !== user.uid) {
        syncedThemeUidRef.current = user.uid;
        const storedLocalTheme =
          typeof window !== 'undefined' ? window.localStorage.getItem('rubay_writer_theme') : null;
        if (!storedLocalTheme) {
          if (userPrefs?.theme) {
            setTheme(userPrefs.theme);
          } else if (userProfile.theme) {
            setTheme(userProfile.theme);
          }
        }
      }
    },
    [setTheme]
  );

  useEffect(() => {
    let settled = false;
    const safetyTimer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        setAuthReady(true);
      }
    }, 4000);

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          await loadUserWorkspace(user);
        } catch (error) {
          console.error('Failed to load workspace profile:', error);
        }
      } else {
        syncedThemeUidRef.current = null;
        setProfile(null);
        setPreferences(null);
        setIsAdmin(false);
        setPlatformSettings(DEFAULT_SETTINGS);
      }
      settled = true;
      window.clearTimeout(safetyTimer);
      setAuthReady(true);
    });
    return () => {
      window.clearTimeout(safetyTimer);
      unsubscribe();
    };
  }, [loadUserWorkspace]);

  const loginWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const registerWithEmail = async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    await sendEmailVerification(cred.user);
  };

  const loginWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const requestPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerificationEmail = async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const refreshAuthUser = async () => {
    if (auth.currentUser) {
      await reload(auth.currentUser);
      const refreshed = auth.currentUser;
      setFirebaseUser(refreshed ? ({ ...refreshed } as User) : null);
      if (refreshed) {
        await loadUserWorkspace(refreshed);
      }
    }
  };

  const refreshWorkspaceData = async () => {
    if (auth.currentUser) {
      await loadUserWorkspace(auth.currentUser);
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        profile,
        preferences,
        isAdmin,
        platformSettings,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        requestPasswordReset,
        resendVerificationEmail,
        refreshAuthUser,
        refreshWorkspaceData,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
