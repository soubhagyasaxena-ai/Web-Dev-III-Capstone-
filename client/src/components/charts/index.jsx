import { TASK_STATUSES } from '../../utils/constants.js';

export function StatusDonut({ counts }) {
  const total = TASK_STATUSES.reduce((sum, s) => sum + (counts?.[s.value] ?? 0), 0);
  const radius = 52;
  const length = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <svg viewBox="0 0 140 140" className="size-36" role="img" aria-label={`${total} tasks by status`}>
        <circle cx="70" cy="70" r={radius} fill="none" stroke="#eef0f5" strokeWidth="16" />
        {total > 0 && TASK_STATUSES.map((s) => {
          const part = ((counts[s.value] ?? 0) / total) * length;
          const el = part > 0 && <circle key={s.value} cx="70" cy="70" r={radius} fill="none" stroke={s.color} strokeWidth="16" strokeDasharray={`${Math.max(part - 2, 1)} ${length}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)"><title>{`${s.label}: ${counts[s.value]}`}</title></circle>;
          offset += part;
          return el;
        })}
        <text x="70" y="70" textAnchor="middle" className="fill-slate-900 text-2xl font-bold">{total}</text>
        <text x="70" y="88" textAnchor="middle" className="fill-slate-500 text-[11px]">tasks</text>
      </svg>
      <ul className="space-y-1.5 text-sm">
        {TASK_STATUSES.map((s) => (
          <li key={s.value} className="flex items-center gap-2">
            <span className="size-2.5 rounded-sm" style={{ background: s.color }} />
            <span className="w-24 text-slate-600">{s.label}</span>
            <span className="font-semibold">{counts?.[s.value] ?? 0}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ProductivityBars({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r.completed + r.open));
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.user.id} className="grid grid-cols-[7rem_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate text-slate-600">{r.user.name}</span>
          <div className="flex h-2.5 gap-0.5" title={`${r.completed} done, ${r.open} open`}>
            <div className="rounded-full bg-emerald-600" style={{ width: `${(r.completed / max) * 100}%` }} />
            <div className="rounded-full bg-brand-300" style={{ width: `${(r.open / max) * 100}%` }} />
          </div>
          <span className="text-xs text-slate-500">{r.completed} done · {r.open} open</span>
        </div>
      ))}
    </div>
  );
}
