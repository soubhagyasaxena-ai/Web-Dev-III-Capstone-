import { Notification } from '../models/index.js';
import { checkId } from '../middleware/access.js';
import { missing } from '../utils/errors.js';
import { meta, paging, pick, rules } from '../utils/validate.js';
import { createDeadlineReminders } from '../utils/events.js';

const view = (n) => ({ id: String(n._id), type: n.type, message: n.message, taskId: n.taskId ? String(n.taskId) : null, read: n.read, createdAt: n.createdAt });

// Every query includes userId, so nobody can read or change another person's notifications.
export async function list(req, res) {
  await createDeadlineReminders(req.user);
  const filter = { userId: req.user._id };
  if (req.query.unread === 'true') filter.read = false;
  const p = paging(req.query);
  const [rows, total, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(p.skip).limit(p.limit).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId: req.user._id, read: false }),
  ]);
  res.json({ data: rows.map(view), meta: { ...meta(total, p), unread } });
}

export async function setRead(req, res) {
  checkId(req.params.id, 'Notification');
  const { read } = pick(req.body, { read: rules.bool });
  const row = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { read }, { new: true }).lean();
  if (!row) throw missing('Notification');
  res.json({ data: view(row) });
}

export async function readAll(req, res) {
  await Notification.updateMany({ userId: req.user._id, read: false }, { read: true });
  res.json({ data: null });
}
