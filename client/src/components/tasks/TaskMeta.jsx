import { LuCalendar } from 'react-icons/lu';
import { Badge } from '../ui/index.jsx';
import { findOption, PRIORITIES } from '../../utils/constants.js';
import { formatDate, isOverdue } from '../../utils/format.js';

export function PriorityBadge({ value }) {
  const p = findOption(PRIORITIES, value);
  return <Badge tone={p.tone}>{p.label}</Badge>;
}

export function DueDate({ task }) {
  if (!task.dueDate) return null;
  const late = isOverdue(task.dueDate, task.status);
  return (
    <span className={`inline-flex items-center gap-1 text-xs whitespace-nowrap ${late ? 'font-semibold text-rose-600' : 'text-slate-500'}`}>
      <LuCalendar />{formatDate(task.dueDate)}{late && ' · overdue'}
    </span>
  );
}
