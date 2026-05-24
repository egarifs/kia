import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { firebaseAuth, hasFirebaseConfig } from '../lib/firebase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(hasFirebaseConfig);

  useEffect(() => {
    if (!firebaseAuth) {
      setLoading(false);
      return undefined;
    }

    return onAuthStateChanged(firebaseAuth, (nextUser) => {
      setUser(nextUser);
      setLoading(false);
    });
  }, []);

  async function login(email, password) {
    return signInWithEmailAndPassword(firebaseAuth, email, password);
  }

  async function register(email, password, displayName) {
    const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password);
    if (displayName) await updateProfile(credential.user, { displayName });
    setUser({ ...credential.user, displayName });
    return credential;
  }

  async function logout() {
    if (firebaseAuth) await signOut(firebaseAuth);
  }

  const value = useMemo(
    () => ({ user, loading, login, register, logout, hasFirebaseConfig }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
