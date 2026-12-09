// Fills the database with demo accounts and sample data. Run: npm run seed
// Running it again replaces only the demo accounts and the workspaces they own.
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import * as db from '../src/models/index.js';
import { deleteWorkspace } from '../src/utils/cleanup.js';
import { today } from '../src/utils/validate.js';

const PASSWORD = process.env.SEED_PASSWORD || 'Demo@1234';
const people = [['Asha Rao', 'owner@example.com', 'owner'], ['Dev Mehta', 'manager@example.com', 'manager'], ['Nila Thomas', 'member@example.com', 'member']];

await connectDB(process.env.MONGODB_URI);
await Promise.all(Object.values(db).filter((m) => m?.init).map((m) => m.init())); // build indexes first

const old = await db.User.find({ email: { $in: people.map((p) => p[1]) } }).lean();
const oldIds = old.map((u) => u._id);
for (const w of await db.Workspace.find({ ownerId: { $in: oldIds } }).lean()) await deleteWorkspace(w._id);
await db.WorkspaceMember.deleteMany({ userId: { $in: oldIds } });
await db.Notification.deleteMany({ userId: { $in: oldIds } });
await db.User.deleteMany({ _id: { $in: oldIds } });

const passwordHash = await bcrypt.hash(PASSWORD, 12);
const [owner, manager, member] = await db.User.insertMany(people.map(([name, email]) => ({ name, email, passwordHash })));
const workspace = await db.Workspace.create({
  name: 'Northwind Studio', description: 'Demo workspace', ownerId: owner._id,
  inviteCode: `DEMO${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
});
await db.WorkspaceMember.insertMany([owner, manager, member].map((u, i) => ({ workspaceId: workspace._id, userId: u._id, role: people[i][2] })));

const projects = await db.Project.insertMany([
  ['Campus Events App', 'Discover and register for college events.', '#3d52d5', 'active', -30, 24],
  ['Website Redesign', 'A faster, accessible studio website.', '#0f766e', 'active', -14, 40],
  ['Onboarding Handbook', 'One source of truth for new joiners.', '#b4540a', 'planning', 5, 60],
].map(([name, description, color, status, start, end]) => ({
  workspaceId: workspace._id, ownerId: manager._id, name, description, color, status, startDate: today(start), endDate: today(end),
})));
await db.ProjectMember.insertMany(projects.flatMap((p) => [owner, manager, member].map((u) => ({ projectId: p._id, userId: u._id }))));

const rows = [
  [0, 'Design event detail screen', 'in_progress', 'high', member, 2, 'design'],
  [0, 'Set up registration flow', 'todo', 'urgent', member, -2, 'frontend'],
  [0, 'Write onboarding copy', 'review', 'medium', manager, 1, 'content'],
  [0, 'Define event categories', 'done', 'low', manager, -8, 'research'],
  [0, 'Usability test with students', 'todo', 'medium', member, 9, 'research'],
  [1, 'Audit current pages', 'done', 'medium', member, -6, 'research'],
  [1, 'Homepage wireframes', 'in_progress', 'high', manager, 4, 'design'],
  [1, 'Accessibility checklist', 'todo', 'low', member, 15, 'quality'],
  [2, 'Collect team FAQs', 'todo', 'low', manager, 20, 'content'],
  [2, 'Draft first-week plan', 'review', 'medium', member, 12, 'content'],
];
const tasks = await db.Task.insertMany(rows.map(([p, title, status, priority, who, due, label]) => ({
  projectId: projects[p]._id, createdBy: manager._id, title, status, priority, assigneeIds: [who._id], dueDate: today(due), labels: [label], description: title,
})));

await db.Milestone.insertMany([
  { projectId: projects[0]._id, title: 'Design sign-off', dueDate: today(6) },
  { projectId: projects[0]._id, title: 'Beta release', dueDate: today(21) },
  { projectId: projects[1]._id, title: 'Content freeze', dueDate: today(12) },
]);
await db.Comment.create({ taskId: tasks[0]._id, userId: manager._id, body: 'Please include the venue map near the top.' });
await db.Comment.create({ taskId: tasks[0]._id, userId: member._id, body: 'Added. Sharing a revised version today.' });
await db.Activity.create({ workspaceId: workspace._id, projectId: projects[0]._id, taskId: tasks[0]._id, actorId: member._id, action: `commented on “${tasks[0].title}”` });
await db.Notification.create({ userId: member._id, type: 'assignment', message: `You were assigned “${tasks[1].title}”`, taskId: tasks[1]._id });

console.log(`\nSeed complete. Password for all three accounts: ${PASSWORD}`);
for (const [, email, role] of people) console.log(`  ${role.padEnd(8)} ${email}`);
await mongoose.disconnect();
