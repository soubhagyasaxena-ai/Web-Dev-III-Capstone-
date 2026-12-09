import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LuPlus, LuSearch } from 'react-icons/lu';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { projectService } from '../services/index.js';
import { useApi } from '../hooks/useApi.js';
import { findOption, PROJECT_STATUSES } from '../utils/constants.js';
import { formatDate } from '../utils/format.js';
import { Async, AvatarStack, Badge, EmptyState, PageHeader, Pagination, ProgressBar, Tabs } from '../components/ui/index.jsx';
import { Button } from '../components/ui/Button.jsx';

export function Projects() {
  const { workspace, can } = useWorkspace();
  const [archived, setArchived] = useState('active');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const state = useApi(
    () => projectService.list(workspace.id, { archived: archived === 'archived', search: search || undefined, status: status || undefined, page, limit: 9 }),
    [workspace.id, archived, search, status, page],
  );

  return (
    <>
      <PageHeader title="Projects" subtitle={`Everything in ${workspace.name} that you can access.`}>
        {can('project:create') && <Button to="/app/projects/new"><LuPlus />New project</Button>}
      </PageHeader>
      <Tabs tabs={[{ value: 'active', label: 'Current' }, { value: 'archived', label: 'Archived' }]} active={archived} onChange={(v) => { setArchived(v); setPage(1); }} />
      <div className="mb-4 flex flex-wrap gap-2">
        <label className="relative min-w-48 flex-1 sm:max-w-xs">
          <LuSearch className="absolute left-3 top-2.5 text-slate-400" />
          <input aria-label="Search projects" placeholder="Search projects" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-2 text-sm" />
        </label>
        <select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm">
          <option value="">All statuses</option>
          {PROJECT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>
      <Async state={state}>
        {({ items, meta }) => items.length ? (
          <>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((p) => {
                const s = findOption(PROJECT_STATUSES, p.status);
                return (
                  <li key={p.id}>
                    <Link to={`/app/projects/${p.id}`} className="flex h-full flex-col rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-pop">
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="flex items-center gap-2 font-semibold"><span className="size-3 shrink-0 rounded" style={{ background: p.color }} />{p.name}</h2>
                        <Badge tone={s.tone}>{s.label}</Badge>
                      </div>
                      <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-500">{p.description}</p>
                      <div className="mt-4 flex justify-between text-xs text-slate-500"><span>{p.completedCount}/{p.taskCount} tasks</span><span>{p.progress}%</span></div>
                      <div className="mt-1.5"><ProgressBar value={p.progress} color={p.color} /></div>
                      <div className="mt-4 flex items-center justify-between"><AvatarStack users={p.members} /><span className="text-xs text-slate-400">Due {formatDate(p.endDate)}</span></div>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Pagination meta={meta} onPage={setPage} />
          </>
        ) : (
          <EmptyState title={archived === 'archived' ? 'Nothing archived' : 'No projects found'} message={can('project:create') ? 'Create a project to start planning.' : 'You will see projects here once you are added to one.'}>
            {can('project:create') && archived !== 'archived' && <Button to="/app/projects/new">New project</Button>}
          </EmptyState>
        )}
      </Async>
    </>
  );
}
