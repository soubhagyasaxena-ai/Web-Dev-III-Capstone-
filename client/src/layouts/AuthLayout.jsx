import { Link } from 'react-router-dom';
import { LuCircleCheck } from 'react-icons/lu';
import { Logo } from '../components/Logo.jsx';
import { PreviewBanner } from '../components/PreviewBanner.jsx';

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <PreviewBanner />
      <div className="grid flex-1 lg:grid-cols-2">
        <div className="hidden flex-col justify-between bg-gradient-to-br from-ink-900 via-ink-950 to-brand-700 p-12 text-white lg:flex">
          <Link to="/"><Logo light /></Link>
          <div>
            <p className="max-w-md text-3xl font-semibold leading-tight">Every project, owner and deadline in one calm place.</p>
            <ul className="mt-8 space-y-3 text-sm text-slate-300">
              {['Kanban boards with clear ownership', 'Comments and links on every task', 'Deadlines, milestones and progress at a glance'].map((t) => (
                <li key={t} className="flex items-center gap-2"><LuCircleCheck className="text-brand-300" />{t}</li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-slate-400">NEXORA · Capstone project</p>
        </div>
        <div className="flex items-center justify-center p-6">
          <div className="animate-rise w-full max-w-sm">
            <Link to="/" className="mb-8 inline-block lg:hidden"><Logo /></Link>
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            {subtitle && <p className="mb-6 mt-1 text-sm text-slate-500">{subtitle}</p>}
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
