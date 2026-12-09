import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LuLayoutDashboard, LuFolderKanban, LuSquareCheck, LuCalendarDays, LuUsers, LuActivity, LuBell, LuSettings, LuMenu, LuX, LuLogOut } from 'react-icons/lu';
import { useAuth } from '../context/AuthContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';
import { notificationService } from '../services/index.js';
import { findOption, ROLES } from '../utils/constants.js';
import { Avatar } from '../components/ui/index.jsx';
import { Logo } from '../components/Logo.jsx';
import { PreviewBanner } from '../components/PreviewBanner.jsx';

export function AppLayout() {
  const { user, logout } = useAuth();
  const { workspace, list, select, can } = useWorkspace();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  const refreshUnread = () => notificationService.list({ limit: 1 }).then((r) => setUnread(r.meta.unread ?? 0)).catch(() => {});
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); refreshUnread(); }, [pathname]);
  useEffect(() => {
    const timer = setInterval(refreshUnread, 60000);
    return () => clearInterval(timer);
  }, []);

  const links = [
    ['/app', 'Dashboard', LuLayoutDashboard],
    ['/app/projects', 'Projects', LuFolderKanban],
    ['/app/tasks', workspace.role === 'member' ? 'My tasks' : 'Tasks', LuSquareCheck],
    ['/app/calendar', 'Calendar', LuCalendarDays],
    ['/app/team', 'Team', LuUsers],
    ['/app/activity', 'Activity', LuActivity],
    ['/app/notifications', 'Notifications', LuBell, unread],
    ...(can('workspace:manage') ? [['/app/settings', 'Workspace settings', LuSettings]] : []),
  ];

  const signOut = async () => {
    if (await confirm({ title: 'Log out?', message: 'You will need to sign in again.', action: 'Log out' })) {
      await logout();
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen">
      <PreviewBanner />
      <div className="lg:flex">
        {open && <div className="fixed inset-0 z-20 bg-ink-950/50 lg:hidden" onClick={() => setOpen(false)} />}
        <aside className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-gradient-to-b from-ink-900 to-ink-950 p-4 text-slate-300 transition-transform lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full invisible lg:visible'}`}>
          <div className="flex items-center justify-between px-2"><Logo light /><button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><LuX /></button></div>
          <label className="mt-5 block px-1">
            <span className="text-xs text-slate-500">Workspace</span>
            <select value={workspace.id} onChange={(e) => { select(e.target.value); navigate('/app'); }} className="mt-1 h-9 w-full rounded-lg border border-ink-700 bg-ink-900 px-2 text-sm text-white">
              {list.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </label>
          <Link to="/workspace-setup" className="mt-2 px-1 text-xs text-brand-300 hover:text-white">+ Create or join a workspace</Link>
          <nav className="mt-5 flex-1 space-y-0.5 overflow-y-auto" aria-label="Main">
            {links.map(([to, label, Icon, count]) => (
              <NavLink key={to} to={to} end={to === '/app'} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-brand-600 text-white' : 'hover:bg-white/5 hover:text-white'}`}>
                <Icon className="size-4.5" />{label}
                {count > 0 && <span className="ml-auto rounded-full bg-white px-1.5 text-[11px] font-bold text-ink-900">{count}</span>}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2 border-t border-ink-700 pt-3">
            <Link to="/app/profile" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1 hover:bg-white/5">
              <Avatar user={user} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-white">{user.name}</span>
                <span className="block truncate text-xs text-slate-400">{findOption(ROLES, workspace.role).label}</span>
              </span>
            </Link>
            <button onClick={signOut} aria-label="Log out" title="Log out" className="rounded-lg p-2 hover:bg-white/10 hover:text-white"><LuLogOut /></button>
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
            <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-md p-1"><LuMenu className="size-5" /></button>
            <Logo />
            <Link to="/app/notifications" aria-label={`Notifications, ${unread} unread`} className="relative p-1">
              <LuBell className="size-5" />{unread > 0 && <span className="absolute right-0 top-0 size-2 rounded-full bg-rose-500" />}
            </Link>
          </div>
          <main key={workspace.id} className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
            <Outlet context={{ refreshUnread }} />
          </main>
        </div>
      </div>
    </div>
  );
}
