import { Link, useNavigate, useParams } from 'react-router-dom';
import { LuPencil, LuTrash2, LuLink, LuX } from 'react-icons/lu';
import { useAuth } from '../context/AuthContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';
import { taskService, workspaceService } from '../services/index.js';
import { useApi } from '../hooks/useApi.js';
import { useForm } from '../hooks/useForm.js';
import { TASK_STATUSES } from '../utils/constants.js';
import { httpUrl, maxLength, required } from '../utils/validators.js';
import { formatDateTime, timeAgo } from '../utils/format.js';
import { Async, Avatar, Card, EmptyState, PageHeader } from '../components/ui/index.jsx';
import { Field, FormError } from '../components/ui/Field.jsx';
import { Button } from '../components/ui/Button.jsx';
import { DueDate, PriorityBadge } from '../components/tasks/TaskMeta.jsx';
import { ActivityFeed } from '../components/ActivityFeed.jsx';

function Discussion({ taskId }) {
  const { user } = useAuth();
  const { can } = useWorkspace();
  const toast = useToast();
  const confirm = useConfirm();
  const state = useApi(() => taskService.comments(taskId), [taskId]);
  const form = useForm({ body: '' }, { body: [required('Comment'), maxLength(2000)] }, async (v) => {
    await taskService.addComment(taskId, v.body.trim());
    form.setValues({ body: '' });
    toast.success('Comment added.');
    state.reload();
  });
  const remove = async (c) => {
    if (!(await confirm({ title: 'Delete comment?', message: 'This cannot be undone.', action: 'Delete' }))) return;
    try { await taskService.removeComment(c.id); state.reload(); } catch (e) { toast.error(e.message); }
  };

  return (
    <Card title="Discussion">
      <Async state={state}>
        {(items) => items.length ? (
          <ul className="space-y-4">
            {items.map((c) => (
              <li key={c.id} className="flex gap-3">
                <Avatar user={c.author} />
                <div className="min-w-0 flex-1 rounded-xl bg-slate-50 px-3 py-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span><b className="text-slate-800">{c.author.name}</b> <time className="text-slate-400" title={formatDateTime(c.createdAt)}>{timeAgo(c.createdAt)}</time></span>
                    {(c.author.id === user.id || can('workspace:manage')) && <button aria-label="Delete comment" onClick={() => remove(c)} className="text-slate-400 hover:text-rose-600"><LuTrash2 /></button>}
                  </div>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">{c.body}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : <EmptyState title="No comments yet" message="Start the discussion below." />}
      </Async>
      <form onSubmit={form.handleSubmit} noValidate className="mt-4 space-y-2">
        <FormError message={form.formError} />
        <Field as="textarea" aria-label="Write a comment" placeholder="Write a comment…" {...form.bind('body')} />
        <div className="flex justify-end"><Button type="submit" busy={form.busy}>Post comment</Button></div>
      </form>
    </Card>
  );
}

function Links({ task, onChange }) {
  const toast = useToast();
  const confirm = useConfirm();
  const canAdd = task.permissions?.includes('task:move') || task.permissions?.includes('task:edit');
  const form = useForm({ name: '', url: '' }, { name: [required('Name'), maxLength(80)], url: [required('Link'), httpUrl] }, async (v) => {
    await taskService.addAttachment(task.id, v);
    form.setValues({ name: '', url: '' });
    toast.success('Link attached.');
    onChange();
  });
  const remove = async (a) => {
    if (!(await confirm({ title: 'Remove link?', message: `“${a.name}” will be removed from this task.`, action: 'Remove' }))) return;
    try { await taskService.removeAttachment(task.id, a.id); onChange(); } catch (e) { toast.error(e.message); }
  };
  return (
    <Card title="Links and attachments">
      <ul className="space-y-2">
        {task.attachments?.map((a) => (
          <li key={a.id} className="flex items-center gap-2 text-sm">
            <LuLink className="shrink-0 text-slate-400" />
            {/* Only http(s) links are rendered as clickable. */}
            {/^https?:\/\//i.test(a.url) ? <a href={a.url} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate text-brand-600 hover:underline">{a.name}</a> : <span>{a.name}</span>}
            {canAdd && <button aria-label={`Remove ${a.name}`} onClick={() => remove(a)} className="ml-auto text-slate-400 hover:text-rose-600"><LuX /></button>}
          </li>
        ))}
        {!task.attachments?.length && <li className="text-sm text-slate-500">No links yet.</li>}
      </ul>
      {canAdd && (
        <form onSubmit={form.handleSubmit} noValidate className="mt-4 space-y-2">
          <FormError message={form.formError} />
          <Field aria-label="Link name" placeholder="Name" {...form.bind('name')} />
          <Field aria-label="Link URL" placeholder="https://…" {...form.bind('url')} />
          <Button type="submit" size="sm" variant="secondary" busy={form.busy}>Attach link</Button>
        </form>
      )}
    </Card>
  );
}

export function TaskDetail() {
  const { taskId } = useParams();
  const { workspace } = useWorkspace();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const state = useApi(() => taskService.get(taskId), [taskId]);
  const activity = useApi(() => workspaceService.activity(workspace.id, { taskId, limit: 10 }), [taskId]);

  const setStatus = async (status) => {
    try { await taskService.setStatus(taskId, status); toast.success('Status updated.'); state.reload(); activity.reload(); }
    catch (e) { toast.error(e.message); }
  };
  const remove = async (task) => {
    if (!(await confirm({ title: 'Delete task?', message: `“${task.title}” and its comments will be permanently removed.`, action: 'Delete' }))) return;
    try { await taskService.remove(task.id); toast.success('Task deleted.'); navigate(`/app/projects/${task.project.id}?tab=board`); }
    catch (e) { toast.error(e.message); }
  };

  return (
    <Async state={state}>
      {(t) => (
        <>
          <Link to={`/app/projects/${t.project.id}?tab=board`} className="text-sm font-medium text-brand-600">← {t.project.name}</Link>
          <div className="mt-2">
            <PageHeader title={t.title}>
              {t.permissions?.includes('task:edit') && <Button variant="secondary" to={`/app/tasks/${t.id}/edit`}><LuPencil />Edit</Button>}
              {t.permissions?.includes('task:delete') && <Button variant="secondary" onClick={() => remove(t)}><LuTrash2 />Delete</Button>}
            </PageHeader>
          </div>
          <div className="grid items-start gap-4 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              <Card title="Description"><p className="whitespace-pre-wrap text-sm text-slate-600">{t.description || 'No description.'}</p></Card>
              <Discussion taskId={t.id} />
            </div>
            <div className="space-y-4">
              <Card title="Details">
                <dl className="space-y-3 text-sm">
                  <div><dt className="mb-1 text-xs text-slate-500">Status</dt><dd>
                    <select aria-label="Task status" value={t.status} disabled={!t.permissions?.includes('task:move')} onChange={(e) => setStatus(e.target.value)} className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2">
                      {TASK_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">Priority</dt><dd><PriorityBadge value={t.priority} /></dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">Due</dt><dd>{t.dueDate ? <DueDate task={t} /> : '—'}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-500">Labels</dt><dd className="text-right">{t.labels?.length ? t.labels.map((l) => `#${l}`).join(' ') : '—'}</dd></div>
                  <div><dt className="mb-2 text-slate-500">Assignees</dt><dd className="space-y-2">
                    {t.assignees.map((a) => <span key={a.id} className="flex items-center gap-2"><Avatar user={a} size="size-6" />{a.name}</span>)}
                    {!t.assignees.length && 'Unassigned'}
                  </dd></div>
                </dl>
              </Card>
              <Links task={t} onChange={state.reload} />
              <Card title="Activity"><Async state={activity}>{(d) => <ActivityFeed items={d.items.filter((a) => a.taskId === t.id)} />}</Async></Card>
            </div>
          </div>
        </>
      )}
    </Async>
  );
}
