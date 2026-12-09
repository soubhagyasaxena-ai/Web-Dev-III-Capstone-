import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/index.js';
import { setUnauthorizedHandler, tokenStore } from '../services/api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(tokenStore.get() ? 'loading' : 'guest');
  const [error, setError] = useState('');

  const clear = useCallback(() => { tokenStore.clear(); setUser(null); setStatus('guest'); }, []);

  const restore = useCallback(async () => {
    if (!tokenStore.get()) return setStatus('guest');
    setStatus('loading');
    try {
      setUser(await authService.me());
      setStatus('authenticated');
    } catch (e) {
      if (e.status === 401) clear();
      else { setError(e.message); setStatus('error'); }
    }
  }, [clear]);

  useEffect(() => { setUnauthorizedHandler(clear); restore(); }, [clear, restore]);

  const accept = ({ token, user: u }) => { tokenStore.set(token); setUser(u); setStatus('authenticated'); };
  const value = {
    user, status, error, restore, setUser,
    login: async (body) => accept(await authService.login(body)),
    register: async (body) => accept(await authService.register(body)),
    logout: async () => {
      try { await authService.logout(); } catch { /* the token is discarded either way */ }
      clear();
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
