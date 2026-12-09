import { useState } from 'react';
import { LuPlus, LuTrash2, LuPencil, LuFlag } from 'react-icons/lu';
import { milestoneService, projectService } from '../services/index.js';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useForm } from '../hooks/useForm.js';
import { maxLength, required } from '../utils/validators.js';
import { formatDate, isOverdue } from '../utils/format.js';
import { Button } from './ui/Button.jsx';
import { Modal } from './ui/Modal.jsx';
import { Field, FormError } from './ui/Field.jsx';
import { Async, Card, EmptyState } from './ui/index.jsx';

function MilestoneForm({ milestone, projectId, onDone, onClose }) {
  const { workspace } = useWorkspace();
  const toast = useToast();
  const projects = useApi(() => projectService.list(workspace.id, { limit: 100 }), [workspace.id]);
  const form = useForm(
    { title: milestone?.title ?? '', dueDate: milestone?.dueDate?.slice(0, 10) ?? '', projectId: milestone?.projectId ?? projectId ?? '' },
    { title: [required('Title'), maxLength(120)], dueDate: [required('Deadline')], projectId: [required('Project')] },
    async ({ projectId: pid, ...body }) => {
      if (milestone) await milestoneService.update(milestone.id, body);
      else await milestoneService.create(pid, body);
      toast.success(milestone ? 'Milestone updated.' : 'Milestone created.');
      onDone();
    },
  );
  return (
    <Modal title={milestone ? 'Edit milestone' : 'New milestone'} onClose={onClose}>
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <FormError message={form.formError} />
        {!milestone && !projectId && (
          <Field label="Project" as="select" {...form.bind('projectId')}
            options={[{ value: '', label: 'Choose a project' }, ...(projects.data?.items ?? []).map((p) => ({ value: p.id, label: p.name }))]} />
        )}
        <Field label="Title" {...form.bind('title')} />
        <Field label="Deadline" type="date" {...form.bind('dueDate')} />
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" busy={form.busy}>Save milestone</Button></div>
      </form>
    </Modal>
  );
}

export function MilestonePanel({ projectId, onChanged }) {
  const { workspace, can } = useWorkspace();
  const toast = useToast();
  const confirm = useConfirm();
  const [editing, setEditing] = useState(null); // null | 'new' | milestone
  const state = useApi(() => milestoneService.list(workspace.id, projectId ? { projectId } : {}), [workspace.id, projectId]);
  const refresh = () => { setEditing(null); state.reload(); onChanged?.(); };

  const run = async (action, message) => {
    try { await action(); toast.success(message); refresh(); } catch (e) { toast.error(e.message); }
  };
  const remove = async (m) => {
    if (await confirm({ title: 'Delete milestone?', message: `“${m.title}” will be permanently removed.`, action: 'Delete' })) {
      run(() => milestoneService.remove(m.id), 'Milestone deleted.');
    }
  };

  return (
    <Card title="Milestones" action={can('milestone:manage') && <Button size="sm" onClick={() => setEditing('new')}><LuPlus />New milestone</Button>}>
      <Async state={state}>
        {(items) => items.length ? (
          <ul className="divide-y divide-slate-100">
            {[...items].sort((a, b) => a.dueDate.localeCompare(b.dueDate)).map((m) => (
              <li key={m.id} className="flex items-center gap-3 py-3">
                <input type="checkbox" checked={m.completed} disabled={!can('milestone:manage')} aria-label={`Mark ${m.title} complete`} className="size-4 accent-brand-600"
                  onChange={() => run(() => milestoneService.update(m.id, { completed: !m.completed }), 'Milestone updated.')} />
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-medium ${m.completed ? 'text-slate-400 line-through' : ''}`}><LuFlag className="mr-1 inline text-brand-500" />{m.title}</p>
                  <p className={`text-xs ${isOverdue(m.dueDate, m.completed ? 'done' : '') ? 'text-rose-600' : 'text-slate-500'}`}>{m.project?.name} · due {formatDate(m.dueDate)}</p>
                </div>
                {can('milestone:manage') && <>
                  <Button size="sm" variant="ghost" aria-label={`Edit ${m.title}`} onClick={() => setEditing(m)}><LuPencil /></Button>
                  <Button size="sm" variant="ghost" aria-label={`Delete ${m.title}`} onClick={() => remove(m)}><LuTrash2 /></Button>
                </>}
              </li>
            ))}
          </ul>
        ) : <EmptyState title="No milestones" message="Milestones mark the key deadlines of a project." />}
      </Async>
      {editing && <MilestoneForm milestone={editing === 'new' ? null : editing} projectId={projectId} onDone={refresh} onClose={() => setEditing(null)} />}
    </Card>
  );
}
