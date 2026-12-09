import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { LuCircleCheck, LuCircleAlert, LuX } from 'react-icons/lu';
import { USE_MOCK } from '../services/api.js';

const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);
  const push = useCallback((type, message) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((list) => [...list.slice(-2), { id, type, message }]);
    setTimeout(() => dismiss(id), 4500);
  }, [dismiss]);
  const api = useMemo(() => ({
    success: (m) => push('success', USE_MOCK ? `${m} Preview only — not saved to a database.` : m),
    info: (m) => push('success', m),
    error: (m) => push('error', m),
  }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2 pointer-events-none" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} role={t.type === 'error' ? 'alert' : 'status'} className="animate-rise flex max-w-sm items-start gap-2.5 rounded-xl bg-ink-900 px-4 py-3 text-sm text-white shadow-pop">
            {t.type === 'error' ? <LuCircleAlert className="mt-0.5 shrink-0 text-rose-300" /> : <LuCircleCheck className="mt-0.5 shrink-0 text-emerald-300" />}
            <span>{t.message}</span>
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="pointer-events-auto ml-1 mt-0.5 text-slate-400 hover:text-white"><LuX /></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
