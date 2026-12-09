import { LuInbox, LuTriangleAlert, LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { initials } from '../../utils/format.js';
import { Button } from './Button.jsx';

export function Card({ title, action, className = '', children }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card ${className}`}>
      {(title || action) && (
        <header className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900 break-words">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

const TONES = {
  slate: 'bg-slate-100 text-slate-600', blue: 'bg-brand-50 text-brand-700', amber: 'bg-amber-50 text-amber-700',
  red: 'bg-rose-50 text-rose-700', green: 'bg-emerald-50 text-emerald-700',
};
export const Badge = ({ tone = 'slate', children }) => <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap ${TONES[tone]}`}>{children}</span>;

export function Avatar({ user, size = 'size-8' }) {
  return user?.avatarUrl
    ? <img src={user.avatarUrl} alt={user.name} title={user.name} className={`${size} shrink-0 rounded-full object-cover ring-2 ring-white`} />
    : <span title={user?.name} className={`${size} inline-flex shrink-0 items-center justify-center rounded-full bg-brand-100 text-[11px] font-semibold text-brand-700 ring-2 ring-white`}>{initials(user?.name)}</span>;
}
export const AvatarStack = ({ users = [] }) => (
  <div className="flex -space-x-2">
    {users.slice(0, 4).map((u) => <Avatar key={u.id} user={u} size="size-7" />)}
    {users.length > 4 && <span className="inline-flex size-7 items-center justify-center rounded-full bg-slate-100 text-[11px] ring-2 ring-white">+{users.length - 4}</span>}
  </div>
);

export const Spinner = ({ label = 'Loading…' }) => (
  <div role="status" className="flex items-center justify-center gap-3 py-16 text-sm text-slate-500">
    <span className="size-5 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />{label}
  </div>
);

export const EmptyState = ({ title, message, children }) => (
  <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-300 px-6 py-10 text-center">
    <LuInbox className="size-7 text-slate-400" />
    <p className="font-semibold text-slate-700">{title}</p>
    {message && <p className="max-w-sm text-sm text-slate-500">{message}</p>}
    {children}
  </div>
);

export const ErrorState = ({ error, onRetry }) => (
  <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center">
    <LuTriangleAlert className="size-7 text-rose-500" />
    <p className="text-sm text-rose-800">{error?.message ?? String(error)}</p>
    {onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
  </div>
);

// Renders loading / error states around data from useApi.
export function Async({ state, children }) {
  if (state.error) return <ErrorState error={state.error} onRetry={state.retry} />;
  if (state.loading || !state.data) return <Spinner />;
  return children(state.data);
}

export function Pagination({ meta, onPage }) {
  if (!meta?.totalPages || meta.totalPages <= 1) return null;
  return (
    <nav className="mt-4 flex items-center justify-end gap-2 text-sm" aria-label="Pagination">
      <span className="text-slate-500">Page {meta.page} of {meta.totalPages}</span>
      <Button size="sm" variant="secondary" aria-label="Previous page" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}><LuChevronLeft /></Button>
      <Button size="sm" variant="secondary" aria-label="Next page" disabled={meta.page >= meta.totalPages} onClick={() => onPage(meta.page + 1)}><LuChevronRight /></Button>
    </nav>
  );
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="mb-5 flex gap-1 overflow-x-auto border-b border-slate-200" role="tablist">
      {tabs.map((t) => (
        <button key={t.value} role="tab" aria-selected={active === t.value} onClick={() => onChange(t.value)}
          className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium ${active === t.value ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

export const ProgressBar = ({ value = 0, color = '#3d52d5', label = 'Progress' }) => (
  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
    <div className="h-full rounded-full transition-all" style={{ width: `${value}%`, background: color }} />
  </div>
);
