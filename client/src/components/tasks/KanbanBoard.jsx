import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AvatarStack } from '../ui/index.jsx';
import { TASK_STATUSES } from '../../utils/constants.js';
import { DueDate, PriorityBadge } from './TaskMeta.jsx';

// Native HTML drag-and-drop, plus a "move" menu for touch screens and keyboard users.
export function KanbanBoard({ tasks, onMove }) {
  const [dragId, setDragId] = useState(null);
  const [overColumn, setOverColumn] = useState(null);

  const drop = (status) => {
    const task = tasks.find((t) => t.id === dragId);
    setDragId(null);
    setOverColumn(null);
    if (task && task.status !== status) onMove(task, status);
  };

  return (
    <div className="flex snap-x gap-4 overflow-x-auto pb-3 lg:grid lg:grid-cols-4 lg:overflow-visible">
      {TASK_STATUSES.map((column) => {
        const cards = tasks.filter((t) => t.status === column.value);
        return (
          <section key={column.value} data-column={column.value} aria-label={column.label}
            onDragOver={(e) => { e.preventDefault(); setOverColumn(column.value); }}
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOverColumn(null)}
            onDrop={(e) => { e.preventDefault(); drop(column.value); }}
            className={`w-72 shrink-0 snap-start rounded-2xl p-2.5 transition-colors lg:w-auto lg:min-w-0 ${overColumn === column.value ? 'bg-brand-100' : 'bg-slate-200/50'}`}>
            <h3 className="flex items-center gap-2 px-1.5 pb-2.5 pt-1 text-sm font-semibold">
              <span className="size-2 rounded-full" style={{ background: column.color }} />
              {column.label}
              <span className="ml-auto text-xs font-medium text-slate-500">{cards.length}</span>
            </h3>
            <ul className="min-h-24 space-y-2.5">
              {cards.map((task) => {
                const movable = task.permissions?.includes('task:move');
                return (
                  <li key={task.id} data-task={task.id} draggable={movable}
                    onDragStart={(e) => { e.dataTransfer.setData('text/plain', task.id); e.dataTransfer.effectAllowed = 'move'; setDragId(task.id); }}
                    onDragEnd={() => { setDragId(null); setOverColumn(null); }}
                    className={`rounded-xl border border-slate-200/80 bg-white p-3 shadow-card ${movable ? 'cursor-grab active:cursor-grabbing' : ''} ${dragId === task.id ? 'opacity-50' : ''}`}>
                    <Link to={`/app/tasks/${task.id}`} draggable={false} className="block text-sm font-medium leading-snug text-slate-800 hover:text-brand-700">{task.title}</Link>
                    {task.labels?.length > 0 && <p className="mt-1.5 flex flex-wrap gap-1">{task.labels.map((l) => <span key={l} className="rounded bg-slate-100 px-1.5 text-[11px] text-slate-500">#{l}</span>)}</p>}
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2"><PriorityBadge value={task.priority} /><DueDate task={task} /></div>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <AvatarStack users={task.assignees} />
                      {movable && (
                        <select aria-label={`Move ${task.title}`} value={task.status} onChange={(e) => onMove(task, e.target.value)} className="rounded-md border border-slate-200 bg-white py-0.5 text-[11px] text-slate-500">
                          {TASK_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                        </select>
                      )}
                    </div>
                  </li>
                );
              })}
              {!cards.length && <li className="rounded-xl border border-dashed border-slate-300 py-6 text-center text-xs text-slate-400">No tasks here</li>}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
