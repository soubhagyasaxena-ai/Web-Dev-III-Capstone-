import { useId } from 'react';

const base = 'w-full rounded-lg border bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-500';

export function Field({ label, error, hint, as = 'input', options, className = '', ...props }) {
  const id = useId();
  const Tag = as;
  const classes = `${base} ${error ? 'border-rose-400' : 'border-slate-200'} ${as === 'textarea' ? 'py-2 min-h-24' : 'h-10'}`;
  return (
    <div className={className}>
      {label && <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>}
      <Tag id={id} className={classes} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-e` : undefined} {...props}>
        {as === 'select' ? options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>) : undefined}
      </Tag>
      {error ? <p id={`${id}-e`} className="mt-1 text-xs text-rose-600">{error}</p> : hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function FormError({ message }) {
  return message ? <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{message}</div> : null;
}

export function CheckList({ label, options, selected, onChange }) {
  const toggle = (value) => onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-slate-700">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <label key={o.value} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${selected.includes(o.value) ? 'border-brand-500 bg-brand-50' : 'border-slate-200'}`}>
            <input type="checkbox" checked={selected.includes(o.value)} onChange={() => toggle(o.value)} className="accent-brand-600" />
            {o.label}
          </label>
        ))}
        {!options.length && <p className="text-sm text-slate-500">No people available.</p>}
      </div>
    </fieldset>
  );
}
