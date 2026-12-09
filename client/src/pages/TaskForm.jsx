import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { projectService, taskService } from '../services/index.js';
import { useApi } from '../hooks/useApi.js';
import { useForm } from '../hooks/useForm.js';
import { PRIORITIES, TASK_STATUSES } from '../utils/constants.js';
import { maxLength, required } from '../utils/validators.js';
import { Async, Card, EmptyState, PageHeader } from '../components/ui/index.jsx';
import { CheckList, Field, FormError } from '../components/ui/Field.jsx';
import { Button } from '../components/ui/Button.jsx';

function Form({ task, projects, initialProject }) {
  const toast = useToast();
  const navigate = useNavigate();
  const form = useForm(
    {
      projectId: task?.project.id ?? initialProject ?? projects[0]?.id ?? '', title: task?.title ?? '', description: task?.description ?? '',
      status: task?.status ?? 'todo', priority: task?.priority ?? 'medium', dueDate: task?.dueDate?.slice(0, 10) ?? '',
      labels: task?.labels?.join(', ') ?? '', assigneeIds: task?.assignees.map((a) => a.id) ?? [],
    },
    { projectId: [required('Project')], title: [required('Title'), maxLength(150)], description: [maxLength(3000)] },
    async ({ projectId, labels, dueDate, ...rest }) => {
      const body = { ...rest, dueDate: dueDate || null, labels: [...new Set(labels.split(',').map((l) => l.trim().toLowerCase()).filter(Boolean))] };
      const saved = task ? await taskService.update(task.id, body) : await taskService.create(projectId, body);
      toast.success(task ? 'Task updated.' : 'Task created.');
      navigate(`/app/tasks/${saved.id}`);
    },
  );
  const project = projects.find((p) => p.id === form.values.projectId);

  return (
    <Card className="max-w-2xl">
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <FormError message={form.formError} />
        {!task && (
          <Field label="Project" as="select" options={projects.map((p) => ({ value: p.id, label: p.name }))} name="projectId" value={form.values.projectId} error={form.errors.projectId}
            onChange={(e) => form.setValues((v) => ({ ...v, projectId: e.target.value, assigneeIds: [] }))} />
        )}
        <Field label="Title" {...form.bind('title')} />
        <Field label="Description" as="textarea" {...form.bind('description')} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Status" as="select" options={TASK_STATUSES} {...form.bind('status')} />
          <Field label="Priority" as="select" options={PRIORITIES} {...form.bind('priority')} />
          <Field label="Due date" type="date" {...form.bind('dueDate')} />
        </div>
        <Field label="Labels / categories" hint="Separate with commas, e.g. design, frontend" {...form.bind('labels')} />
        <CheckList label="Assignees" options={(project?.members ?? []).map((m) => ({ value: m.id, label: m.name }))} selected={form.values.assigneeIds} onChange={(v) => form.set('assigneeIds', v)} />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => navigate(-1)}>Cancel</Button>
          <Button type="submit" busy={form.busy}>{task ? 'Save changes' : 'Create task'}</Button>
        </div>
      </form>
    </Card>
  );
}

export function TaskFormPage() {
  const { taskId } = useParams();
  const [params] = useSearchParams();
  const { workspace } = useWorkspace();
  const state = useApi(async () => ({
    projects: (await projectService.list(workspace.id, { limit: 100 })).items,
    task: taskId ? await taskService.get(taskId) : null,
  }), [workspace.id, taskId]);
  return (
    <>
      <PageHeader title={taskId ? 'Edit task' : 'New task'} />
      <Async state={state}>
        {(d) => d.projects.length || d.task
          ? <Form {...d} initialProject={params.get('project')} />
          : <EmptyState title="Create a project first" message="Every task belongs to a project."><Button to="/app/projects/new">New project</Button></EmptyState>}
      </Async>
    </>
  );
}
