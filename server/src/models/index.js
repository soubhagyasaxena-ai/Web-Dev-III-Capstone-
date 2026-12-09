// All database schemas. "ref" links one collection to another.
import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const id = (ref, extra = {}) => ({ type: Schema.Types.ObjectId, ref, required: true, ...extra });
const text = (max, extra = {}) => ({ type: String, trim: true, maxlength: max, ...extra });
const options = { timestamps: true }; // adds createdAt and updatedAt

export const TASK_STATUSES = ['todo', 'in_progress', 'review', 'done'];
export const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
export const PROJECT_STATUSES = ['planning', 'active', 'on_hold', 'completed'];

export const User = model('User', new Schema({
  name: text(60, { required: true }),
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  avatarUrl: text(500, { default: '' }),
  preferences: { emailNotifications: { type: Boolean, default: false } },
  resetTokenHash: String,
  resetTokenExpires: Date,
}, options));

export const Workspace = model('Workspace', new Schema({
  name: text(60, { required: true }),
  description: text(300, { default: '' }),
  ownerId: id('User'),
  inviteCode: { type: String, required: true, unique: true },
}, options));

const memberSchema = new Schema({
  workspaceId: id('Workspace'),
  userId: id('User'),
  role: { type: String, enum: ['owner', 'manager', 'member'], default: 'member' },
}, options);
memberSchema.index({ workspaceId: 1, userId: 1 }, { unique: true }); // no duplicate membership
export const WorkspaceMember = model('WorkspaceMember', memberSchema);

export const Project = model('Project', new Schema({
  workspaceId: id('Workspace', { index: true }),
  ownerId: id('User'),
  name: text(80, { required: true }),
  description: text(1000, { default: '' }),
  color: { type: String, default: '#3d52d5' },
  status: { type: String, enum: PROJECT_STATUSES, default: 'planning' },
  startDate: String, // "YYYY-MM-DD": a calendar day has no time zone
  endDate: String,
  archived: { type: Boolean, default: false },
}, options));

const projectMemberSchema = new Schema({ projectId: id('Project'), userId: id('User') }, options);
projectMemberSchema.index({ projectId: 1, userId: 1 }, { unique: true });
export const ProjectMember = model('ProjectMember', projectMemberSchema);

const taskSchema = new Schema({
  projectId: id('Project'),
  createdBy: id('User'),
  title: text(150, { required: true }),
  description: text(3000, { default: '' }),
  status: { type: String, enum: TASK_STATUSES, default: 'todo' },
  priority: { type: String, enum: PRIORITIES, default: 'medium' },
  dueDate: { type: String, default: null },
  assigneeIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  labels: [String],
  attachments: [{ name: String, url: String }], // embedded: only ever read with its task
}, options);
taskSchema.index({ projectId: 1, status: 1 });
taskSchema.index({ assigneeIds: 1, dueDate: 1 });
export const Task = model('Task', taskSchema);

export const Comment = model('Comment', new Schema({
  taskId: id('Task', { index: true }),
  userId: id('User'),
  body: text(2000, { required: true }),
}, options));

export const Milestone = model('Milestone', new Schema({
  projectId: id('Project', { index: true }),
  title: text(120, { required: true }),
  dueDate: { type: String, required: true },
  completed: { type: Boolean, default: false },
}, options));

const activitySchema = new Schema({
  workspaceId: id('Workspace'),
  projectId: id('Project'),
  taskId: { type: Schema.Types.ObjectId, ref: 'Task', default: null },
  actorId: id('User'),
  action: { type: String, required: true },
}, options);
activitySchema.index({ workspaceId: 1, createdAt: -1 });
export const Activity = model('Activity', activitySchema);

const notificationSchema = new Schema({
  userId: id('User'),
  type: { type: String, enum: ['assignment', 'status', 'comment', 'deadline'], required: true },
  message: { type: String, required: true },
  taskId: { type: Schema.Types.ObjectId, ref: 'Task', default: null },
  read: { type: Boolean, default: false },
  dedupeKey: String, // stops the same deadline reminder being created twice
}, options);
notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });
export const Notification = model('Notification', notificationSchema);
