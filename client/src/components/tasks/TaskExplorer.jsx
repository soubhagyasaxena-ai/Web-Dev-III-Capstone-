import { useEffect, useState } from 'react';
import { LuSearch, LuLayoutGrid, LuList } from 'react-icons/lu';
import { taskService, workspaceService } from '../../services/index.js';
import { useWorkspace } from '../../context/WorkspaceContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { PRIORITIES, TASK_STATUSES } from '../../utils/constants.js';
import { Async, Card, Pagination } from '../ui/index.jsx';
import { KanbanBoard } from './KanbanBoard.jsx';
import { TaskList } from './TaskList.jsx';

const selectClass = 'h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm';

// Board and list views with search and filters. Used by project pages, "My tasks" and the board page.
export function TaskExplorer({ projectId, mine = false, defaultView = 'board' }) {
  const { workspace } = useWorkspace();
  const toast = useToast();
  const [view, setView] = useState(defaultView);
  const [filters, setFilters] = useState({ search: '', assigneeId: '', priority: '', status: '' });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const set = (key, value) => { setFilters((f) => ({ ...f, [key]: value })); setPage(1); };

  useEffect(() => {
    if (search === filters.search) return undefined; // don't reset the page when nothing changed
    const timer = setTimeout(() => set('search', search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const members = useApi(() => workspaceService.members(workspace.id), [workspace.id]);
  const state = useApi(() => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    if (projectId) params.projectId = projectId;
    if (mine) params.assigneeId = 'me';
    // The board needs every card (up to 100); the list is paginated.
    return taskService.list(workspace.id, { ...params, page: view === 'list' ? page : 1, limit: view === 'list' ? 8 : 100 });
  }, [workspace.id, projectId, mine, filters, view, page]);

  const move = async (task, status) => {
    const apply = (s) => state.setData((d) => ({ ...d, items: d.items.map((t) => (t.id === task.id ? { ...t, status: s } : t)) }));
    apply(status); // optimistic update, rolled back if the API rejects it
    try {
      await taskService.setStatus(task.id, status);
      toast.success('Task moved.');
      state.reload();
    } catch (e) {
      apply(task.status);
      toast.error(`Could not move the task. ${e.message}`);
    }
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="relative min-w-48 flex-1 sm:max-w-xs">
          <LuSearch className="absolute left-3 top-2.5 text-slate-400" />
          <input aria-label="Search tasks" placeholder="Search tasks" value={search} onChange={(e) => setSearch(e.target.value)} className={`${selectClass} w-full pl-9`} />
        </label>
        {!mine && (
          <select aria-label="Filter by assignee" value={filters.assigneeId} onChange={(e) => set('assigneeId', e.target.value)} className={selectClass}>
            <option value="">All assignees</option>
            {members.data?.map((m) => <option key={m.user.id} value={m.user.id}>{m.user.name}</option>)}
          </select>
        )}
        <select aria-label="Filter by priority" value={filters.priority} onChange={(e) => set('priority', e.target.value)} className={selectClass}>
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
        <select aria-label="Filter by status" value={filters.status} onChange={(e) => set('status', e.target.value)} className={selectClass}>
          <option value="">All statuses</option>
          {TASK_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <div className="ml-auto flex rounded-lg border border-slate-200 bg-white p-0.5">
          {[['board', LuLayoutGrid, 'Board'], ['list', LuList, 'List']].map(([value, Icon, label]) => (
            <button key={value} aria-pressed={view === value} onClick={() => { setView(value); setPage(1); }} className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm ${view === value ? 'bg-ink-900 text-white' : 'text-slate-500'}`}><Icon />{label}</button>
          ))}
        </div>
      </div>
      <Async state={state}>
        {({ items, meta }) => view === 'board'
          ? <>
              <KanbanBoard tasks={items} onMove={move} />
              {meta.totalPages > 1 && <p className="text-xs text-slate-500">Showing the first 100 tasks. Use filters or the list view to see the rest.</p>}
            </>
          : <Card><TaskList tasks={items} /><Pagination meta={meta} onPage={setPage} /></Card>}
      </Async>
    </>
  );
}
