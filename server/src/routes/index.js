// The whole API on one screen. Express 5 passes errors from async handlers to errorHandler.
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middleware/auth.js';
import * as auth from '../controllers/auth.js';
import * as workspaces from '../controllers/workspaces.js';
import * as projects from '../controllers/projects.js';
import * as tasks from '../controllers/tasks.js';
import * as planning from '../controllers/planning.js';
import * as notifications from '../controllers/notifications.js';

export const router = Router();

// Slows down password guessing.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: true, legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again in a few minutes.' } },
});

// Public
router.post('/auth/register', limiter, auth.register);
router.post('/auth/login', limiter, auth.login);
router.post('/auth/forgot-password', limiter, auth.forgotPassword);
router.post('/auth/reset-password', limiter, auth.resetPassword);

// Everything below needs a valid token
router.use(requireAuth);

router.get('/auth/me', auth.me);
router.post('/auth/logout', auth.logout);
router.patch('/users/me', auth.updateProfile);
router.patch('/users/me/password', auth.changePassword);

router.get('/workspaces', workspaces.list);
router.post('/workspaces', workspaces.create);
router.post('/workspaces/join', workspaces.join);
router.patch('/workspaces/:wid', workspaces.update);
router.delete('/workspaces/:wid', workspaces.remove);
router.post('/workspaces/:wid/invite-code', workspaces.regenerateInvite);
router.get('/workspaces/:wid/members', workspaces.members);
router.patch('/workspaces/:wid/members/:memberId', workspaces.updateMember);
router.delete('/workspaces/:wid/members/:memberId', workspaces.removeMember);

router.get('/workspaces/:wid/projects', projects.list);
router.post('/workspaces/:wid/projects', projects.create);
router.get('/projects/:id', projects.get);
router.patch('/projects/:id', projects.update);
router.put('/projects/:id/members', projects.setMembers);

router.get('/workspaces/:wid/tasks', tasks.list);
router.post('/projects/:pid/tasks', tasks.create);
router.get('/tasks/:id', tasks.get);
router.patch('/tasks/:id', tasks.update);
router.patch('/tasks/:id/status', tasks.setStatus);
router.delete('/tasks/:id', tasks.remove);
router.get('/tasks/:id/comments', tasks.comments);
router.post('/tasks/:id/comments', tasks.addComment);
router.delete('/comments/:id', tasks.removeComment);
router.post('/tasks/:id/attachments', tasks.addAttachment);
router.delete('/tasks/:id/attachments/:attachmentId', tasks.removeAttachment);

router.get('/workspaces/:wid/milestones', planning.milestones);
router.post('/projects/:pid/milestones', planning.createMilestone);
router.patch('/milestones/:id', planning.updateMilestone);
router.delete('/milestones/:id', planning.removeMilestone);
router.get('/workspaces/:wid/activity', planning.activity);
router.get('/workspaces/:wid/dashboard', planning.dashboard);

router.get('/notifications', notifications.list);
router.post('/notifications/read-all', notifications.readAll);
router.patch('/notifications/:id', notifications.setRead);
