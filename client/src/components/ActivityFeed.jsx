import { Link } from 'react-router-dom';
import { Avatar, EmptyState } from './ui/index.jsx';
import { formatDateTime, timeAgo } from '../utils/format.js';

export function ActivityFeed({ items }) {
  if (!items?.length) return <EmptyState title="No activity yet" message="Changes to projects and tasks will appear here." />;
  return (
    <ul className="space-y-4">
      {items.map((a) => (
        <li key={a.id} className="flex gap-3">
          <Avatar user={a.actor} />
          <div className="min-w-0 text-sm">
            <p className="text-slate-700">
              <span className="font-semibold">{a.actor?.name}</span>{' '}
              {a.taskId ? <Link to={`/app/tasks/${a.taskId}`} className="hover:text-brand-700 hover:underline">{a.action}</Link> : a.action}
            </p>
            <time className="text-xs text-slate-400" title={formatDateTime(a.createdAt)}>{timeAgo(a.createdAt)}</time>
          </div>
        </li>
      ))}
    </ul>
  );
}
