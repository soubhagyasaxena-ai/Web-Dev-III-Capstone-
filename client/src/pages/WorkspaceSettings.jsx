import { useNavigate } from 'react-router-dom';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';
import { workspaceService } from '../services/index.js';
import { useForm } from '../hooks/useForm.js';
import { maxLength, required } from '../utils/validators.js';
import { Card, PageHeader } from '../components/ui/index.jsx';
import { Field, FormError } from '../components/ui/Field.jsx';
import { Button } from '../components/ui/Button.jsx';

export function WorkspaceSettings() {
  const { workspace, reload } = useWorkspace();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const form = useForm(
    { name: workspace.name, description: workspace.description ?? '' },
    { name: [required('Workspace name'), maxLength(60)], description: [maxLength(300)] },
    async (v) => { await workspaceService.update(workspace.id, v); await reload(); toast.success('Workspace updated.'); },
  );
  const remove = async () => {
    if (!(await confirm({ title: 'Delete workspace?', message: `This permanently deletes “${workspace.name}” with its projects and tasks.`, action: 'Delete workspace' }))) return;
    try { await workspaceService.remove(workspace.id); await reload(); navigate('/app'); } catch (e) { toast.error(e.message); }
  };
  return (
    <>
      <PageHeader title="Workspace settings" subtitle="Visible to the workspace owner only." />
      <div className="max-w-2xl space-y-4">
        <Card title="General">
          <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
            <FormError message={form.formError} />
            <Field label="Workspace name" {...form.bind('name')} />
            <Field label="Description" as="textarea" {...form.bind('description')} />
            <Button type="submit" busy={form.busy}>Save changes</Button>
          </form>
        </Card>
        <Card title="Members and roles"><p className="mb-3 text-sm text-slate-500">Invite people, change roles or remove access.</p><Button variant="secondary" to="/app/team">Manage team</Button></Card>
        <Card title="Danger zone" className="!border-rose-200"><p className="mb-3 text-sm text-slate-500">Deleting a workspace cannot be undone.</p><Button variant="danger" onClick={remove}>Delete workspace</Button></Card>
      </div>
    </>
  );
}
