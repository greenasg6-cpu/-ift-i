import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  User,
} from 'firebase/auth';
import { doc, getDoc, setDoc, collection, query, where, getDocs, serverTimestamp } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from './firebase';

export type UserRole = 'alici' | 'satici' | 'ikisi' | 'admin';

export type UserProfile = {
  uid: string;
  username: string;
  role: UserRole;
  phone?: string;
  city?: string;
  banned?: boolean;
};

type AuthContextValue = {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  configured: boolean;
  signUp: (input: { username: string; password: string; role: UserRole; phone?: string; city?: string }) => Promise<void>;
  signIn: (input: { username: string; password: string }) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9_]/g, '');
}

function usernameToEmail(username: string): string {
  return `${username}@ciftcitakip.app`;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const activeAuth = auth;
    const activeDb = db;
    if (!activeAuth || !activeDb) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(activeAuth, async (u) => {
      setUser(u);
      if (u) {
        const snap = await getDoc(doc(activeDb, 'users', u.uid));
        if (snap.exists()) setProfile(snap.data() as UserProfile);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  async function signUp(input: { username: string; password: string; role: UserRole; phone?: string; city?: string }) {
    if (!auth || !db) throw new Error('Firebase yapılandırılmadı');
    const normalized = normalizeUsername(input.username);
    if (normalized.length < 3) throw new Error('Kullanıcı adı en az 3 karakter olmalı (sadece harf, rakam, _)');

    const existing = await getDocs(query(collection(db, 'users'), where('username', '==', normalized)));
    if (!existing.empty) throw new Error('Bu kullanıcı adı zaten alınmış');

    const cred = await createUserWithEmailAndPassword(auth, usernameToEmail(normalized), input.password);
    const newProfile: UserProfile = {
      uid: cred.user.uid,
      username: normalized,
      role: input.role,
      phone: input.phone,
      city: input.city,
    };
    await setDoc(doc(db, 'users', cred.user.uid), { ...newProfile, createdAt: serverTimestamp() });
    setProfile(newProfile);
  }

  async function signIn(input: { username: string; password: string }) {
    if (!auth) throw new Error('Firebase yapılandırılmadı');
    const normalized = normalizeUsername(input.username);
    await signInWithEmailAndPassword(auth, usernameToEmail(normalized), input.password);
  }

  async function signOut() {
    if (!auth) return;
    await firebaseSignOut(auth);
  }

  async function refreshProfile() {
    if (!db || !user) return;
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (snap.exists()) setProfile(snap.data() as UserProfile);
  }

  return (
    <AuthContext.Provider
      value={{ user, profile, loading, configured: isFirebaseConfigured, signUp, signIn, signOut, refreshProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
