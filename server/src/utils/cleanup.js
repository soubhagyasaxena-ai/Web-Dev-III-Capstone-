// Deleting a parent also deletes everything that belongs to it.
import { Activity, Comment, Milestone, Notification, Project, ProjectMember, Task, Workspace, WorkspaceMember } from '../models/index.js';

export async function deleteTask(taskId) {
  await Promise.all([Comment.deleteMany({ taskId }), Notification.deleteMany({ taskId }), Task.deleteOne({ _id: taskId })]);
}

export async function deleteWorkspace(workspaceId) {
  const projects = await Project.find({ workspaceId }).lean();
  const projectId = { $in: projects.map((p) => p._id) };
  for (const task of await Task.find({ projectId }).lean()) await deleteTask(task._id);
  await Promise.all([
    Milestone.deleteMany({ projectId }), ProjectMember.deleteMany({ projectId }), Activity.deleteMany({ workspaceId }),
    Project.deleteMany({ workspaceId }), WorkspaceMember.deleteMany({ workspaceId }),
  ]);
  await Workspace.deleteOne({ _id: workspaceId });
}
