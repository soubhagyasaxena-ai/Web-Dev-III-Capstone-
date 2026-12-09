// Authorization: is this user allowed to touch this record?
import mongoose from 'mongoose';
import { Project, ProjectMember, Task, Workspace, WorkspaceMember } from '../models/index.js';
import { forbidden, missing } from '../utils/errors.js';

const MANAGE = ['project:edit', 'task:create', 'task:edit', 'task:delete', 'milestone:manage'];
export const PERMISSIONS = {
  owner: ['workspace:manage', 'members:manage', 'project:create', ...MANAGE],
  manager: ['project:create', ...MANAGE],
  member: [],
};
export const projectPermissions = (role) => (role === 'member' ? [] : MANAGE);

export const checkId = (value, what) => {
  if (!mongoose.isValidObjectId(value)) throw missing(what);
  return value;
};

// People outside a workspace get "not found", so they cannot learn that it exists.
export async function workspaceAccess(user, workspaceId, permission) {
  checkId(workspaceId, 'Workspace');
  const membership = await WorkspaceMember.findOne({ workspaceId, userId: user._id }).lean();
  const workspace = membership && (await Workspace.findById(workspaceId).lean());
  if (!workspace) throw missing('Workspace');
  if (permission && !PERMISSIONS[membership.role].includes(permission)) throw forbidden();
  return { workspace, role: membership.role };
}

// Owners see every project; managers and members only the projects they belong to.
export async function visibleProjects(user, workspaceId, role, filter = {}) {
  const query = { ...filter, workspaceId };
  if (role !== 'owner') {
    const links = await ProjectMember.find({ userId: user._id }).lean();
    query._id = { $in: links.map((l) => l.projectId) };
  }
  return Project.find(query).sort({ createdAt: -1 }).lean();
}

export async function projectAccess(user, projectId, permission) {
  checkId(projectId, 'Project');
  const project = await Project.findById(projectId).lean();
  if (!project) throw missing('Project');
  const membership = await WorkspaceMember.findOne({ workspaceId: project.workspaceId, userId: user._id }).lean();
  if (!membership) throw missing('Project');
  const { role } = membership;
  if (role !== 'owner' && !(await ProjectMember.exists({ projectId, userId: user._id }))) throw missing('Project');
  if (permission && !projectPermissions(role).includes(permission)) throw forbidden();
  return { project, role };
}

export function taskPermissions(task, role, userId) {
  if (role !== 'member') return ['task:edit', 'task:delete', 'task:move'];
  return task.assigneeIds.some((a) => String(a) === String(userId)) ? ['task:move'] : [];
}

export async function taskAccess(user, taskId) {
  checkId(taskId, 'Task');
  const task = await Task.findById(taskId).lean();
  if (!task) throw missing('Task');
  const { project, role } = await projectAccess(user, task.projectId);
  return { task, project, role, permissions: taskPermissions(task, role, user._id) };
}
