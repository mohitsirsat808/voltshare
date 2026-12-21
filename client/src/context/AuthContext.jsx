import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const AuthContext = createContext(null);
const STORAGE_KEY = 'voltshare-auth';

/** Loads the persisted session (if any) at app start. */
function readStoredAuth() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved?.token && saved?.user) return saved;
  } catch {
    /* ignore corrupt storage */
  }
  return null;
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth);

  // Keep the localStorage copy in sync for the Axios interceptor
  useEffect(() => {
    if (auth) localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
    else localStorage.removeItem(STORAGE_KEY);
  }, [auth]);

  const login = useCallback((user, token) => setAuth({ user, token }), []);
  const logout = useCallback(() => setAuth(null), []);

  /** Update the cached user object after profile changes. */
  const updateUser = useCallback(
    (patch) => setAuth((prev) => (prev ? { ...prev, user: { ...prev.user, ...patch } } : prev)),
    []
  );

  return (
    <AuthContext.Provider value={{ user: auth?.user || null, token: auth?.token || null, login, logout, updateUser, isAuthenticated: Boolean(auth) }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
