import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { workspaceService } from '../services/index.js';
import { useAuth } from './AuthContext.jsx';

const WorkspaceContext = createContext(null);
export const useWorkspace = () => useContext(WorkspaceContext);
const KEY = 'nexora_workspace';

export function WorkspaceProvider({ children }) {
  const { status } = useAuth();
  const [state, setState] = useState({ list: [], loading: true, error: '' });
  const [activeId, setActiveId] = useState(() => localStorage.getItem(KEY));

  const reload = useCallback(async () => {
    try {
      const list = await workspaceService.list();
      setState({ list, loading: false, error: '' });
    } catch (e) {
      setState({ list: [], loading: false, error: e.message });
    }
  }, []);

  useEffect(() => {
    if (status === 'authenticated') reload();
    else setState({ list: [], loading: true, error: '' });
  }, [status, reload]);

  const select = (id) => { localStorage.setItem(KEY, id); setActiveId(id); };
  const workspace = state.list.find((w) => w.id === activeId) ?? state.list[0] ?? null;
  // Permissions are decided by the backend. This only controls what the UI offers.
  const can = (permission) => Boolean(workspace?.permissions?.includes(permission));

  return <WorkspaceContext.Provider value={{ ...state, workspace, select, reload, can }}>{children}</WorkspaceContext.Provider>;
}
