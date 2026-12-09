import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { milestoneService, projectService, taskService } from '../services/index.js';
import { useApi } from '../hooks/useApi.js';
import { formatDate, parseDate, toDateKey } from '../utils/format.js';
import { Async, Card, EmptyState, PageHeader, Tabs } from '../components/ui/index.jsx';
import { Button } from '../components/ui/Button.jsx';
import { MilestonePanel } from '../components/MilestonePanel.jsx';
import { TaskList } from '../components/tasks/TaskList.jsx';

function MonthGrid({ tasks, milestones }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const shift = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const start = new Date(month);
  start.setDate(1 - ((month.getDay() + 6) % 7)); // weeks start on Monday
  const days = Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const events = [
    ...milestones.map((m) => ({ key: m.id, date: m.dueDate, title: `◆ ${m.title}`, to: `/app/projects/${m.projectId}?tab=milestones`, className: 'bg-ink-900 text-white' })),
    ...tasks.map((t) => ({ key: t.id, date: t.dueDate, title: t.title, to: `/app/tasks/${t.id}`, className: t.status === 'done' ? 'bg-emerald-50 text-emerald-800' : 'bg-brand-50 text-brand-700' })),
  ].filter((e) => e.date);
  const on = (d) => events.filter((e) => e.date.slice(0, 10) === toDateKey(d));
  const inMonth = events.filter((e) => e.date.slice(0, 7) === toDateKey(month).slice(0, 7)).sort((a, b) => a.date.localeCompare(b.date));

  return (
    <Card title={month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} action={
      <div className="flex gap-1">
        <Button size="sm" variant="secondary" aria-label="Previous month" onClick={() => shift(-1)}><LuChevronLeft /></Button>
        <Button size="sm" variant="secondary" onClick={() => setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>Today</Button>
        <Button size="sm" variant="secondary" aria-label="Next month" onClick={() => shift(1)}><LuChevronRight /></Button>
      </div>}>
      <div className="hidden sm:block">
        <div className="grid grid-cols-7 text-xs font-semibold text-slate-500">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="p-1.5">{d}</div>)}</div>
        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200">
          {days.map((d) => (
            <div key={d.toISOString()} className={`min-h-24 min-w-0 p-1.5 ${d.getMonth() === month.getMonth() ? 'bg-white' : 'bg-slate-50 text-slate-400'}`}>
              <span className={`inline-flex size-6 items-center justify-center rounded-full text-xs ${toDateKey(d) === toDateKey(new Date()) ? 'bg-brand-600 font-bold text-white' : ''}`}>{d.getDate()}</span>
              {on(d).slice(0, 3).map((e) => <Link key={e.key} to={e.to} title={e.title} className={`mt-1 block truncate rounded px-1.5 py-0.5 text-[11px] font-medium ${e.className}`}>{e.title}</Link>)}
              {on(d).length > 3 && <span className="text-[11px] text-slate-500">+{on(d).length - 3} more</span>}
            </div>
          ))}
        </div>
      </div>
      <ul className="space-y-2 sm:hidden">
        {inMonth.map((e) => <li key={e.key}><Link to={e.to} className="flex gap-3 text-sm"><span className="w-14 shrink-0 text-slate-500">{formatDate(e.date)}</span><span className="font-medium">{e.title}</span></Link></li>)}
        {!inMonth.length && <li className="text-sm text-slate-500">Nothing due this month.</li>}
      </ul>
    </Card>
  );
}

function Timeline({ projects }) {
  if (!projects.length) return <EmptyState title="No projects to plot" />;
  const times = projects.flatMap((p) => [parseDate(p.startDate), parseDate(p.endDate)]).filter(Boolean).map(Number);
  const min = Math.min(...times, Date.now());
  const span = Math.max(Math.max(...times, Date.now()) - min, 86400000);
  const pct = (t) => ((t - min) / span) * 100;
  return (
    <Card title="Project timeline">
      <ul className="space-y-4">
        {projects.map((p) => {
          const from = pct(Number(parseDate(p.startDate) ?? min));
          const to = pct(Number(parseDate(p.endDate) ?? min));
          return (
            <li key={p.id} className="grid gap-1.5 sm:grid-cols-[12rem_1fr] sm:items-center">
              <Link to={`/app/projects/${p.id}`} className="truncate text-sm font-medium">{p.name}<span className="block text-xs font-normal text-slate-400">{formatDate(p.startDate)} – {formatDate(p.endDate)}</span></Link>
              <div className="relative h-6 rounded-md bg-slate-100">
                <div className="absolute inset-y-1 rounded" style={{ left: `${from}%`, width: `${Math.max(to - from, 1)}%`, background: p.color }} />
                <div title="Today" className="absolute inset-y-0 w-0.5 bg-rose-500" style={{ left: `${pct(Date.now())}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-slate-400">The red line marks today.</p>
    </Card>
  );
}

export function Calendar() {
  const { workspace } = useWorkspace();
  const [tab, setTab] = useState('calendar');
  const state = useApi(async () => {
    const [tasks, milestones, projects] = await Promise.all([
      taskService.list(workspace.id, { limit: 500 }), milestoneService.list(workspace.id), projectService.list(workspace.id, { limit: 100 }),
    ]);
    return { tasks: tasks.items, milestones, projects: projects.items };
  }, [workspace.id, tab]);

  return (
    <>
      <PageHeader title="Calendar" subtitle="Task deadlines, milestones and project timelines." />
      <Tabs tabs={[{ value: 'calendar', label: 'Calendar' }, { value: 'timeline', label: 'Timeline' }, { value: 'milestones', label: 'Milestones' }]} active={tab} onChange={setTab} />
      {tab === 'milestones' ? <MilestonePanel /> : (
        <Async state={state}>
          {(d) => tab === 'timeline' ? <Timeline projects={d.projects} /> : (
            <div className="space-y-4">
              <MonthGrid {...d} />
              <Card title="Upcoming task deadlines"><TaskList tasks={d.tasks.filter((t) => t.status !== 'done' && t.dueDate && t.dueDate.slice(0, 10) >= toDateKey(new Date())).slice(0, 8)} /></Card>
            </div>
          )}
        </Async>
      )}
    </>
  );
}
