import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '@/lib/firebase';
import type { UserProfile } from '@/types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  firebaseReady: boolean;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (name: string, email: string, password: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
  signOut: () => Promise<void>;
  continueAsGuest: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapFirebaseUser(fb: User): UserProfile {
  return {
    uid: fb.uid,
    email: fb.email,
    displayName: fb.displayName || fb.email?.split('@')[0] || 'Listener',
    photoURL: fb.photoURL,
    emailVerified: fb.emailVerified,
    isGuest: false,
  };
}

const GUEST_USER: UserProfile = {
  uid: 'guest',
  email: null,
  displayName: 'Guest',
  photoURL: null,
  emailVerified: false,
  isGuest: true,
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const firebaseReady = isFirebaseConfigured && Boolean(auth);

  useEffect(() => {
    if (!auth) {
      setUser(GUEST_USER);
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        setUser(mapFirebaseUser(fbUser));
        setAuthModalOpen(false);
      } else {
        setUser(GUEST_USER);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const signInEmail = useCallback(async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase is not configured yet.');
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    setUser(mapFirebaseUser(cred.user));
    setAuthModalOpen(false);
  }, []);

  const signUpEmail = useCallback(async (name: string, email: string, password: string) => {
    if (!auth) throw new Error('Firebase is not configured yet.');
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    await sendEmailVerification(cred.user).catch(() => {});
    setUser(mapFirebaseUser(cred.user));
    setAuthModalOpen(false);
  }, []);

  const signInGoogle = useCallback(async () => {
    if (!auth) throw new Error('Firebase is not configured yet.');

    if (Capacitor.isNativePlatform()) {
      // Always force the Google account picker by clearing cached native sign-in first
      await FirebaseAuthentication.signOut().catch(() => {});
      const result = await FirebaseAuthentication.signInWithGoogle({
        skipNativeAuth: true,
        useCredentialManager: false,
      });
      const idToken = result.credential?.idToken;
      if (!idToken) {
        throw new Error('Google Sign-In did not return an ID token.');
      }
      const credential = GoogleAuthProvider.credential(idToken);
      const userCred = await signInWithCredential(auth, credential);
      setUser(mapFirebaseUser(userCred.user));
      setAuthModalOpen(false);
      return;
    }

    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    setUser(mapFirebaseUser(cred.user));
    setAuthModalOpen(false);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    if (!auth) throw new Error('Firebase is not configured yet.');
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerification = useCallback(async () => {
    if (!auth?.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  }, []);

  const updateDisplayName = useCallback(async (name: string) => {
    if (!auth?.currentUser) return;
    await updateProfile(auth.currentUser, { displayName: name.trim() });
    setUser(mapFirebaseUser(auth.currentUser));
  }, []);

  const signOut = useCallback(async () => {
    if (Capacitor.isNativePlatform()) {
      await FirebaseAuthentication.signOut().catch(() => {});
    }
    if (auth) {
      await firebaseSignOut(auth);
    }
    setUser(GUEST_USER);
  }, []);

  const continueAsGuest = useCallback(() => {
    setUser((prev) => prev || GUEST_USER);
    setAuthModalOpen(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        firebaseReady,
        authModalOpen,
        openAuthModal: () => setAuthModalOpen(true),
        closeAuthModal: () => setAuthModalOpen(false),
        signInEmail,
        signUpEmail,
        signInGoogle,
        resetPassword,
        resendVerification,
        updateDisplayName,
        signOut,
        continueAsGuest,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
