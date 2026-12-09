import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { workspaceService } from '../services/index.js';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { maxLength, required } from '../utils/validators.js';
import { Button } from '../components/ui/Button.jsx';
import { Field, FormError } from '../components/ui/Field.jsx';
import { Card } from '../components/ui/index.jsx';
import { Logo } from '../components/Logo.jsx';
import { PreviewBanner } from '../components/PreviewBanner.jsx';

export function WorkspaceSetup() {
  const { reload, select, list } = useWorkspace();
  const { logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const enter = async (workspace, message) => {
    await reload();
    select(workspace.id);
    toast.success(message);
    navigate('/app');
  };
  const create = useForm({ name: '', description: '' }, { name: [required('Workspace name'), maxLength(60)], description: [maxLength(300)] },
    async (v) => enter(await workspaceService.create(v), 'Workspace created.'));
  const join = useForm({ inviteCode: params.get('code') ?? '' }, { inviteCode: [required('Invite code')] },
    async (v) => enter(await workspaceService.join(v.inviteCode.trim()), 'You joined the workspace.'));

  return (
    <div className="min-h-screen">
      <PreviewBanner />
      <div className="mx-auto max-w-3xl p-5">
        <div className="flex items-center justify-between py-3">
          <Logo />
          {list.length ? <Link to="/app" className="text-sm font-semibold text-brand-600">Back to dashboard</Link> : <Button variant="ghost" onClick={logout}>Log out</Button>}
        </div>
        <h1 className="mt-8 text-2xl font-bold">Set up your workspace</h1>
        <p className="mb-6 mt-1 text-sm text-slate-500">Start a new one, or join your team with an invite code.</p>
        <div className="grid gap-4 md:grid-cols-2">
          <Card title="Create a workspace">
            <form onSubmit={create.handleSubmit} noValidate className="space-y-4">
              <FormError message={create.formError} />
              <Field label="Workspace name" {...create.bind('name')} />
              <Field label="Description (optional)" as="textarea" {...create.bind('description')} />
              <Button type="submit" busy={create.busy} className="w-full">Create workspace</Button>
            </form>
          </Card>
          <Card title="Join with an invite">
            <form onSubmit={join.handleSubmit} noValidate className="space-y-4">
              <FormError message={join.formError} />
              <Field label="Invite code" hint="Ask your workspace owner for it." {...join.bind('inviteCode')} />
              <Button type="submit" variant="secondary" busy={join.busy} className="w-full">Join workspace</Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
