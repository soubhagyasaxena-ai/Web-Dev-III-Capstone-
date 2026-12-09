import crypto from 'node:crypto';
import { Project, ProjectMember, Task, Workspace, WorkspaceMember } from '../models/index.js';
import { checkId, workspaceAccess } from '../middleware/access.js';
import { conflict, forbidden, missing } from '../utils/errors.js';
import { pick, rules } from '../utils/validate.js';
import { userMap, workspaceView } from '../utils/views.js';
import { deleteWorkspace } from '../utils/cleanup.js';

const newCode = () => crypto.randomBytes(5).toString('hex').toUpperCase();
const schema = { name: rules.text(60), description: rules.text(300, { optional: true }) };

export async function list(req, res) {
  const memberships = await WorkspaceMember.find({ userId: req.user._id }).lean();
  const workspaces = await Workspace.find({ _id: { $in: memberships.map((m) => m.workspaceId) } }).sort({ createdAt: 1 }).lean();
  const role = (w) => memberships.find((m) => String(m.workspaceId) === String(w._id)).role;
  res.json({ data: workspaces.map((w) => workspaceView(w, role(w))) });
}

export async function create(req, res) {
  const body = pick({ description: '', ...req.body }, schema);
  const workspace = await Workspace.create({ ...body, ownerId: req.user._id, inviteCode: newCode() });
  await WorkspaceMember.create({ workspaceId: workspace._id, userId: req.user._id, role: 'owner' });
  res.status(201).json({ data: workspaceView(workspace, 'owner') });
}

export async function join(req, res) {
  const { inviteCode } = pick(req.body, { inviteCode: rules.text(40) });
  const workspace = await Workspace.findOne({ inviteCode: inviteCode.toUpperCase() }).lean();
  if (!workspace) throw missing('Workspace for that invite code');
  if (await WorkspaceMember.exists({ workspaceId: workspace._id, userId: req.user._id })) throw conflict('You are already in this workspace.');
  await WorkspaceMember.create({ workspaceId: workspace._id, userId: req.user._id, role: 'member' });
  res.status(201).json({ data: workspaceView(workspace, 'member') });
}

export async function update(req, res) {
  const { role } = await workspaceAccess(req.user, req.params.wid, 'workspace:manage');
  const changes = pick(req.body, schema, { partial: true });
  const workspace = await Workspace.findByIdAndUpdate(req.params.wid, changes, { new: true, runValidators: true }).lean();
  res.json({ data: workspaceView(workspace, role) });
}

export async function remove(req, res) {
  await workspaceAccess(req.user, req.params.wid, 'workspace:manage');
  await deleteWorkspace(req.params.wid);
  res.json({ data: null });
}

export async function regenerateInvite(req, res) {
  const { role } = await workspaceAccess(req.user, req.params.wid, 'members:manage');
  const workspace = await Workspace.findByIdAndUpdate(req.params.wid, { inviteCode: newCode() }, { new: true }).lean();
  res.json({ data: workspaceView(workspace, role) });
}

export async function members(req, res) {
  await workspaceAccess(req.user, req.params.wid);
  const rows = await WorkspaceMember.find({ workspaceId: req.params.wid }).sort({ createdAt: 1 }).lean();
  const users = await userMap(rows.map((m) => m.userId));
  res.json({ data: rows.map((m) => ({ id: String(m._id), user: users.get(String(m.userId)), role: m.role, joinedAt: m.createdAt })) });
}

async function findMember(req) {
  await workspaceAccess(req.user, req.params.wid, 'members:manage');
  checkId(req.params.memberId, 'Member');
  const member = await WorkspaceMember.findOne({ _id: req.params.memberId, workspaceId: req.params.wid }).lean();
  if (!member) throw missing('Member');
  if (member.role === 'owner') throw forbidden('The workspace owner cannot be changed or removed.');
  return member;
}

export async function updateMember(req, res) {
  const member = await findMember(req);
  const { role } = pick(req.body, { role: rules.oneOf(['manager', 'member']) });
  await WorkspaceMember.updateOne({ _id: member._id }, { role });
  res.json({ data: null });
}

// Removing a person also removes their project access and task assignments in this workspace.
export async function removeMember(req, res) {
  const member = await findMember(req);
  const projects = await Project.find({ workspaceId: req.params.wid }).lean();
  const projectId = { $in: projects.map((p) => p._id) };
  await ProjectMember.deleteMany({ projectId, userId: member.userId });
  await Task.updateMany({ projectId }, { $pull: { assigneeIds: member.userId } });
  await Project.updateMany({ workspaceId: req.params.wid, ownerId: member.userId }, { ownerId: req.user._id });
  await WorkspaceMember.deleteOne({ _id: member._id });
  res.json({ data: null });
}
