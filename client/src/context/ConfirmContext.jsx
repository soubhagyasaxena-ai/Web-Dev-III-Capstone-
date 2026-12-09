import { createContext, useCallback, useContext, useState } from 'react';
import { Modal } from '../components/ui/Modal.jsx';
import { Button } from '../components/ui/Button.jsx';

const ConfirmContext = createContext(null);
export const useConfirm = () => useContext(ConfirmContext);

export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null);
  const confirm = useCallback((options) => new Promise((resolve) => setRequest({ ...options, resolve })), []);
  const close = (answer) => { request.resolve(answer); setRequest(null); };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {request && (
        <Modal title={request.title} onClose={() => close(false)}>
          <p className="text-sm text-slate-600">{request.message}</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => close(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => close(true)}>{request.action ?? 'Confirm'}</Button>
          </div>
        </Modal>
      )}
    </ConfirmContext.Provider>
  );
}
