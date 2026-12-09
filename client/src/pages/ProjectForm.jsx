import { useNavigate, useParams } from 'react-router-dom';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { projectService, workspaceService } from '../services/index.js';
import { useApi } from '../hooks/useApi.js';
import { useForm } from '../hooks/useForm.js';
import { PROJECT_COLORS, PROJECT_STATUSES } from '../utils/constants.js';
import { maxLength, notBefore, required } from '../utils/validators.js';
import { Async, Card, PageHeader } from '../components/ui/index.jsx';
import { CheckList, Field, FormError } from '../components/ui/Field.jsx';
import { Button } from '../components/ui/Button.jsx';

function Form({ project, members }) {
  const { workspace } = useWorkspace();
  const toast = useToast();
  const navigate = useNavigate();
  const form = useForm(
    {
      name: project?.name ?? '', description: project?.description ?? '', status: project?.status ?? 'planning',
      startDate: project?.startDate?.slice(0, 10) ?? '', endDate: project?.endDate?.slice(0, 10) ?? '',
      color: project?.color ?? PROJECT_COLORS[0], memberIds: project?.members.map((m) => m.id) ?? [],
    },
    {
      name: [required('Project name'), maxLength(80)], description: [maxLength(1000)], startDate: [required('Start date')],
      endDate: [required('End date'), notBefore('startDate', 'End date cannot be before the start date.')],
    },
    async ({ memberIds, ...body }) => {
      let saved;
      if (project) {
        saved = await projectService.update(project.id, body);
        await projectService.setMembers(project.id, memberIds);
      } else saved = await projectService.create(workspace.id, { ...body, memberIds });
      toast.success(project ? 'Project updated.' : 'Project created.');
      navigate(`/app/projects/${saved.id}`);
    },
  );

  return (
    <Card className="max-w-2xl">
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <FormError message={form.formError} />
        <Field label="Project name" {...form.bind('name')} />
        <Field label="Description" as="textarea" {...form.bind('description')} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Status" as="select" options={PROJECT_STATUSES} {...form.bind('status')} />
          <Field label="Start date" type="date" {...form.bind('startDate')} />
          <Field label="End date" type="date" {...form.bind('endDate')} />
        </div>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-slate-700">Colour</legend>
          <div className="flex gap-2">
            {PROJECT_COLORS.map((c) => <button key={c} type="button" aria-label={`Colour ${c}`} aria-pressed={form.values.color === c} onClick={() => form.set('color', c)} className={`size-7 rounded-lg ${form.values.color === c ? 'ring-2 ring-offset-2 ring-ink-900' : ''}`} style={{ background: c }} />)}
          </div>
        </fieldset>
        <CheckList label="Project members" options={members.map((m) => ({ value: m.user.id, label: m.user.name }))} selected={form.values.memberIds} onChange={(v) => form.set('memberIds', v)} />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => navigate(-1)}>Cancel</Button>
          <Button type="submit" busy={form.busy}>{project ? 'Save changes' : 'Create project'}</Button>
        </div>
      </form>
    </Card>
  );
}

export function ProjectFormPage() {
  const { projectId } = useParams();
  const { workspace } = useWorkspace();
  const state = useApi(async () => ({
    members: await workspaceService.members(workspace.id),
    project: projectId ? await projectService.get(projectId) : null,
  }), [workspace.id, projectId]);
  return (
    <>
      <PageHeader title={projectId ? 'Edit project' : 'New project'} />
      <Async state={state}>{(d) => <Form {...d} />}</Async>
    </>
  );
}
