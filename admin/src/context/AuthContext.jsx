import { createContext, useContext, useEffect, useState } from 'react';
import api from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('ao_user');
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('ao_token');
    if (!token) { setLoading(false); return; }
    api.get('/me')
      .then((res) => {
        setUser(res.data.user);
        localStorage.setItem('ao_user', JSON.stringify(res.data.user));
      })
      .catch(() => {
        localStorage.removeItem('ao_token');
        localStorage.removeItem('ao_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (client_id, password) => {
    const res = await api.post('/auth/login', { client_id, password });
    const loggedIn = res.data.user;
    if (loggedIn?.role !== 'admin') {
      const err = new Error('Admin access only');
      err.response = {
        data: {
          error: 'This is a client account, not an admin account. Sign in with the admin Client ID (A000001).',
        },
      };
      throw err;
    }
    localStorage.setItem('ao_token', res.data.token);
    localStorage.setItem('ao_user', JSON.stringify(loggedIn));
    setUser(loggedIn);
    return loggedIn;
  };

  const logout = () => {
    localStorage.removeItem('ao_token');
    localStorage.removeItem('ao_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
