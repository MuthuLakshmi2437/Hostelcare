import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('hc_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  const logout = useCallback((showExpiredMsg = false) => {
    localStorage.removeItem('hc_token');
    localStorage.removeItem('hc_user');
    setUser(null);
    if (showExpiredMsg) {
      addToast('Session expired. Please sign in again.', 'warning');
    }
  }, [addToast]);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('hc_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/me');
      setUser(res.data.user);
      localStorage.setItem('hc_user', JSON.stringify(res.data.user));
    } catch {
      logout(false);
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauth = () => logout(true);
    window.addEventListener('hc:unauthorized', handleUnauth);
    return () => window.removeEventListener('hc:unauthorized', handleUnauth);
  }, [logout]);

  const login = async (username, password) => {
    const res = await api.post('/auth/login', { username, password });
    const { token, user: loggedUser } = res.data;
    localStorage.setItem('hc_token', token);
    localStorage.setItem('hc_user', JSON.stringify(loggedUser));
    setUser(loggedUser);
    return loggedUser;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
