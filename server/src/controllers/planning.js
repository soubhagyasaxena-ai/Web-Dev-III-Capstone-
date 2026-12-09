// Milestones, activity feed and dashboard.
import { Activity, Milestone, Task, TASK_STATUSES } from '../models/index.js';
import { checkId, projectAccess, visibleProjects, workspaceAccess } from '../middleware/access.js';
import { missing } from '../utils/errors.js';
import { meta, paging, pick, rules, today } from '../utils/validate.js';
import { activityViews, projectViews, taskViews, userMap } from '../utils/views.js';
import { logActivity } from '../utils/events.js';

const schema = { title: rules.text(120), dueDate: rules.date, completed: rules.bool };
const milestoneView = (m, p) => ({
  id: String(m._id), projectId: String(m.projectId), title: m.title, dueDate: m.dueDate, completed: m.completed,
  project: { id: String(p._id), name: p.name },
});

export async function milestones(req, res) {
  const { role } = await workspaceAccess(req.user, req.params.wid);
  let projects = await visibleProjects(req.user, req.params.wid, role);
  if (req.query.projectId) projects = projects.filter((p) => String(p._id) === req.query.projectId);
  const rows = await Milestone.find({ projectId: { $in: projects.map((p) => p._id) } }).sort({ dueDate: 1 }).lean();
  res.json({ data: rows.map((m) => milestoneView(m, projects.find((p) => String(p._id) === String(m.projectId)))) });
}

export async function createMilestone(req, res) {
  const { project } = await projectAccess(req.user, req.params.pid, 'milestone:manage');
  const body = pick(req.body, { title: schema.title, dueDate: schema.dueDate });
  const milestone = await Milestone.create({ ...body, projectId: project._id });
  await logActivity(project, req.user, `added milestone “${milestone.title}”`);
  res.status(201).json({ data: milestoneView(milestone, project) });
}

async function findMilestone(req) {
  checkId(req.params.id, 'Milestone');
  const milestone = await Milestone.findById(req.params.id).lean();
  if (!milestone) throw missing('Milestone');
  const { project } = await projectAccess(req.user, milestone.projectId, 'milestone:manage');
  return { milestone, project };
}

export async function updateMilestone(req, res) {
  const { milestone, project } = await findMilestone(req);
  const changes = pick(req.body, schema, { partial: true });
  const updated = await Milestone.findByIdAndUpdate(milestone._id, changes, { new: true, runValidators: true }).lean();
  await logActivity(project, req.user, `updated milestone “${updated.title}”`);
  res.json({ data: milestoneView(updated, project) });
}

export async function removeMilestone(req, res) {
  const { milestone, project } = await findMilestone(req);
  await Milestone.deleteOne({ _id: milestone._id });
  await logActivity(project, req.user, `deleted milestone “${milestone.title}”`);
  res.json({ data: null });
}

export async function activity(req, res) {
  const { role } = await workspaceAccess(req.user, req.params.wid);
  let ids = (await visibleProjects(req.user, req.params.wid, role)).map((p) => p._id);
  if (req.query.projectId) ids = ids.filter((id) => String(id) === req.query.projectId);
  const filter = { workspaceId: req.params.wid, projectId: { $in: ids } };
  if (req.query.taskId) filter.taskId = checkId(req.query.taskId, 'Task');
  const p = paging(req.query);
  const [rows, total] = await Promise.all([
    Activity.find(filter).sort({ createdAt: -1 }).skip(p.skip).limit(p.limit).lean(),
    Activity.countDocuments(filter),
  ]);
  res.json({ data: await activityViews(rows), meta: meta(total, p) });
}

export async function dashboard(req, res) {
  const { role } = await workspaceAccess(req.user, req.params.wid);
  const projects = await visibleProjects(req.user, req.params.wid, role, { archived: false });
  const ids = projects.map((p) => p._id);
  const tasks = await Task.find({ projectId: { $in: ids } }).sort({ dueDate: 1 }).lean();
  const open = tasks.filter((t) => t.status !== 'done');
  const isAssigned = (t, userId) => t.assigneeIds.some((a) => String(a) === String(userId));
  const people = await userMap(tasks.flatMap((t) => t.assigneeIds));
  const views = (list) => taskViews(list, projects, role, req.user._id);
  const recent = await Activity.find({ workspaceId: req.params.wid, projectId: { $in: ids } }).sort({ createdAt: -1 }).limit(5).lean();

  res.json({
    data: {
      totals: {
        projects: projects.length,
        completed: tasks.length - open.length,
        pending: open.length,
        overdue: open.filter((t) => t.dueDate && t.dueDate < today()).length,
      },
      statusCounts: Object.fromEntries(TASK_STATUSES.map((s) => [s, tasks.filter((t) => t.status === s).length])),
      productivity: [...people.values()].map((user) => ({
        user,
        completed: tasks.filter((t) => t.status === 'done' && isAssigned(t, user.id)).length,
        open: open.filter((t) => isAssigned(t, user.id)).length,
      })),
      projects: await projectViews(projects, role),
      myTasks: await views(open.filter((t) => isAssigned(t, req.user._id))),
      upcoming: await views(open.filter((t) => t.dueDate && t.dueDate >= today()).slice(0, 5)),
      recentActivity: await activityViews(recent),
    },
  });
}
