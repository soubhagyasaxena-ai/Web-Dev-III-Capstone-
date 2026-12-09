import { Link } from 'react-router-dom';
import { LuSquareKanban, LuMessagesSquare, LuChartPie, LuCalendarDays, LuBellRing, LuShieldCheck } from 'react-icons/lu';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Logo } from '../components/Logo.jsx';
import { PreviewBanner } from '../components/PreviewBanner.jsx';

const FEATURES = [
  [LuSquareKanban, 'Boards that move work', 'Drag tasks from To Do to Done, or switch to a filterable list.'],
  [LuMessagesSquare, 'Discussion in context', 'Comments and links stay on the task they belong to.'],
  [LuChartPie, 'Honest progress', 'Completion, overdue work and team load on one dashboard.'],
  [LuCalendarDays, 'Milestones and calendar', 'See what is due this month before it becomes late.'],
  [LuBellRing, 'Useful notifications', 'Assignments, comments, status changes and deadlines.'],
  [LuShieldCheck, 'Roles for real teams', 'Owner, Project Manager and Team Member views.'],
];

export function Landing() {
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  return (
    <div className="bg-white">
      <PreviewBanner />
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4">
        <Logo />
        <nav className="flex items-center gap-2">
          <a href="#features" className="hidden px-3 text-sm font-medium text-slate-600 sm:block">Features</a>
          <a href="#roles" className="hidden px-3 text-sm font-medium text-slate-600 sm:block">Who it's for</a>
          {signedIn ? <Button to="/app">Open dashboard</Button> : <><Button variant="ghost" to="/login">Log in</Button><Button to="/register">Sign up</Button></>}
        </nav>
      </header>
      <section className="bg-gradient-to-b from-ink-900 to-ink-950 px-5 pt-16 text-center text-white sm:pt-24">
        <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-6xl">Plan the work. <span className="text-brand-300">See it move.</span></h1>
        <p className="mx-auto mt-5 max-w-xl text-slate-300">NEXORA brings projects, tasks, discussion and deadlines into one workspace for small teams.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Button to={signedIn ? '/app' : '/register'}>{signedIn ? 'Open dashboard' : 'Create your workspace'}</Button>
          {!signedIn && <Link to="/login" className="inline-flex h-10 items-center rounded-lg border border-white/20 px-4 text-sm font-semibold hover:bg-white/10">I have an account</Link>}
        </div>
        {/* Illustration of the board, not live data. */}
        <div aria-hidden className="mx-auto mt-14 grid max-w-4xl grid-cols-2 gap-3 rounded-t-2xl border border-b-0 border-white/10 bg-white/5 p-4 text-left md:grid-cols-4">
          {[['To Do', ['Venue shortlist', 'Sponsor email']], ['In Progress', ['Landing page', 'Ticket flow']], ['Review', ['Brand colours']], ['Done', ['Kick-off notes', 'Budget']]].map(([name, cards]) => (
            <div key={name}>
              <p className="mb-2 text-xs font-semibold text-slate-400">{name}</p>
              {cards.map((c) => <div key={c} className="mb-2 rounded-lg bg-white p-3 text-xs font-medium text-slate-700">{c}<span className="mt-2 block h-1 w-10 rounded bg-brand-300" /></div>)}
            </div>
          ))}
        </div>
      </section>
      <section id="features" className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-2xl font-bold tracking-tight">Everything a project needs, nothing it doesn't</h2>
        <div className="mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([Icon, title, text]) => (
            <div key={title}>
              <span className="inline-flex rounded-xl bg-brand-50 p-2.5 text-brand-600"><Icon className="size-5" /></span>
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-slate-500">{text}</p>
            </div>
          ))}
        </div>
      </section>
      <section id="roles" className="border-t border-slate-100 bg-canvas px-5 py-16">
        <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-3">
          {[['Owner / Admin', 'Sets up the workspace, invites people and manages roles.'], ['Project Manager', 'Creates projects, assigns tasks and tracks milestones.'], ['Team Member', 'Sees assigned work, updates status and discusses tasks.']].map(([role, text]) => (
            <div key={role} className="rounded-2xl border border-slate-200 bg-white p-6"><h3 className="font-semibold">{role}</h3><p className="mt-1 text-sm text-slate-500">{text}</p></div>
          ))}
        </div>
      </section>
      <footer className="px-5 py-8 text-center text-xs text-slate-400">NEXORA · A student capstone project</footer>
    </div>
  );
}
