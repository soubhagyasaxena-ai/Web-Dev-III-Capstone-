import { Link } from 'react-router-dom';
import { AvatarStack, EmptyState } from '../ui/index.jsx';
import { findOption, TASK_STATUSES } from '../../utils/constants.js';
import { DueDate, PriorityBadge } from './TaskMeta.jsx';

export function TaskList({ tasks, emptyMessage = 'Nothing matches right now.' }) {
  if (!tasks.length) return <EmptyState title="No tasks" message={emptyMessage} />;
  return (
    <ul className="divide-y divide-slate-100">
      {tasks.map((t) => (
        <li key={t.id}>
          <Link to={`/app/tasks/${t.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg px-2 py-3 hover:bg-slate-50">
            <span className="size-2 shrink-0 rounded-full" style={{ background: findOption(TASK_STATUSES, t.status).color }} />
            <span className="min-w-40 flex-1">
              <span className="block text-sm font-medium text-slate-800">{t.title}</span>
              <span className="text-xs text-slate-400">{t.project?.name} · {findOption(TASK_STATUSES, t.status).label}</span>
            </span>
            <PriorityBadge value={t.priority} />
            <DueDate task={t} />
            <AvatarStack users={t.assignees} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
