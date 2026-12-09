// Converts database documents into the exact shapes the frontend expects.
// Anything not listed here (such as passwordHash) is never sent.
import { ProjectMember, Task, User } from '../models/index.js';
import { projectPermissions, taskPermissions, PERMISSIONS } from '../middleware/access.js';

export const userView = (u) => u && ({
  id: String(u._id), name: u.name, email: u.email, avatarUrl: u.avatarUrl || '',
  preferences: { emailNotifications: Boolean(u.preferences?.emailNotifications) },
});

export async function userMap(ids) {
  const users = await User.find({ _id: { $in: ids } }).lean();
  return new Map(users.map((u) => [String(u._id), userView(u)]));
}

export const workspaceView = (w, role) => ({
  id: String(w._id), name: w.name, description: w.description, role, permissions: PERMISSIONS[role],
  ...(PERMISSIONS[role].includes('members:manage') ? { inviteCode: w.inviteCode } : {}),
});

export async function projectViews(projects, role) {
  const ids = projects.map((p) => p._id);
  const [links, tasks] = await Promise.all([
    ProjectMember.find({ projectId: { $in: ids } }).lean(),
    Task.find({ projectId: { $in: ids } }).lean(),
  ]);
  const users = await userMap([...links.map((l) => l.userId), ...projects.map((p) => p.ownerId)]);
  return projects.map((p) => {
    const mine = tasks.filter((t) => String(t.projectId) === String(p._id));
    const done = mine.filter((t) => t.status === 'done').length;
    return {
      id: String(p._id), name: p.name, description: p.description, color: p.color, status: p.status,
      startDate: p.startDate, endDate: p.endDate, archived: p.archived,
      owner: users.get(String(p.ownerId)),
      members: links.filter((l) => String(l.projectId) === String(p._id)).map((l) => users.get(String(l.userId))).filter(Boolean),
      taskCount: mine.length, completedCount: done,
      progress: mine.length ? Math.round((done / mine.length) * 100) : 0,
      permissions: projectPermissions(role),
    };
  });
}

export async function taskViews(tasks, projects, role, userId) {
  const users = await userMap(tasks.flatMap((t) => t.assigneeIds));
  const byId = new Map(projects.map((p) => [String(p._id), p]));
  return tasks.map((t) => {
    const p = byId.get(String(t.projectId));
    return {
      id: String(t._id), title: t.title, description: t.description, status: t.status, priority: t.priority,
      dueDate: t.dueDate, labels: t.labels, createdAt: t.createdAt,
      attachments: (t.attachments || []).map((a) => ({ id: String(a._id), name: a.name, url: a.url })),
      project: { id: String(p._id), name: p.name, color: p.color },
      assignees: t.assigneeIds.map((a) => users.get(String(a))).filter(Boolean),
      permissions: taskPermissions(t, role, userId),
    };
  });
}

export async function activityViews(items) {
  const users = await userMap(items.map((a) => a.actorId));
  return items.map((a) => ({
    id: String(a._id), actor: users.get(String(a.actorId)), action: a.action,
    projectId: String(a.projectId), taskId: a.taskId ? String(a.taskId) : null, createdAt: a.createdAt,
  }));
}
