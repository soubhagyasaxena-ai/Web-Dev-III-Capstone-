// Date-only values travel as "YYYY-MM-DD". Parse them as local time so they never shift by a day.
export const parseDate = (v) => (!v ? null : new Date(v.length === 10 ? `${v}T00:00:00` : v));
export const toDateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const formatDate = (v, opts = { day: 'numeric', month: 'short' }) => (v ? parseDate(v).toLocaleDateString('en-IN', opts) : '—');
export const isOverdue = (due, status) => Boolean(due) && status !== 'done' && due.slice(0, 10) < toDateKey(new Date());
export const timeAgo = (iso) => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  if (mins < 1440) return `${Math.round(mins / 60)}h ago`;
  if (mins < 43200) return `${Math.round(mins / 1440)}d ago`;
  return formatDate(iso, { day: 'numeric', month: 'short', year: 'numeric' });
};
export const formatDateTime = (iso) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
export const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';
