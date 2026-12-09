import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { ErrorState, Spinner } from '../components/ui/index.jsx';
import { Forbidden } from '../pages/NotFound.jsx';

export function ProtectedRoute() {
  const { status, error, restore } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <Spinner label="Restoring your session…" />;
  if (status === 'error') return <div className="mx-auto max-w-md p-6"><ErrorState error={error} onRetry={restore} /></div>;
  if (status !== 'authenticated') return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}

export function GuestRoute() {
  const { status } = useAuth();
  const { state } = useLocation();
  return status === 'authenticated' ? <Navigate to={state?.from ?? '/app'} replace /> : <Outlet />;
}

export function RequireWorkspace() {
  const { workspace, loading, error, reload } = useWorkspace();
  if (loading) return <Spinner label="Loading your workspace…" />;
  if (error) return <div className="mx-auto max-w-md p-6"><ErrorState error={error} onRetry={reload} /></div>;
  if (!workspace) return <Navigate to="/workspace-setup" replace />;
  return <Outlet />;
}

// Convenience only: the API must reject unauthorised requests by itself.
export function RequirePermission({ permission, children }) {
  const { can } = useWorkspace();
  return can(permission) ? children : <Forbidden />;
}
