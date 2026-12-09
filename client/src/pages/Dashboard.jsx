import { Link } from 'react-router-dom';
import { LuFolderKanban, LuCircleCheck, LuClock, LuTriangleAlert, LuPlus, LuUserPlus } from 'react-icons/lu';
import { useAuth } from '../context/AuthContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { workspaceService } from '../services/index.js';
import { useApi } from '../hooks/useApi.js';
import { Async, Card, EmptyState, PageHeader, ProgressBar } from '../components/ui/index.jsx';
import { Button } from '../components/ui/Button.jsx';
import { ProductivityBars, StatusDonut } from '../components/charts/index.jsx';
import { TaskList } from '../components/tasks/TaskList.jsx';
import { ActivityFeed } from '../components/ActivityFeed.jsx';

const SUBTITLES = {
  owner: 'The health of your whole workspace.',
  manager: 'Your projects, deadlines and team load.',
  member: 'What is assigned to you, and what is due next.',
};

function Stat({ icon: Icon, label, value, tone }) {
  return (
    <Card className="flex items-center gap-3 !p-4">
      <span className={`rounded-xl p-2.5 ${tone}`}><Icon className="size-5" /></span>
      <div><p className="text-2xl font-bold leading-none">{value}</p><p className="mt-1 text-xs text-slate-500">{label}</p></div>
    </Card>
  );
}

export function Dashboard() {
  const { user } = useAuth();
  const { workspace, can } = useWorkspace();
  const state = useApi(() => workspaceService.dashboard(workspace.id), [workspace.id]);
  const isMember = workspace.role === 'member';

  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(' ')[0]}`} subtitle={SUBTITLES[workspace.role]}>
        {can('members:manage') && <Button variant="secondary" to="/app/team"><LuUserPlus />Invite people</Button>}
        {can('project:create') && <Button to="/app/projects/new"><LuPlus />New project</Button>}
      </PageHeader>
      <Async state={state}>
        {(d) => {
          const mine = <Card title="Assigned to me" key="mine" action={<Link to="/app/tasks" className="text-xs font-semibold text-brand-600">View all</Link>}><TaskList tasks={d.myTasks.slice(0, 6)} emptyMessage="You have no open tasks." /></Card>;
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <Stat icon={LuFolderKanban} label={isMember ? 'My projects' : 'Total projects'} value={d.totals.projects} tone="bg-brand-50 text-brand-600" />
                <Stat icon={LuCircleCheck} label="Completed tasks" value={d.totals.completed} tone="bg-emerald-50 text-emerald-700" />
                <Stat icon={LuClock} label="Pending tasks" value={d.totals.pending} tone="bg-amber-50 text-amber-700" />
                <Stat icon={LuTriangleAlert} label="Overdue tasks" value={d.totals.overdue} tone="bg-rose-50 text-rose-600" />
              </div>
              <div className="grid items-start gap-4 lg:grid-cols-2">
                {isMember && mine}
                <Card title="Tasks by status"><StatusDonut counts={d.statusCounts} /></Card>
                <Card title="Project completion">
                  {d.projects.length ? (
                    <ul className="space-y-4">
                      {d.projects.map((p) => (
                        <li key={p.id}>
                          <div className="mb-1.5 flex justify-between gap-3 text-sm"><Link to={`/app/projects/${p.id}`} className="truncate font-medium hover:text-brand-700">{p.name}</Link><span className="text-slate-500">{p.progress}%</span></div>
                          <ProgressBar value={p.progress} color={p.color} label={`${p.name} completion`} />
                        </li>
                      ))}
                    </ul>
                  ) : <EmptyState title="No projects yet" />}
                </Card>
                {!isMember && <Card title="Team productivity">{d.productivity.length ? <ProductivityBars rows={d.productivity} /> : <EmptyState title="No data yet" />}</Card>}
                {!isMember && mine}
                <Card title="Upcoming deadlines"><TaskList tasks={d.upcoming} emptyMessage="No upcoming deadlines." /></Card>
                <Card title="Recent activity"><ActivityFeed items={d.recentActivity} /></Card>
              </div>
            </div>
          );
        }}
      </Async>
    </>
  );
}
