// Side effects: the activity history and notifications.
import { Activity, Notification, Task } from '../models/index.js';
import { today } from './validate.js';

export const logActivity = (project, actor, action, taskId = null) =>
  Activity.create({ workspaceId: project.workspaceId, projectId: project._id, actorId: actor._id, action, taskId });

// Never notify the person who made the change.
export async function notify(recipientIds, actor, type, message, taskId) {
  const targets = [...new Set(recipientIds.map(String))].filter((id) => id !== String(actor._id));
  if (targets.length) await Notification.insertMany(targets.map((userId) => ({ userId, type, message, taskId })));
}

// Deadline reminders are created when the user opens notifications, so no scheduled job is needed.
export async function createDeadlineReminders(user) {
  const due = await Task.find({ assigneeIds: user._id, status: { $ne: 'done' }, dueDate: { $in: [today(), today(1)] } }).lean();
  for (const task of due) {
    const dedupeKey = `due:${task._id}:${task.dueDate}`;
    if (!(await Notification.exists({ userId: user._id, dedupeKey }))) {
      const when = task.dueDate === today() ? 'today' : 'tomorrow';
      await Notification.create({ userId: user._id, type: 'deadline', message: `“${task.title}” is due ${when}`, taskId: task._id, dedupeKey });
    }
  }
}
