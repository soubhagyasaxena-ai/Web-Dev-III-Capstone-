import { useCallback, useEffect, useRef, useState } from 'react';

// Runs a request when deps change and ignores responses that arrive out of order.
export function useApi(request, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const latest = useRef(0);
  const run = useCallback(async ({ silent } = {}) => {
    const call = ++latest.current;
    if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await request();
      if (call === latest.current) setState({ data, loading: false, error: null });
    } catch (error) {
      if (call === latest.current) setState({ data: null, loading: false, error });
    }
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  // reload() must use the newest filters, even when called from a handler created before they changed.
  const current = useRef(run);
  current.current = run;
  useEffect(() => { run(); }, [run]);
  const setData = (update) => setState((s) => ({ ...s, data: typeof update === 'function' ? update(s.data) : update }));
  return { ...state, reload: () => current.current({ silent: true }), retry: () => current.current(), setData };
}
