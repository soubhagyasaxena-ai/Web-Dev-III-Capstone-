/*
 * UI PREVIEW STUB — not a backend and not a reference for one.
 * It keeps sample objects in browser memory so screens can be demonstrated; everything resets on reload.
 * It has no authentication, security, validation or database. Do not port it to your server.
 */
import { createFixtures } from './fixtures.js';

let db = createFixtures();
let counter = 100;
const newId = (p) => `${p}${counter++}`;
const PREVIEW_PERMISSIONS = {
  owner: ['workspace:manage', 'members:manage', 'project:create', 'project:edit', 'task:create', 'task:edit', 'task:delete', 'milestone:manage'],
  manager: ['project:create', 'project:edit', 'task:create', 'task:edit', 'task:delete', 'milestone:manage'],
  member: [],
};

export async function mockAdapter(config) {
  await new Promise((r) => setTimeout(r, 120));
  const method = config.method.toUpperCase();
  const path = config.url.replace(/^\//, '').split('/');
  const body = config.data ? JSON.parse(config.data) : {};
  const query = config.params ?? {};
  const role = String(config.headers.Authorization || '').split('preview-')[1] || 'owner';
  const me = db.users[{ owner: 0, manager: 1, member: 2 }[role] ?? 0];
  const perms = PREVIEW_PERMISSIONS[role] ?? [];
  const ok = (data, meta) => ({ data: { data, meta }, status: 200, statusText: 'OK', headers: {}, config });
  const fail = (status, message) => Promise.reject(Object.assign(new Error(message), { config, response: { status, data: { error: { message } } } }));

  const person = (id) => db.users.find((u) => u.id === id);
  const visibleProjects = () => db.projects.filter((p) => role !== 'member' || p.memberIds.includes(me.id));
  const taskView = (t) => {
    const p = db.projects.find((x) => x.id === t.projectId);
    const move = role !== 'member' || t.assigneeIds.includes(me.id);
    return { ...t, project: { id: p.id, name: p.name, color: p.color }, assignees: t.assigneeIds.map(person).filter(Boolean),
      permissions: [...perms.filter((x) => x.startsWith('task:')), ...(move ? ['task:move'] : [])] };
  };
  const projectView = (p) => {
    const list = db.tasks.filter((t) => t.projectId === p.id);
    const done = list.filter((t) => t.status === 'done').length;
    return { ...p, members: p.memberIds.map(person).filter(Boolean), owner: person(p.ownerId), taskCount: list.length, completedCount: done,
      progress: list.length ? Math.round((done / list.length) * 100) : 0, permissions: perms };
  };
  const visibleTasks = () => db.tasks.filter((t) => visibleProjects().some((p) => p.id === t.projectId));
  const page = (items) => {
    const limit = Number(query.limit) || 100;
    const current = Number(query.page) || 1;
    return ok(items.slice((current - 1) * limit, current * limit), { page: current, totalPages: Math.max(1, Math.ceil(items.length / limit)), total: items.length });
  };
  const log = (action, extra) => db.activity.unshift({ id: newId('x'), actor: me, action, createdAt: new Date().toISOString(), ...extra });
  const has = (v, q) => v.toLowerCase().includes(String(q).toLowerCase());
  const workspaceView = () => ({ ...db.workspace, role, permissions: perms });

  const [root, id, sub, subId] = path;

  if (root === 'auth') {
    if (id === 'login' || id === 'register') {
      const found = db.users.slice(0, 3).findIndex((u) => u.email === body.email);
      const r = ['owner', 'manager', 'member'][found] ?? 'owner';
      return ok({ token: `preview-${r}`, user: db.users[found < 0 ? 0 : found] });
    }
    return ok(id === 'me' ? me : null);
  }
  if (root === 'users') {
    if (sub !== 'password') Object.assign(me, body);
    return ok(me);
  }
  if (root === 'notifications') {
    if (id === 'read-all') db.notifications.forEach((n) => { n.read = true; });
    else if (id) Object.assign(db.notifications.find((n) => n.id === id), body);
    else {
      const list = db.notifications.filter((n) => query.unread !== true || !n.read);
      const res = page(list);
      res.data.meta.unread = db.notifications.filter((n) => !n.read).length;
      return res;
    }
    return ok(null);
  }
  if (root === 'workspaces') {
    if (!id) return method === 'GET' ? ok([workspaceView()]) : (Object.assign(db.workspace, body), ok(workspaceView()));
    if (id === 'join') return body.inviteCode === db.workspace.inviteCode ? ok(workspaceView()) : fail(404, 'That invite code does not match a workspace.');
    if (!sub) {
      if (method === 'DELETE') return fail(400, 'The sample workspace cannot be deleted in preview mode.');
      Object.assign(db.workspace, body);
      return ok(workspaceView());
    }
    if (sub === 'invite-code') { db.workspace.inviteCode = `SAMPLE-${newId('')}`; return ok(workspaceView()); }
    if (sub === 'members') {
      if (method === 'PATCH') Object.assign(db.members.find((m) => m.id === subId), body);
      if (method === 'DELETE') db.members = db.members.filter((m) => m.id !== subId);
      return ok(db.members);
    }
    if (sub === 'projects') {
      if (method === 'POST') {
        const p = { id: newId('p'), ownerId: me.id, archived: false, ...body, memberIds: [...new Set([me.id, ...(body.memberIds ?? [])])] };
        db.projects.push(p);
        log(`created project “${p.name}”`, { projectId: p.id });
        return ok(projectView(p));
      }
      return page(visibleProjects()
        .filter((p) => p.archived === (query.archived === true))
        .filter((p) => (!query.status || p.status === query.status) && (!query.search || has(p.name, query.search)))
        .map(projectView));
    }
    if (sub === 'tasks') {
      return page(visibleTasks()
        .filter((t) => (!query.projectId || t.projectId === query.projectId) && (!query.status || t.status === query.status)
          && (!query.priority || t.priority === query.priority) && (!query.assigneeId || t.assigneeIds.includes(query.assigneeId === 'me' ? me.id : query.assigneeId))
          && (!query.search || has(t.title, query.search)))
        .sort((a, b) => (a.dueDate || '9').localeCompare(b.dueDate || '9'))
        .map(taskView));
    }
    if (sub === 'milestones') {
      return ok(db.milestones.filter((m) => visibleProjects().some((p) => p.id === m.projectId) && (!query.projectId || m.projectId === query.projectId))
        .map((m) => ({ ...m, project: projectView(db.projects.find((p) => p.id === m.projectId)) })));
    }
    if (sub === 'activity') return page(db.activity.filter((a) => !query.projectId || a.projectId === query.projectId));
    if (sub === 'dashboard') {
      const tasks = visibleTasks().map(taskView);
      const today = new Date().toLocaleDateString('en-CA');
      const open = tasks.filter((t) => t.status !== 'done');
      const projects = visibleProjects().filter((p) => !p.archived).map(projectView);
      return ok({
        totals: { projects: projects.length, completed: tasks.length - open.length, pending: open.length, overdue: open.filter((t) => t.dueDate < today).length },
        statusCounts: Object.fromEntries(['todo', 'in_progress', 'review', 'done'].map((s) => [s, tasks.filter((t) => t.status === s).length])),
        productivity: db.users.map((u) => ({ user: u, completed: tasks.filter((t) => t.status === 'done' && t.assigneeIds.includes(u.id)).length, open: open.filter((t) => t.assigneeIds.includes(u.id)).length })),
        projects,
        myTasks: open.filter((t) => t.assigneeIds.includes(me.id)),
        upcoming: open.filter((t) => t.dueDate >= today).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5),
        recentActivity: db.activity.slice(0, 5),
      });
    }
  }
  if (root === 'projects') {
    const p = db.projects.find((x) => x.id === id);
    if (!p || !visibleProjects().includes(p)) return fail(404, 'Project not found.');
    if (sub === 'members') p.memberIds = body.userIds;
    else if (sub === 'tasks') {
      const t = { id: newId('t'), projectId: p.id, attachments: [], labels: [], createdAt: new Date().toISOString(), ...body };
      db.tasks.push(t);
      log(`created task “${t.title}”`, { projectId: p.id, taskId: t.id });
      return ok(taskView(t));
    } else if (sub === 'milestones') { db.milestones.push({ id: newId('ms'), projectId: p.id, completed: false, ...body }); return ok(null); }
    else if (method === 'PATCH') Object.assign(p, body);
    return ok(projectView(p));
  }
  if (root === 'tasks') {
    const t = db.tasks.find((x) => x.id === id);
    if (!t) return fail(404, 'Task not found.');
    if (sub === 'comments') {
      if (method === 'POST') {
        db.comments.push({ id: newId('c'), taskId: id, author: me, body: body.body, createdAt: new Date().toISOString() });
        log(`commented on “${t.title}”`, { projectId: t.projectId, taskId: id });
      }
      return ok(db.comments.filter((c) => c.taskId === id));
    }
    if (sub === 'attachments') {
      t.attachments = method === 'DELETE' ? t.attachments.filter((a) => a.id !== subId) : [...t.attachments, { id: newId('a'), ...body }];
      return ok(taskView(t));
    }
    if (method === 'DELETE') { db.tasks = db.tasks.filter((x) => x !== t); return ok(null); }
    if (method === 'PATCH') {
      Object.assign(t, body);
      log(sub === 'status' ? `moved “${t.title}” to ${body.status.replace('_', ' ')}` : `updated “${t.title}”`, { projectId: t.projectId, taskId: id });
    }
    return ok(taskView(t));
  }
  if (root === 'comments') { db.comments = db.comments.filter((c) => c.id !== id); return ok(null); }
  if (root === 'milestones') {
    if (method === 'DELETE') db.milestones = db.milestones.filter((m) => m.id !== id);
    else Object.assign(db.milestones.find((m) => m.id === id), body);
    return ok(null);
  }
  return fail(404, 'This request is not part of the preview.');
}
