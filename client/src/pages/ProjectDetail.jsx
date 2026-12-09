import { useParams, useSearchParams } from 'react-router-dom';
import { LuPencil, LuArchive, LuArchiveRestore, LuPlus } from 'react-icons/lu';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';
import { projectService, workspaceService } from '../services/index.js';
import { useApi } from '../hooks/useApi.js';
import { findOption, PROJECT_STATUSES } from '../utils/constants.js';
import { formatDate } from '../utils/format.js';
import { Async, Avatar, Badge, Card, PageHeader, ProgressBar, Tabs } from '../components/ui/index.jsx';
import { Button } from '../components/ui/Button.jsx';
import { TaskExplorer } from '../components/tasks/TaskExplorer.jsx';
import { MilestonePanel } from '../components/MilestonePanel.jsx';
import { ActivityFeed } from '../components/ActivityFeed.jsx';

const TABS = [{ value: 'overview', label: 'Overview' }, { value: 'board', label: 'Board' }, { value: 'milestones', label: 'Milestones' }, { value: 'activity', label: 'Activity' }];

function ProjectActivity({ projectId }) {
  const { workspace } = useWorkspace();
  const state = useApi(() => workspaceService.activity(workspace.id, { projectId, limit: 30 }), [projectId]);
  return <Card><Async state={state}>{(d) => <ActivityFeed items={d.items} />}</Async></Card>;
}

export function ProjectDetail() {
  const { projectId } = useParams();
  const [params, setParams] = useSearchParams();
  const toast = useToast();
  const confirm = useConfirm();
  const state = useApi(() => projectService.get(projectId), [projectId]);
  const tab = params.get('tab') ?? 'overview';

  const toggleArchive = async (p) => {
    if (!p.archived && !(await confirm({ title: 'Archive project?', message: 'It will move to the Archived tab. You can restore it later.', action: 'Archive' }))) return;
    try {
      await projectService.update(p.id, { archived: !p.archived });
      toast.success(p.archived ? 'Project restored.' : 'Project archived.');
      state.reload();
    } catch (e) { toast.error(e.message); }
  };

  return (
    <Async state={state}>
      {(p) => {
        const status = findOption(PROJECT_STATUSES, p.status);
        const editable = p.permissions?.includes('project:edit');
        return (
          <>
            <PageHeader title={p.name} subtitle={`${formatDate(p.startDate)} – ${formatDate(p.endDate, { day: 'numeric', month: 'short', year: 'numeric' })}`}>
              {editable && <>
                <Button variant="secondary" to={`/app/projects/${p.id}/edit`}><LuPencil />Edit</Button>
                <Button variant="secondary" onClick={() => toggleArchive(p)}>{p.archived ? <><LuArchiveRestore />Restore</> : <><LuArchive />Archive</>}</Button>
              </>}
              {!p.archived && p.permissions?.includes('task:create') && <Button to={`/app/tasks/new?project=${p.id}`}><LuPlus />New task</Button>}
            </PageHeader>
            {p.archived && <p className="mb-4 rounded-lg bg-slate-200/70 px-3 py-2 text-sm">This project is archived.</p>}
            <Tabs tabs={TABS} active={tab} onChange={(v) => setParams({ tab: v })} />
            {tab === 'overview' && (
              <div className="grid items-start gap-4 lg:grid-cols-3">
                <Card title="About" className="lg:col-span-2">
                  <p className="whitespace-pre-wrap text-sm text-slate-600">{p.description || 'No description yet.'}</p>
                  <div className="mt-5 flex items-center gap-3"><Badge tone={status.tone}>{status.label}</Badge><span className="text-sm text-slate-500">{p.completedCount} of {p.taskCount} tasks done ({p.progress}%)</span></div>
                  <div className="mt-2"><ProgressBar value={p.progress} color={p.color} /></div>
                </Card>
                <Card title={`Team (${p.members.length})`}>
                  <ul className="space-y-3">
                    {p.members.map((m) => <li key={m.id} className="flex items-center gap-2.5 text-sm"><Avatar user={m} />{m.name}{m.id === p.owner?.id && <Badge tone="blue">Project owner</Badge>}</li>)}
                  </ul>
                </Card>
              </div>
            )}
            {tab === 'board' && <TaskExplorer projectId={p.id} />}
            {tab === 'milestones' && <MilestonePanel projectId={p.id} />}
            {tab === 'activity' && <ProjectActivity projectId={p.id} />}
          </>
        );
      }}
    </Async>
  );
}
