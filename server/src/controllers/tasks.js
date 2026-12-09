import { Comment, ProjectMember, Task, TASK_STATUSES, PRIORITIES } from '../models/index.js';
import { checkId, projectAccess, taskAccess, visibleProjects, workspaceAccess } from '../middleware/access.js';
import { forbidden, invalid, missing } from '../utils/errors.js';
import { escapeRegex, meta, paging, pick, rules } from '../utils/validate.js';
import { taskViews, userMap } from '../utils/views.js';
import { logActivity, notify } from '../utils/events.js';
import { deleteTask } from '../utils/cleanup.js';
import mongoose from 'mongoose';

const schema = {
  title: rules.text(150),
  description: rules.text(3000, { optional: true }),
  status: rules.oneOf(TASK_STATUSES),
  priority: rules.oneOf(PRIORITIES),
  dueDate: rules.optionalDate,
  labels: rules.labels,
  assigneeIds: rules.ids,
};
const LABELS = { todo: 'To Do', in_progress: 'In Progress', review: 'Review', done: 'Done' };

async function checkAssignees(projectId, ids = []) {
  const found = await ProjectMember.find({ projectId, userId: { $in: ids } }).lean();
  if (found.length !== ids.length) throw invalid('Assignees must be members of the project.', { assigneeIds: 'Assignees must be project members.' });
}
const send = async (res, task, project, role, userId, status = 200) =>
  res.status(status).json({ data: (await taskViews([task], [project], role, userId))[0] });

export async function list(req, res) {
  const { role } = await workspaceAccess(req.user, req.params.wid);
  const projects = await visibleProjects(req.user, req.params.wid, role);
  const q = req.query;
  let ids = projects.map((p) => p._id);
  if (q.projectId) ids = ids.filter((id) => String(id) === q.projectId);
  else ids = projects.filter((p) => !p.archived).map((p) => p._id);

  const filter = { projectId: { $in: ids } };
  if (TASK_STATUSES.includes(q.status)) filter.status = q.status;
  if (PRIORITIES.includes(q.priority)) filter.priority = q.priority;
  if (q.assigneeId === 'me') filter.assigneeIds = req.user._id;
  else if (q.assigneeId) filter.assigneeIds = checkId(q.assigneeId, 'User');
  if (typeof q.search === 'string') filter.title = { $regex: escapeRegex(q.search), $options: 'i' };

  const p = paging(q);
  const [tasks, total] = await Promise.all([
    Task.find(filter).sort({ dueDate: 1, createdAt: 1 }).skip(p.skip).limit(p.limit).lean(),
    Task.countDocuments(filter),
  ]);
  res.json({ data: await taskViews(tasks, projects, role, req.user._id), meta: meta(total, p) });
}

export async function create(req, res) {
  const { project, role } = await projectAccess(req.user, req.params.pid, 'task:create');
  const body = pick({ description: '', status: 'todo', priority: 'medium', dueDate: null, labels: [], assigneeIds: [], ...req.body }, schema);
  await checkAssignees(project._id, body.assigneeIds);
  const created = await Task.create({ ...body, projectId: project._id, createdBy: req.user._id });
  await logActivity(project, req.user, `created task “${created.title}”`, created._id);
  await notify(body.assigneeIds, req.user, 'assignment', `You were assigned “${created.title}”`, created._id);
  await send(res, await Task.findById(created._id).lean(), project, role, req.user._id, 201);
}

export async function get(req, res) {
  const { task, project, role } = await taskAccess(req.user, req.params.id);
  await send(res, task, project, role, req.user._id);
}

export async function update(req, res) {
  const { task, project, role, permissions } = await taskAccess(req.user, req.params.id);
  if (!permissions.includes('task:edit')) throw forbidden();
  const changes = pick(req.body, schema, { partial: true });
  if (changes.assigneeIds) await checkAssignees(project._id, changes.assigneeIds);
  const updated = await Task.findByIdAndUpdate(task._id, changes, { new: true, runValidators: true }).lean();

  await logActivity(project, req.user, `updated “${updated.title}”`, task._id);
  const before = task.assigneeIds.map(String);
  const added = (changes.assigneeIds ?? []).filter((id) => !before.includes(id));
  await notify(added, req.user, 'assignment', `You were assigned “${updated.title}”`, task._id);
  if (updated.status !== task.status) await statusChanged(updated, project, req.user);
  await send(res, updated, project, role, req.user._id);
}

async function statusChanged(task, project, actor) {
  await logActivity(project, actor, `moved “${task.title}” to ${LABELS[task.status]}`, task._id);
  await notify([...task.assigneeIds, project.ownerId], actor, 'status', `“${task.title}” moved to ${LABELS[task.status]}`, task._id);
}

// Used by the Kanban board. A team member may move only tasks assigned to them.
export async function setStatus(req, res) {
  const { task, project, role, permissions } = await taskAccess(req.user, req.params.id);
  if (!permissions.includes('task:move')) throw forbidden('You can only move tasks assigned to you.');
  const { status } = pick(req.body, { status: schema.status });
  const updated = await Task.findByIdAndUpdate(task._id, { status }, { new: true }).lean();
  if (status !== task.status) await statusChanged(updated, project, req.user);
  await send(res, updated, project, role, req.user._id);
}

export async function remove(req, res) {
  const { task, project, permissions } = await taskAccess(req.user, req.params.id);
  if (!permissions.includes('task:delete')) throw forbidden();
  await deleteTask(task._id);
  await logActivity(project, req.user, `deleted task “${task.title}”`);
  res.json({ data: null });
}

const commentView = (c, users) => ({ id: String(c._id), taskId: String(c.taskId), author: users.get(String(c.userId)), body: c.body, createdAt: c.createdAt });

export async function comments(req, res) {
  const { task } = await taskAccess(req.user, req.params.id);
  const rows = await Comment.find({ taskId: task._id }).sort({ createdAt: 1 }).lean();
  const users = await userMap(rows.map((c) => c.userId));
  res.json({ data: rows.map((c) => commentView(c, users)) });
}

export async function addComment(req, res) {
  const { task, project } = await taskAccess(req.user, req.params.id);
  const { body } = pick(req.body, { body: rules.text(2000) });
  const comment = await Comment.create({ taskId: task._id, userId: req.user._id, body });
  await logActivity(project, req.user, `commented on “${task.title}”`, task._id);
  await notify(task.assigneeIds, req.user, 'comment', `${req.user.name} commented on “${task.title}”`, task._id);
  res.status(201).json({ data: commentView(comment, await userMap([req.user._id])) });
}

export async function removeComment(req, res) {
  checkId(req.params.id, 'Comment');
  const comment = await Comment.findById(req.params.id).lean();
  if (!comment) throw missing('Comment');
  const { role } = await taskAccess(req.user, comment.taskId);
  if (String(comment.userId) !== String(req.user._id) && role !== 'owner') throw forbidden('You can only delete your own comments.');
  await Comment.deleteOne({ _id: comment._id });
  res.json({ data: null });
}

const canAttach = (permissions) => {
  if (!permissions.includes('task:move') && !permissions.includes('task:edit')) throw forbidden();
};

export async function addAttachment(req, res) {
  const { task, project, role, permissions } = await taskAccess(req.user, req.params.id);
  canAttach(permissions);
  const link = pick(req.body, { name: rules.text(80), url: rules.url });
  if (!link.url) throw invalid('Link is required.', { url: 'Link is required.' });
  const updated = await Task.findByIdAndUpdate(task._id, { $push: { attachments: link } }, { new: true }).lean();
  await logActivity(project, req.user, `attached a link to “${task.title}”`, task._id);
  await send(res, updated, project, role, req.user._id, 201);
}

export async function removeAttachment(req, res) {
  const { task, project, role, permissions } = await taskAccess(req.user, req.params.id);
  canAttach(permissions);
  if (!mongoose.isValidObjectId(req.params.attachmentId)) throw missing('Attachment');
  const updated = await Task.findByIdAndUpdate(task._id, { $pull: { attachments: { _id: req.params.attachmentId } } }, { new: true }).lean();
  await send(res, updated, project, role, req.user._id);
}
