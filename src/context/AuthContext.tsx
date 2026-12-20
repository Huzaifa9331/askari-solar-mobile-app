import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  serverTimestamp,
  updateDoc,
  DocumentReference,
  DocumentSnapshot,
  DocumentData,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  setAuthPersistenceMode,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { UserProfile } from '../types';

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  authNotice: string | null;
  clearAuthNotice: () => void;
  login: (params: {
    email: string;
    password: string;
    portal: 'customer' | 'admin';
    rememberMe: boolean;
  }) => Promise<UserProfile>;
  signUpCustomer: (params: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<UserProfile>;
  loginWithGoogle: () => Promise<UserProfile>;
  forgotPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  updateLocalProfile: (partial: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapFirebaseAuthError(err: any): string {
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again later.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/operation-not-allowed':
      return 'This sign-in provider is not enabled in Firebase Console yet.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed.';
    default:
      return err?.message || 'Authentication failed. Please try again.';
  }
}

async function fetchUserDocFresh(
  userRef: DocumentReference<DocumentData>
): Promise<DocumentSnapshot<DocumentData>> {
  try {
    return await getDocFromServer(userRef);
  } catch (err: any) {
    const msg = String(err?.message || '').toLowerCase();
    const code = String(err?.code || '').toLowerCase();
    if (
      code === 'unavailable' ||
      msg.includes('offline') ||
      msg.includes('failed to get document because the client is offline')
    ) {
      return await getDoc(userRef);
    }
    throw err;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Prevent concurrent onAuthStateChanged vs login/signUpCustomer/loginWithGoogle double-create races
  const manualAuthInProgressRef = useRef(false);
  const inFlightProfileRef = useRef<Map<string, Promise<UserProfile>>>(new Map());
  const pendingSignupMetaRef = useRef<{ email: string; name: string; phone: string } | null>(null);

  const loadOrCreateCustomerProfile = useCallback(
    async (
      user: FirebaseUser,
      fallbackName?: string,
      fallbackPhone?: string
    ): Promise<UserProfile> => {
      const existingPromise = inFlightProfileRef.current.get(user.uid);
      if (existingPromise) {
        return existingPromise;
      }

      const task = (async (): Promise<UserProfile> => {
        const userRef = doc(db, 'users', user.uid);
        let snap: DocumentSnapshot<DocumentData>;
        try {
          snap = await fetchUserDocFresh(userRef);
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
        }

        if (snap.exists()) {
          const data = snap.data() as Omit<UserProfile, 'uid'>;
          if (data.isActive === false) {
            await signOut(auth);
            throw new Error('Your account has been disabled. Contact Askari Solar support.');
          }
          return { uid: user.uid, ...data };
        }

        const pendingMeta =
          pendingSignupMetaRef.current &&
          user.email &&
          pendingSignupMetaRef.current.email === user.email.toLowerCase()
            ? pendingSignupMetaRef.current
            : null;

        const rawName = (
          fallbackName ||
          pendingMeta?.name ||
          user.displayName ||
          user.email?.split('@')[0] ||
          'Customer'
        ).trim();
        const safeName = (rawName.length >= 1 ? rawName : 'Customer').slice(0, 80);
        const safeEmail = (user.email || '').trim().slice(0, 150);
        const safePhone = (fallbackPhone || pendingMeta?.phone || '').trim().slice(0, 20);
        const safePhoto =
          user.photoURL && user.photoURL.length <= 1000 ? user.photoURL : null;

        const newProfile: Omit<UserProfile, 'uid'> = {
          name: safeName,
          email: safeEmail,
          phone: safePhone,
          role: 'customer',
          photoUrl: safePhoto,
          isActive: true,
          createdAt: serverTimestamp(),
        };

        try {
          await setDoc(userRef, newProfile);
          pendingSignupMetaRef.current = null;
          return { uid: user.uid, ...newProfile, createdAt: new Date() };
        } catch (error) {
          // If another tab or listener created the doc right before our setDoc, read it back
          try {
            const retrySnap = await fetchUserDocFresh(userRef);
            if (retrySnap.exists()) {
              const data = retrySnap.data() as Omit<UserProfile, 'uid'>;
              if (data.isActive === false) {
                await signOut(auth);
                throw new Error('Your account has been disabled. Contact Askari Solar support.');
              }
              return { uid: user.uid, ...data };
            }
          } catch {
            // Fall through to structured error reporting below
          }
          handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}`);
        }
      })();

      inFlightProfileRef.current.set(user.uid, task);
      try {
        return await task;
      } finally {
        inFlightProfileRef.current.delete(user.uid);
      }
    },
    []
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setLoading(false);
        return;
      }

      if (manualAuthInProgressRef.current) {
        setLoading(false);
        return;
      }

      try {
        const loaded = await loadOrCreateCustomerProfile(user);
        setProfile(loaded);
      } catch (err: any) {
        console.error('Auth profile load error:', err);
        const rawMsg = String(err?.message || '');
        if (rawMsg.includes('disabled')) {
          setProfile(null);
          setAuthNotice('Account disabled or removed. Contact Askari Solar support.');
        } else if (rawMsg.startsWith('{')) {
          setAuthNotice('Unable to load user profile. Please try signing in again.');
        } else {
          setAuthNotice(rawMsg || 'Unable to load user profile.');
        }
      } finally {
        setLoading(false);
      }
    });

    return () => unsub();
  }, [loadOrCreateCustomerProfile]);

  const login = async ({
    email,
    password,
    portal,
    rememberMe,
  }: {
    email: string;
    password: string;
    portal: 'customer' | 'admin';
    rememberMe: boolean;
  }): Promise<UserProfile> => {
    manualAuthInProgressRef.current = true;
    try {
      await setAuthPersistenceMode(rememberMe);
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const userRef = doc(db, 'users', cred.user.uid);

      let snap: DocumentSnapshot<DocumentData>;
      try {
        snap = await fetchUserDocFresh(userRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${cred.user.uid}`);
      }

      if (!snap.exists()) {
        if (portal === 'admin') {
          setProfile(null);
          await signOut(auth);
          throw new Error('Access denied. Ye account admin nahi hai.');
        }
        const created = await loadOrCreateCustomerProfile(cred.user);
        setProfile(created);
        return created;
      }

      const data = snap.data() as Omit<UserProfile, 'uid'>;
      if (data.isActive === false) {
        setProfile(null);
        await signOut(auth);
        throw new Error('Account disabled. Please contact Askari Solar Energy.');
      }

      if (portal === 'admin' && data.role !== 'admin') {
        setProfile(null);
        await signOut(auth);
        throw new Error('Access denied. Ye account admin nahi hai.');
      }

      const loaded: UserProfile = { uid: cred.user.uid, ...data };
      setProfile(loaded);
      return loaded;
    } catch (err: any) {
      if (err?.message?.includes('Access denied') || err?.message?.includes('disabled')) {
        throw err;
      }
      throw new Error(mapFirebaseAuthError(err));
    } finally {
      manualAuthInProgressRef.current = false;
    }
  };

  const signUpCustomer = async ({
    name,
    email,
    phone,
    password,
  }: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<UserProfile> => {
    manualAuthInProgressRef.current = true;
    pendingSignupMetaRef.current = {
      email: email.trim().toLowerCase(),
      name: name.trim(),
      phone: phone.trim(),
    };
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim().slice(0, 80) });
      const created = await loadOrCreateCustomerProfile(
        cred.user,
        name.trim(),
        phone.trim()
      );
      setProfile(created);
      return created;
    } catch (err: any) {
      pendingSignupMetaRef.current = null;
      throw new Error(mapFirebaseAuthError(err));
    } finally {
      manualAuthInProgressRef.current = false;
    }
  };

  const loginWithGoogle = async (): Promise<UserProfile> => {
    manualAuthInProgressRef.current = true;
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const loaded = await loadOrCreateCustomerProfile(cred.user);
      setProfile(loaded);
      return loaded;
    } catch (err: any) {
      throw new Error(mapFirebaseAuthError(err));
    } finally {
      manualAuthInProgressRef.current = false;
    }
  };

  const forgotPassword = async (email: string): Promise<void> => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err: any) {
      throw new Error(mapFirebaseAuthError(err));
    }
  };

  const logout = async (): Promise<void> => {
    await signOut(auth);
    setProfile(null);
  };

  const updateLocalProfile = async (partial: Partial<UserProfile>) => {
    if (!profile) return;
    const allowed: Record<string, any> = {};
    if (typeof partial.name === 'string') {
      const trimmed = partial.name.trim().slice(0, 80);
      if (trimmed.length >= 1) allowed.name = trimmed;
    }
    if (typeof partial.phone === 'string') {
      allowed.phone = partial.phone.trim().slice(0, 20);
    }
    if (Object.keys(allowed).length === 0) return;

    try {
      await updateDoc(doc(db, 'users', profile.uid), allowed);
      setProfile((prev) => (prev ? { ...prev, ...allowed } : prev));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${profile.uid}`);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        authNotice,
        clearAuthNotice: () => setAuthNotice(null),
        login,
        signUpCustomer,
        loginWithGoogle,
        forgotPassword,
        logout,
        updateLocalProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
