import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { LuUserCheck, LuMessageSquare, LuArrowRightLeft, LuClock, LuCheckCheck } from 'react-icons/lu';
import { useToast } from '../context/ToastContext.jsx';
import { notificationService } from '../services/index.js';
import { useApi } from '../hooks/useApi.js';
import { timeAgo } from '../utils/format.js';
import { Async, Card, EmptyState, PageHeader, Pagination, Tabs } from '../components/ui/index.jsx';
import { Button } from '../components/ui/Button.jsx';

const ICONS = { assignment: LuUserCheck, comment: LuMessageSquare, status: LuArrowRightLeft, deadline: LuClock };

export function Notifications() {
  const toast = useToast();
  const { refreshUnread } = useOutletContext();
  const [tab, setTab] = useState('all');
  const [page, setPage] = useState(1);
  const state = useApi(() => notificationService.list({ unread: tab === 'unread' ? true : undefined, page, limit: 10 }), [tab, page]);

  const run = async (action) => {
    try { await action(); await state.reload(); refreshUnread(); } catch (e) { toast.error(e.message); }
  };

  return (
    <>
      <PageHeader title="Notifications">
        <Button variant="secondary" disabled={!state.data?.meta.unread} onClick={() => run(notificationService.readAll)}><LuCheckCheck />Mark all read</Button>
      </PageHeader>
      <Tabs tabs={[{ value: 'all', label: 'All' }, { value: 'unread', label: 'Unread' }]} active={tab} onChange={(v) => { setTab(v); setPage(1); }} />
      <Card className="max-w-3xl">
        <Async state={state}>
          {({ items, meta }) => items.length ? (
            <>
              <ul className="divide-y divide-slate-100">
                {items.map((n) => {
                  const Icon = ICONS[n.type] ?? LuClock;
                  return (
                    <li key={n.id} className="flex items-start gap-3 py-3">
                      <span className={`rounded-lg p-2 ${n.read ? 'bg-slate-100 text-slate-400' : 'bg-brand-50 text-brand-600'}`}><Icon /></span>
                      <div className="min-w-0 flex-1">
                        {n.taskId
                          ? <Link to={`/app/tasks/${n.taskId}`} onClick={() => !n.read && run(() => notificationService.setRead(n.id, true))} className={`text-sm hover:underline ${n.read ? 'text-slate-500' : 'font-semibold'}`}>{n.message}</Link>
                          : <p className="text-sm">{n.message}</p>}
                        <p className="text-xs text-slate-400">{timeAgo(n.createdAt)}</p>
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => run(() => notificationService.setRead(n.id, !n.read))}>{n.read ? 'Mark unread' : 'Mark read'}</Button>
                    </li>
                  );
                })}
              </ul>
              <Pagination meta={meta} onPage={setPage} />
            </>
          ) : <EmptyState title="You're all caught up" />}
        </Async>
      </Card>
    </>
  );
}
