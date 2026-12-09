import { Project, ProjectMember, Task, WorkspaceMember, PROJECT_STATUSES } from '../models/index.js';
import { projectAccess, visibleProjects, workspaceAccess } from '../middleware/access.js';
import { invalid } from '../utils/errors.js';
import { escapeRegex, meta, paging, pick, rules } from '../utils/validate.js';
import { projectViews } from '../utils/views.js';
import { logActivity } from '../utils/events.js';

const schema = {
  name: rules.text(80),
  description: rules.text(1000, { optional: true }),
  color: (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v : '#3d52d5'),
  status: rules.oneOf(PROJECT_STATUSES),
  startDate: rules.date,
  endDate: rules.date,
  archived: rules.bool,
};
const checkDates = ({ startDate, endDate }) => {
  if (endDate < startDate) throw invalid('End date cannot be before the start date.', { endDate: 'End date cannot be before the start date.' });
};

// Replaces the member list. Only people already in the workspace are allowed.
async function setProjectMembers(project, userIds) {
  const inWorkspace = await WorkspaceMember.find({ workspaceId: project.workspaceId, userId: { $in: userIds } }).lean();
  if (inWorkspace.length !== userIds.length) throw invalid('Every project member must belong to the workspace.');
  await ProjectMember.deleteMany({ projectId: project._id });
  await ProjectMember.insertMany(userIds.map((userId) => ({ projectId: project._id, userId })));
  const everyone = await WorkspaceMember.find({ workspaceId: project.workspaceId }).lean();
  const removed = everyone.map((m) => m.userId).filter((id) => !userIds.includes(String(id)));
  await Task.updateMany({ projectId: project._id }, { $pull: { assigneeIds: { $in: removed } } });
}

export async function list(req, res) {
  const { role } = await workspaceAccess(req.user, req.params.wid);
  const filter = { archived: req.query.archived === 'true' };
  if (PROJECT_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (typeof req.query.search === 'string') filter.name = { $regex: escapeRegex(req.query.search), $options: 'i' };
  const all = await visibleProjects(req.user, req.params.wid, role, filter);
  const p = paging(req.query);
  res.json({ data: await projectViews(all.slice(p.skip, p.skip + p.limit), role), meta: meta(all.length, p) });
}

export async function create(req, res) {
  const { role } = await workspaceAccess(req.user, req.params.wid, 'project:create');
  const { archived, ...fields } = schema;
  const body = pick({ description: '', color: '', status: 'planning', ...req.body }, fields);
  checkDates(body);
  const requested = rules.ids(req.body.memberIds ?? [], 'memberIds');
  const memberIds = [...new Set([String(req.user._id), ...requested])]; // the creator is always a member
  const inWorkspace = await WorkspaceMember.find({ workspaceId: req.params.wid, userId: { $in: memberIds } }).lean();
  if (inWorkspace.length !== memberIds.length) throw invalid('Every project member must belong to the workspace.');

  const project = await Project.create({ ...body, workspaceId: req.params.wid, ownerId: req.user._id });
  await ProjectMember.insertMany(memberIds.map((userId) => ({ projectId: project._id, userId })));
  await logActivity(project, req.user, `created project “${project.name}”`);
  const [view] = await projectViews([await Project.findById(project._id).lean()], role);
  res.status(201).json({ data: view });
}

export async function get(req, res) {
  const { project, role } = await projectAccess(req.user, req.params.id);
  res.json({ data: (await projectViews([project], role))[0] });
}

export async function update(req, res) {
  const { project, role } = await projectAccess(req.user, req.params.id, 'project:edit');
  const changes = pick(req.body, schema, { partial: true });
  checkDates({ ...project, ...changes });
  const updated = await Project.findByIdAndUpdate(project._id, changes, { new: true, runValidators: true }).lean();
  const verb = changes.archived === true ? 'archived' : changes.archived === false && project.archived ? 'restored' : 'updated';
  await logActivity(updated, req.user, `${verb} project “${updated.name}”`);
  res.json({ data: (await projectViews([updated], role))[0] });
}

export async function setMembers(req, res) {
  const { project, role } = await projectAccess(req.user, req.params.id, 'project:edit');
  const userIds = rules.ids(req.body.userIds, 'userIds');
  // A manager must not lock themselves out of their own project.
  if (role === 'manager' && !userIds.includes(String(req.user._id))) userIds.push(String(req.user._id));
  await setProjectMembers(project, userIds);
  res.json({ data: (await projectViews([project], role))[0] });
}
